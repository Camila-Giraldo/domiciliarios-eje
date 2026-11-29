/**
 * Contrato del módulo seguimiento (SPEC-006 v1.4, incremento 1: REQ-010).
 * Incremento 3 (REQ-011, REQ-012): mapa, ruta, ubicación en vivo en los chats y señal interrumpida.
 * El contrato se escribió en S3; la implementación la hizo el asistente sin cambiar firmas ni códigos.
 */
import { Pedido, PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';
import { esPersonal, personalDe, rolEn } from '../../comunes/acceso';
import { NOMBRE_SUPRIMIDO, nombresDe } from '../../comunes/nombres';
import { ESTADOS_FINALES, cambiarEstadoPedido, numeroPedido } from '../../comunes/pedido-estado';
import { TEXTO_UBICACION_DOMICILIARIO, VERSION_TEXTOS } from '../../comunes/textos-legales';
import { clienteParaAvisos } from '../../comunes/cliente-pedido';
import { cerrarInventario } from '../../comunes/inventario';
import { MINUTO_MS, enColombia, fallo, formatoPesos, ok, okVacio, vacio } from '../../comunes/util';

export const ErrorSeguimiento = {
  SIN_PERMISO: 'SIN_PERMISO',
  ESTADO_NO_PERMITE: 'ESTADO_NO_PERMITE',
  SERVICIO_FINALIZADO: 'SERVICIO_FINALIZADO',
  UBICACION_REQUERIDA: 'UBICACION_REQUERIDA',
  CONSENTIMIENTO_REQUERIDO: 'CONSENTIMIENTO_REQUERIDO',
  OTRO_PEDIDO_EN_CAMINO: 'OTRO_PEDIDO_EN_CAMINO',
  COBRO_REQUERIDO: 'COBRO_REQUERIDO',
  TEXTO_REQUERIDO: 'TEXTO_REQUERIDO',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
  YA_RESPONDIDO: 'YA_RESPONDIDO',
  PLAZO_VENCIDO: 'PLAZO_VENCIDO',
} as const;

export type TipoNovedad = 'CLIENTE_AUSENTE' | 'DIRECCION_NO_ENCONTRADA' | 'CLIENTE_RECHAZA' | 'OTRO';

export type Paso = { requiereConfirmacion: true } | { requiereConfirmacion: false; aplicado: true };

/** Sin una actualización en este tiempo la ubicación en vivo se considera interrumpida (DEC-E95, BR-030). */
const UMBRAL_SENAL_MS = 2 * MINUTO_MS;

/** Pasos para compartir la ubicación en tiempo real (solo desde la app de Telegram del celular). */
export const TEXTO_COMPARTIR_EN_VIVO =
  'Para salir con el pedido comparte tu ubicación en tiempo real desde el celular: en este chat toca el clip (Adjuntar) → Ubicación → «Compartir mi ubicación en tiempo real» y elige el tiempo (por ejemplo 1 hora). Luego toca «En camino».';

/**
 * BR-020: la transmisión en tiempo real está activa si Telegram no la ha detenido y no ha vencido el tiempo elegido.
 * Sin ese tiempo (ubicaciones anteriores al cambio) se exige una actualización reciente, como antes.
 */
function transmisionActiva(u: { enVivo: boolean; recibidaEn: Date; vivoHasta: Date | null }, ahora: Date): boolean {
  if (!u.enVivo) return false;
  if (u.vivoHasta) return ahora.getTime() < u.vivoHasta.getTime();
  return ahora.getTime() - u.recibidaEn.getTime() <= UMBRAL_SENAL_MS;
}

/** La versión v1 del texto de ubicación ya incluye la difusión en chats y el envío al servicio de mapas (AC-070, TC-158). */
const VERSION_MINIMA_UBICACION = 'v1';

const NOMBRES_NOVEDAD: Record<TipoNovedad, string> = {
  CLIENTE_AUSENTE: 'cliente ausente',
  DIRECCION_NO_ENCONTRADA: 'dirección no encontrada',
  CLIENTE_RECHAZA: 'cliente rechaza el pedido',
  OTRO: 'otro motivo',
};

/**
 * Puerto de mensajes de ubicación en tiempo real en Telegram (ADR-005: sendLocation con live_period,
 * editMessageLiveLocation y stopMessageLiveLocation). En pruebas se reemplaza por un espía.
 */
export interface UbicacionesChat {
  /** Envía el mensaje de ubicación en vivo; devuelve su message_id, o null si no se pudo enviar. */
  iniciar(chatTelegramId: string, lat: number, lng: number): Promise<number | null>;
  actualizar(chatTelegramId: string, messageId: number, lat: number, lng: number): Promise<void>;
  detener(chatTelegramId: string, messageId: number): Promise<void>;
}

/** Sin canal de chat (por ejemplo, en pruebas del incremento 1): no envía nada. */
export const SIN_UBICACIONES_CHAT: UbicacionesChat = {
  iniciar: async () => null,
  actualizar: async () => undefined,
  detener: async () => undefined,
};

export interface Punto {
  lat: number;
  lng: number;
}

/** Lo que ve el cliente (o el personal) de un pedido en la Mini App (RF-057, BR-023). */
export interface VistaSeguimiento {
  pedidoId: string;
  numero: string;
  estado: string;
  /** true en «entregado», «con novedad», «cancelado» o «rechazado»: el mapa se inhabilita (AC-060). */
  finalizado: boolean;
  /** Solo en «en camino». */
  domiciliario?: Punto & { recibidaEn: Date; senalInterrumpida: boolean };
  /** Solo en «en camino». */
  entrega?: Punto;
}

/** Vista de monitoreo del negocio (RF-058). */
export interface DomiciliarioEnRuta {
  nombreCuenta: string;
  pedidoId: string;
  numero: string;
  posicion: (Punto & { recibidaEn: Date }) | null;
  senalInterrumpida: boolean;
}

/** SPEC-006 RF-059, RF-060, CL-011: el recorrido se guarda 30 días calendario (720 horas) desde la finalización. */
export const CONSERVACION_RECORRIDO_MS = 720 * 3_600_000;

/** SPEC-006 RF-067, TC-240: el cliente responde hasta 24 horas exactas después de la entrega. */
export const PLAZO_CONFIRMACION_MS = 24 * 3_600_000;

/** Recorrido histórico de un pedido terminado (incremento 5, REQ-020). Sin puntos si ya pasaron los 30 días. */
export interface RecorridoHistorico {
  pedidoId: string;
  numero: string;
  estadoFinal: string;
  finalizadoEn: Date;
  responsable: string;
  /** false: el recorrido se eliminó por la política de privacidad (AC-065). */
  disponible: boolean;
  puntos: (Punto & { fechaHora: Date })[];
  entrega: Punto | null;
  aviso?: string;
}

export class SeguimientoServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
    protected readonly ubicaciones: UbicacionesChat = SIN_UBICACIONES_CHAT,
  ) {}

  /**
   * Cliente del pedido: el que lo hizo por el bot o, si lo registró el negocio, el cliente de ese negocio cuyo teléfono
   * coincide con el del pedido (DEC-E93, BR-029); si no hay, nadie.
   */
  private async clienteDelPedido(p: Pedido): Promise<string | null> {
    return clienteParaAvisos(this.prisma, p);
  }

  /** RF-057, AC-059 a AC-061: seguimiento de un pedido para su cliente (o el personal de su negocio). */
  async seguimientoPedido(actorTelegramId: string, pedidoId: string): Promise<Resultado<VistaSeguimiento>> {
    const p = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    const sinPermiso = fallo(ErrorSeguimiento.SIN_PERMISO, 'Ese pedido no es tuyo.');
    if (!p) return sinPermiso;
    const esSuCliente = (await this.clienteDelPedido(p)) === actorTelegramId;
    if (!esSuCliente && !(await esPersonal(this.prisma, actorTelegramId, p.negocioId))) return sinPermiso;
    const vista: VistaSeguimiento = { pedidoId: p.id, numero: numeroPedido(p.id), estado: p.estado, finalizado: ESTADOS_FINALES.includes(p.estado) };
    // BR-023: la posición solo se muestra mientras el pedido va «en camino».
    if (p.estado === 'EN_CAMINO') {
      const u = p.domiciliarioTelegramId ? await this.prisma.ubicacionDomiciliario.findUnique({ where: { domiciliarioTelegramId: p.domiciliarioTelegramId } }) : null;
      if (u) vista.domiciliario = { lat: u.lat, lng: u.lng, recibidaEn: u.recibidaEn, senalInterrumpida: !!p.senalPerdidaEn };
      if (p.puntoEntregaLat !== null && p.puntoEntregaLng !== null) vista.entrega = { lat: p.puntoEntregaLat, lng: p.puntoEntregaLng };
    }
    return ok(vista);
  }

  /** RF-058, AC-062, AC-063: domiciliarios del negocio con pedidos «en camino». */
  async monitoreo(actorTelegramId: string, negocioId: string): Promise<Resultado<DomiciliarioEnRuta[]>> {
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId))) {
      return fallo(ErrorSeguimiento.SIN_PERMISO, 'Solo el administrador y los empleados del negocio ven el monitoreo.');
    }
    const pedidos = await this.prisma.pedido.findMany({ where: { negocioId, estado: 'EN_CAMINO', domiciliarioTelegramId: { not: null } } });
    const ids = pedidos.map((p) => p.domiciliarioTelegramId!);
    const nombres = new Map((await this.prisma.usuario.findMany({ where: { telegramId: { in: ids } } })).map((u) => [u.telegramId, u.nombreCuenta]));
    const posiciones = new Map((await this.prisma.ubicacionDomiciliario.findMany({ where: { domiciliarioTelegramId: { in: ids } } })).map((u) => [u.domiciliarioTelegramId, u]));
    const lista = pedidos.map((p) => {
      const u = posiciones.get(p.domiciliarioTelegramId!);
      return {
        nombreCuenta: nombres.get(p.domiciliarioTelegramId!) ?? 'Domiciliario', pedidoId: p.id, numero: numeroPedido(p.id),
        posicion: u ? { lat: u.lat, lng: u.lng, recibidaEn: u.recibidaEn } : null, senalInterrumpida: !!p.senalPerdidaEn,
      };
    });
    return ok(lista.sort((a, b) => a.nombreCuenta.localeCompare(b.nombreCuenta)));
  }

  /** RF-061, AC-068: origen (su posición en vivo) y destino (punto de entrega) para dibujar la ruta. */
  async rutaDomiciliario(domiciliarioTelegramId: string, pedidoId: string): Promise<Resultado<{ origen: Punto & { recibidaEn: Date }; destino: Punto }>> {
    const p = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    const asignado = p && (await this.prisma.asignacion.findFirst({ where: { pedidoId, domiciliarioTelegramId, estado: 'ACEPTADA' } }));
    if (!p || !asignado || p.domiciliarioTelegramId !== domiciliarioTelegramId) return fallo(ErrorSeguimiento.SIN_PERMISO, 'Ese pedido no está a tu cargo.');
    if (p.estado !== 'EN_CAMINO') return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'La ruta se muestra mientras el pedido va «en camino».');
    const u = await this.prisma.ubicacionDomiciliario.findUnique({ where: { domiciliarioTelegramId } });
    if (!u) return fallo(ErrorSeguimiento.UBICACION_REQUERIDA, 'Comparte tu ubicación en tiempo real para ver la ruta.');
    if (p.puntoEntregaLat === null || p.puntoEntregaLng === null) return fallo(ErrorSeguimiento.NO_ENCONTRADO, 'El pedido no tiene punto de entrega.');
    return ok({ origen: { lat: u.lat, lng: u.lng, recibidaEn: u.recibidaEn }, destino: { lat: p.puntoEntregaLat, lng: p.puntoEntregaLng } });
  }

  /** RF-056, AC-057, AC-073: la llama el cron de cada minuto. Devuelve cuántas interrupciones nuevas registró. */
  /** RF-065 a RF-067, AC-077 a AC-079: el cliente confirma («Sí, lo recibí») o reclama («No lo recibí») un pedido entregado. */
  async responderRecibido(clienteTelegramId: string, pedidoId: string, recibido: boolean): Promise<Resultado> {
    const p = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!p || !p.confirmacionSolicitadaA || p.confirmacionSolicitadaA !== clienteTelegramId) {
      return fallo(ErrorSeguimiento.SIN_PERMISO, 'Ese pedido no es tuyo.');
    }
    if (p.confirmacionCliente) return fallo(ErrorSeguimiento.YA_RESPONDIDO, 'Ya habías respondido sobre este pedido; gracias.');
    const ahora = this.reloj.ahora();
    if (ahora.getTime() - p.confirmacionSolicitadaEn!.getTime() > PLAZO_CONFIRMACION_MS) {
      return fallo(ErrorSeguimiento.PLAZO_VENCIDO, 'El plazo para responder terminó (24 horas desde la entrega). Si tienes un problema, comunícate con el negocio.');
    }
    const motivo = recibido ? 'confirmado por el cliente' : 'el cliente dice que no lo recibió';
    // CL-013: solo vale la primera respuesta, aunque lleguen dos a la vez.
    const marcado = await this.prisma.$transaction(async (tx) => {
      const r = await tx.pedido.updateMany({
        where: { id: pedidoId, confirmacionCliente: null }, data: { confirmacionCliente: recibido ? 'CONFIRMADO' : 'NO_RECIBIDO', confirmacionClienteEn: ahora },
      });
      if (!r.count) return false;
      await tx.trazabilidadEstadoPedido.create({ data: { pedidoId, estadoAnterior: p.estado, estadoNuevo: p.estado, actorTelegramId: clienteTelegramId, motivo, fechaHora: ahora } });
      return true;
    });
    if (!marcado) return fallo(ErrorSeguimiento.YA_RESPONDIDO, 'Ya habías respondido sobre este pedido; gracias.');
    if (!recibido) {
      // RF-066 (DEC-E129): aviso inmediato al negocio, sin teléfono ni dirección del cliente.
      const domiciliario = p.domiciliarioTelegramId ? (await nombresDe(this.prisma, [p.domiciliarioTelegramId])).get(p.domiciliarioTelegramId) ?? '' : '';
      await this.avisarPersonal(p.negocioId, 'reclamo_no_recibido', {
        pedido: numeroPedido(pedidoId), domiciliario, hora: enColombia(p.confirmacionSolicitadaEn!).hora,
      });
    }
    this.registro.info(recibido ? 'recibido confirmado por el cliente' : 'reclamo de no recibido', { pedidoId });
    return okVacio();
  }

  /** RF-059, AC-064, AC-065, CL-011: recorrido de un pedido terminado de su negocio. Solo el administrador (DEC-E33). */
  async recorridoPedido(actorTelegramId: string, pedidoId: string): Promise<Resultado<RecorridoHistorico>> {
    const p = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!p || (await rolEn(this.prisma, actorTelegramId, p.negocioId)) !== 'ADMIN') {
      return fallo(ErrorSeguimiento.SIN_PERMISO, 'Solo el administrador del negocio consulta los recorridos.');
    }
    if (!ESTADOS_FINALES.includes(p.estado)) {
      return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'El recorrido se consulta cuando el pedido terminó; mientras va en camino usa el mapa en vivo.');
    }
    const fin = await this.finDe(p);
    const vencido = this.reloj.ahora().getTime() - fin.fechaHora.getTime() > CONSERVACION_RECORRIDO_MS;
    const puntos = vencido ? [] : await this.prisma.recorridoUbicacion.findMany({ where: { pedidoId }, orderBy: { fechaHora: 'asc' } });
    const responsable = (await nombresDe(this.prisma, [fin.actorTelegramId])).get(fin.actorTelegramId) ?? NOMBRE_SUPRIMIDO;
    return ok({
      pedidoId: p.id, numero: numeroPedido(p.id), estadoFinal: p.estado, finalizadoEn: fin.fechaHora, responsable, disponible: !vencido,
      puntos: puntos.map((x) => ({ lat: x.lat, lng: x.lng, fechaHora: x.fechaHora })),
      entrega: p.puntoEntregaLat !== null && p.puntoEntregaLng !== null ? { lat: p.puntoEntregaLat, lng: p.puntoEntregaLng } : null,
      ...(vencido ? { aviso: 'El recorrido se eliminó por la política de privacidad: se guarda 30 días después de terminar el pedido.' } : {}),
    });
  }

  /** Momento y responsable de la finalización: el último cambio al estado final del pedido. */
  private async finDe(p: Pedido): Promise<{ fechaHora: Date; actorTelegramId: string }> {
    const ev = await this.prisma.trazabilidadEstadoPedido.findFirst({ where: { pedidoId: p.id, estadoNuevo: p.estado, NOT: { estadoAnterior: p.estado } }, orderBy: { fechaHora: 'desc' } });
    return ev ? { fechaHora: ev.fechaHora, actorTelegramId: ev.actorTelegramId } : { fechaHora: p.creadoEn, actorTelegramId: '' };
  }

  /** RF-060, BR-025: la llama el cron de cada minuto. Borra los puntos de los pedidos terminados hace más de 720 horas. */
  async depurarRecorridos(): Promise<number> {
    const conPuntos = await this.prisma.recorridoUbicacion.findMany({ distinct: ['pedidoId'], select: { pedidoId: true } });
    if (!conPuntos.length) return 0;
    const pedidos = await this.prisma.pedido.findMany({ where: { id: { in: conPuntos.map((x) => x.pedidoId) }, estado: { in: ESTADOS_FINALES } } });
    const ahora = this.reloj.ahora().getTime();
    let depurados = 0;
    for (const p of pedidos) {
      const fin = await this.finDe(p);
      if (ahora - fin.fechaHora.getTime() <= CONSERVACION_RECORRIDO_MS) continue;
      const r = await this.prisma.recorridoUbicacion.deleteMany({ where: { pedidoId: p.id } });
      if (r.count) depurados++;
    }
    if (depurados) this.registro.info('recorridos depurados a los 30 días', { pedidos: depurados });
    return depurados;
  }

  async revisarSenal(): Promise<number> {
    const ahora = this.reloj.ahora();
    const pedidos = await this.prisma.pedido.findMany({ where: { estado: 'EN_CAMINO', senalPerdidaEn: null, domiciliarioTelegramId: { not: null } } });
    let nuevas = 0;
    for (const p of pedidos) {
      const u = await this.prisma.ubicacionDomiciliario.findUnique({ where: { domiciliarioTelegramId: p.domiciliarioTelegramId! } });
      // DEC-E95: interrumpida tras 2 minutos sin ubicación, o en cuanto Telegram la detiene o vence su tiempo.
      if (u && transmisionActiva(u, ahora) && ahora.getTime() - u.recibidaEn.getTime() < UMBRAL_SENAL_MS) continue;
      // Una alerta por interrupción (TC-155): solo si el pedido aún no la tenía registrada.
      const r = await this.prisma.pedido.updateMany({
        where: { id: p.id, estado: 'EN_CAMINO', senalPerdidaEn: null },
        data: { senalPerdidaEn: ahora, senalUltimaLat: u?.lat ?? null, senalUltimaLng: u?.lng ?? null, senalUltimaEn: u?.recibidaEn ?? null },
      });
      if (!r.count) continue;
      nuevas++;
      const datos = { pedido: numeroPedido(p.id), hora: u ? enColombia(u.recibidaEn).hora : 'sin registro', negocioId: p.negocioId };
      await this.avisarPersonal(p.negocioId, 'senal_perdida', datos);
      await this.notificador.enviar(p.domiciliarioTelegramId!, 'reactivar_ubicacion', { pedido: datos.pedido });
    }
    if (nuevas) this.registro.info('señal de ubicación interrumpida', { pedidos: nuevas });
    return nuevas;
  }

  /** AC-070: el domiciliario acepta el texto vigente del uso de su ubicación. */
  async aceptarConsentimientoUbicacion(
    domiciliarioTelegramId: string,
    aceptacion: { leyoTextoCompleto: boolean; mayorDeEdad: boolean; aceptaTratamiento: boolean; versionTexto: string },
  ): Promise<Resultado> {
    const vinculo = await this.prisma.vinculacionPersonal.findFirst({
      where: { rol: 'DOMICILIARIO', estado: 'ACTIVA', usuario: { telegramId: domiciliarioTelegramId } }, include: { usuario: true },
    });
    if (!vinculo) return fallo(ErrorSeguimiento.SIN_PERMISO, 'Solo un domiciliario vinculado acepta el uso de su ubicación.');
    if (!aceptacion.leyoTextoCompleto || !aceptacion.mayorDeEdad || !aceptacion.aceptaTratamiento || aceptacion.versionTexto !== VERSION_TEXTOS) {
      return fallo(ErrorSeguimiento.CONSENTIMIENTO_REQUERIDO, `Para llevar pedidos debes aceptar el texto vigente:\n\n${TEXTO_UBICACION_DOMICILIARIO}`);
    }
    await this.prisma.autorizacionDatos.create({
      data: {
        usuarioId: vinculo.usuarioId, negocioId: vinculo.negocioId, tipo: 'UBICACION_DOMICILIARIO', version: VERSION_TEXTOS,
        lecturaPreviaConfirmada: true, mayorEdadConfirmada: true, fechaAceptacion: this.reloj.ahora(), textoAceptado: TEXTO_UBICACION_DOMICILIARIO,
      },
    });
    this.registro.info('consentimiento de ubicación aceptado', { version: VERSION_TEXTOS });
    return okVacio();
  }

  /** Entrada del webhook: una ubicación del domiciliario. enVivo = mensaje con live_period de Telegram. */
  async recibirUbicacion(domiciliarioTelegramId: string, ubicacion: { lat: number; lng: number; enVivo: boolean; vivoHasta?: Date }): Promise<void> {
    if (!Number.isFinite(ubicacion.lat) || !Number.isFinite(ubicacion.lng)) return;
    const ahora = this.reloj.ahora();
    const datos = { lat: ubicacion.lat, lng: ubicacion.lng, enVivo: ubicacion.enVivo, recibidaEn: ahora, vivoHasta: ubicacion.enVivo ? ubicacion.vivoHasta ?? null : null };
    await this.prisma.ubicacionDomiciliario.upsert({
      where: { domiciliarioTelegramId }, update: datos, create: { domiciliarioTelegramId, ...datos },
    });
    const enCamino = await this.prisma.pedido.findFirst({ where: { domiciliarioTelegramId, estado: 'EN_CAMINO' } });
    if (!enCamino || !ubicacion.enVivo) return;
    // BR-025: el recorrido se guarda solo mientras hay un pedido «en camino».
    await this.prisma.recorridoUbicacion.create({ data: { pedidoId: enCamino.id, lat: ubicacion.lat, lng: ubicacion.lng, fechaHora: ahora } });
    // RF-062: se mueve el pin de los mensajes de ubicación en vivo de los chats autorizados.
    for (const m of await this.prisma.mensajeUbicacionChat.findMany({ where: { pedidoId: enCamino.id, activo: true } })) {
      await this.ubicaciones.actualizar(m.chatTelegramId, m.messageId, ubicacion.lat, ubicacion.lng).catch((e) => this.fallaDeChat('actualizar', e));
    }
    // AC-058: la señal volvió.
    if (enCamino.senalPerdidaEn) {
      const r = await this.prisma.pedido.updateMany({
        where: { id: enCamino.id, senalPerdidaEn: { not: null } },
        data: { senalPerdidaEn: null, senalUltimaLat: null, senalUltimaLng: null, senalUltimaEn: null },
      });
      if (r.count) await this.avisarPersonal(enCamino.negocioId, 'senal_recuperada', { pedido: numeroPedido(enCamino.id) });
    }
  }

  private fallaDeChat(accion: string, e: unknown) {
    this.registro.error('no se pudo actualizar una ubicación en el chat', { accion, causa: (e as Error)?.message });
  }

  /** RF-062, BR-029: mensajes de ubicación en vivo para el personal del negocio y el cliente del pedido (si lo hay). */
  private async iniciarMensajesDeUbicacion(p: Pedido, cliente: string | null, lat: number, lng: number) {
    const destinos = new Set(await personalDe(this.prisma, p.negocioId, ['ADMIN', 'EMPLEADO']));
    if (cliente) destinos.add(cliente);
    for (const chat of destinos) {
      const messageId = await this.ubicaciones.iniciar(chat, lat, lng).catch((e) => {
        this.fallaDeChat('iniciar', e);
        return null;
      });
      if (messageId !== null) await this.prisma.mensajeUbicacionChat.create({ data: { pedidoId: p.id, chatTelegramId: chat, messageId } });
    }
  }

  /** RF-054, RF-055: al terminar el pedido se detiene la transmisión en los chats. */
  private async detenerMensajesDeUbicacion(pedidoId: string) {
    const mensajes = await this.prisma.mensajeUbicacionChat.findMany({ where: { pedidoId, activo: true } });
    await this.prisma.mensajeUbicacionChat.updateMany({ where: { pedidoId, activo: true }, data: { activo: false } });
    for (const m of mensajes) await this.ubicaciones.detener(m.chatTelegramId, m.messageId).catch((e) => this.fallaDeChat('detener', e));
  }

  /** Pedido a cargo del domiciliario (BR-021) y no finalizado (BR-022). */
  private async pedidoPropio(domiciliarioTelegramId: string, pedidoId: string) {
    const pedido = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!pedido) return { error: fallo(ErrorSeguimiento.NO_ENCONTRADO, 'El pedido no existe.') };
    const asignado = await this.prisma.asignacion.findFirst({ where: { pedidoId, domiciliarioTelegramId, estado: 'ACEPTADA' } });
    if (!asignado || pedido.domiciliarioTelegramId !== domiciliarioTelegramId) {
      return { error: fallo(ErrorSeguimiento.SIN_PERMISO, 'Solo el domiciliario asignado puede cambiar el estado de este pedido.') };
    }
    if (ESTADOS_FINALES.includes(pedido.estado)) {
      return { error: fallo(ErrorSeguimiento.SERVICIO_FINALIZADO, 'Este servicio ya terminó; no admite más cambios.') };
    }
    return { pedido };
  }

  private async avisarPersonal(negocioId: string, plantilla: string, datos: Record<string, string>) {
    for (const destino of await personalDe(this.prisma, negocioId, ['ADMIN', 'EMPLEADO'])) {
      await this.notificador.enviar(destino, plantilla, datos);
    }
  }

  /** AC-070: consentimiento de ubicación vigente (no revocado) en la versión mínima que incluye la difusión en chats. */
  private async tieneConsentimientoVigente(usuarioId: string): Promise<boolean> {
    const aceptadas = await this.prisma.autorizacionDatos.findMany({ where: { usuarioId, tipo: 'UBICACION_DOMICILIARIO', revocadaEn: null } });
    return aceptadas.some((a) => numeroDeVersion(a.version) >= numeroDeVersion(VERSION_MINIMA_UBICACION));
  }

  /** RF-050 a RF-052, AC-050 a AC-053, AC-067, AC-070: de «recogido» a «en camino». */
  async iniciarRecorrido(domiciliarioTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado<Paso>> {
    const { pedido, error } = await this.pedidoPropio(domiciliarioTelegramId, pedidoId);
    if (error) return error;
    if (pedido!.estado !== 'RECOGIDO') return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'Solo un pedido «recogido» puede salir «en camino».');
    const usuario = await this.prisma.usuario.findUniqueOrThrow({ where: { telegramId: domiciliarioTelegramId } });
    if (!(await this.tieneConsentimientoVigente(usuario.id))) {
      return fallo(ErrorSeguimiento.CONSENTIMIENTO_REQUERIDO, `Antes de salir debes aceptar el uso de tu ubicación:\n\n${TEXTO_UBICACION_DOMICILIARIO}`);
    }
    const ahora = this.reloj.ahora();
    const ubicacion = await this.prisma.ubicacionDomiciliario.findUnique({ where: { domiciliarioTelegramId } });
    if (!ubicacion || !transmisionActiva(ubicacion, ahora)) {
      return fallo(ErrorSeguimiento.UBICACION_REQUERIDA, TEXTO_COMPARTIR_EN_VIVO);
    }
    if (await this.prisma.pedido.findFirst({ where: { domiciliarioTelegramId, estado: 'EN_CAMINO', id: { not: pedidoId } } })) {
      return fallo(ErrorSeguimiento.OTRO_PEDIDO_EN_CAMINO, 'Ya llevas un pedido «en camino»; entrégalo o registra la novedad antes de salir con otro.');
    }
    if (!confirmado) return ok({ requiereConfirmacion: true as const });
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, ['RECOGIDO'], 'EN_CAMINO', domiciliarioTelegramId, ahora))) {
      return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'Solo un pedido «recogido» puede salir «en camino».');
    }
    await this.prisma.recorridoUbicacion.create({ data: { pedidoId, lat: ubicacion.lat, lng: ubicacion.lng, fechaHora: ahora } });
    const cliente = await this.clienteDelPedido(pedido!);
    const datos = { pedido: numeroPedido(pedidoId) };
    // RF-053: el aviso al cliente lleva el pedido para abrir su mapa en la Mini App (DEC-E101).
    if (cliente) await this.notificador.enviar(cliente, 'pedido_en_camino', { ...datos, pedidoId, negocioId: pedido!.negocioId });
    await this.avisarPersonal(pedido!.negocioId, 'pedido_en_camino_personal', datos);
    await this.iniciarMensajesDeUbicacion(pedido!, cliente, ubicacion.lat, ubicacion.lng);
    this.registro.info('pedido en camino', { pedidoId });
    return ok({ requiereConfirmacion: false as const, aplicado: true as const });
  }

  /** RF-054, AC-054, AC-066: cobrado solo se exige si la forma de pago se cobra al entregar. */
  async marcarEntregado(domiciliarioTelegramId: string, pedidoId: string, opciones: { confirmado: boolean; cobrado?: boolean }): Promise<Resultado<Paso>> {
    const { pedido, error } = await this.pedidoPropio(domiciliarioTelegramId, pedidoId);
    if (error) return error;
    if (pedido!.estado !== 'EN_CAMINO') return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'Solo un pedido «en camino» se marca entregado.');
    const forma = pedido!.formaPagoId ? await this.prisma.formaPagoNegocio.findUnique({ where: { id: pedido!.formaPagoId } }) : null;
    const exigeCobro = !!forma?.cobroAlEntregar; // BR-027
    if (exigeCobro && !opciones.cobrado) {
      return fallo(ErrorSeguimiento.COBRO_REQUERIDO, `Confirma que cobraste ${formatoPesos(pedido!.total)} antes de marcar la entrega.`);
    }
    if (!opciones.confirmado) return ok({ requiereConfirmacion: true as const });
    const ahora = this.reloj.ahora();
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, ['EN_CAMINO'], 'ENTREGADO', domiciliarioTelegramId, ahora, { cobradoConfirmado: exigeCobro }))) {
      return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'Solo un pedido «en camino» se marca entregado.');
    }
    // SPEC-006 RF-063: las unidades apartadas se descuentan al entregar.
    await cerrarInventario(this.prisma, pedidoId, 'descontar');
    await this.detenerMensajesDeUbicacion(pedidoId);
    const datos = { pedido: numeroPedido(pedidoId) };
    const cliente = await this.clienteDelPedido(pedido!);
    // RF-064 (DEC-E128, DEC-E131): el cliente con Telegram confirma el recibido; este aviso reemplaza al de «entregado».
    if (cliente && pedido!.tipo === 'DOMICILIO') {
      await this.prisma.pedido.update({ where: { id: pedidoId }, data: { confirmacionSolicitadaA: cliente, confirmacionSolicitadaEn: ahora } });
      await this.notificador.enviar(cliente, 'confirmar_recibido', { ...datos, pedidoId, cobrado: exigeCobro ? formatoPesos(pedido!.total) : '' });
    }
    await this.avisarPersonal(pedido!.negocioId, 'pedido_entregado_personal', { ...datos, cobrado: exigeCobro ? 'sí' : 'no aplica' });
    this.registro.info('pedido entregado', { pedidoId });
    return ok({ requiereConfirmacion: false as const, aplicado: true as const });
  }

  /** RF-055, AC-055. */
  async registrarNovedad(
    domiciliarioTelegramId: string,
    pedidoId: string,
    novedad: { tipo: TipoNovedad; texto?: string },
    confirmado: boolean,
  ): Promise<Resultado<Paso>> {
    const { pedido, error } = await this.pedidoPropio(domiciliarioTelegramId, pedidoId);
    if (error) return error;
    if (pedido!.estado !== 'EN_CAMINO') return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'Solo se registra una novedad en un pedido «en camino».');
    if (!(novedad.tipo in NOMBRES_NOVEDAD)) return fallo(ErrorSeguimiento.TEXTO_REQUERIDO, 'Elige el tipo de novedad.');
    if (novedad.tipo === 'OTRO' && vacio(novedad.texto)) return fallo(ErrorSeguimiento.TEXTO_REQUERIDO, 'Escribe brevemente qué pasó.');
    if (!confirmado) return ok({ requiereConfirmacion: true as const });
    const motivo = novedad.tipo === 'OTRO' ? `${NOMBRES_NOVEDAD.OTRO}: ${novedad.texto!.trim()}` : NOMBRES_NOVEDAD[novedad.tipo];
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, ['EN_CAMINO'], 'CON_NOVEDAD', domiciliarioTelegramId, this.reloj.ahora(), { motivo }))) {
      return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'Solo se registra una novedad en un pedido «en camino».');
    }
    // DEC-E124: con novedad también se descuentan; el negocio ajusta a mano si el producto regresó.
    await cerrarInventario(this.prisma, pedidoId, 'descontar');
    await this.detenerMensajesDeUbicacion(pedidoId);
    const datos = { pedido: numeroPedido(pedidoId), novedad: motivo };
    await this.avisarPersonal(pedido!.negocioId, 'pedido_con_novedad', datos);
    const cliente = await this.clienteDelPedido(pedido!);
    if (cliente) await this.notificador.enviar(cliente, 'pedido_con_novedad_cliente', { pedido: datos.pedido });
    this.registro.info('pedido con novedad', { pedidoId, tipo: novedad.tipo });
    return ok({ requiereConfirmacion: false as const, aplicado: true as const });
  }
}

/** «v2» → 2; una versión sin número cuenta como 0. */
function numeroDeVersion(version: string): number {
  const m = version.match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}
