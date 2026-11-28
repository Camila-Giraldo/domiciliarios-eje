/**
 * Contrato del módulo seguimiento (SPEC-006 v1.4, incremento 1: REQ-010).
 * El mapa, la ruta, la ubicación en los chats y la señal perdida son del incremento 3 y se agregan en su S3.
 * El contrato se escribió en S3; la implementación la hizo el asistente sin cambiar firmas ni códigos.
 */
import { PrismaClient } from '@prisma/client';
import { NoImplementado, Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';
import { personalDe } from '../../comunes/acceso';
import { ESTADOS_FINALES, cambiarEstadoPedido, numeroPedido } from '../../comunes/pedido-estado';
import { MINUTO_MS, fallo, formatoPesos, ok, vacio } from '../../comunes/util';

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
} as const;

export type TipoNovedad = 'CLIENTE_AUSENTE' | 'DIRECCION_NO_ENCONTRADA' | 'CLIENTE_RECHAZA' | 'OTRO';

export type Paso = { requiereConfirmacion: true } | { requiereConfirmacion: false; aplicado: true };

/** Sin una actualización en este tiempo la ubicación en vivo se considera interrumpida (DEC-E95, BR-030). */
const UMBRAL_SENAL_MS = 2 * MINUTO_MS;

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

export class SeguimientoServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
    protected readonly ubicaciones: UbicacionesChat = SIN_UBICACIONES_CHAT,
  ) {}

  /** RF-057, AC-059 a AC-061: seguimiento de un pedido para su cliente (o el personal de su negocio). */
  async seguimientoPedido(actorTelegramId: string, pedidoId: string): Promise<Resultado<VistaSeguimiento>> {
    throw new NoImplementado('SeguimientoServicio.seguimientoPedido');
  }

  /** RF-058, AC-062, AC-063: domiciliarios del negocio con pedidos «en camino». */
  async monitoreo(actorTelegramId: string, negocioId: string): Promise<Resultado<DomiciliarioEnRuta[]>> {
    throw new NoImplementado('SeguimientoServicio.monitoreo');
  }

  /** RF-061, AC-068: origen (su posición en vivo) y destino (punto de entrega) para dibujar la ruta. */
  async rutaDomiciliario(domiciliarioTelegramId: string, pedidoId: string): Promise<Resultado<{ origen: Punto & { recibidaEn: Date }; destino: Punto }>> {
    throw new NoImplementado('SeguimientoServicio.rutaDomiciliario');
  }

  /** RF-056, AC-057, AC-073: la llama el cron de cada minuto. Devuelve cuántas interrupciones nuevas registró. */
  async revisarSenal(): Promise<number> {
    throw new NoImplementado('SeguimientoServicio.revisarSenal');
  }

  /** AC-070: el domiciliario acepta el texto vigente del uso de su ubicación. */
  async aceptarConsentimientoUbicacion(
    domiciliarioTelegramId: string,
    aceptacion: { leyoTextoCompleto: boolean; mayorDeEdad: boolean; aceptaTratamiento: boolean; versionTexto: string },
  ): Promise<Resultado> {
    throw new NoImplementado('SeguimientoServicio.aceptarConsentimientoUbicacion');
  }

  /** Entrada del webhook: una ubicación del domiciliario. enVivo = mensaje con live_period de Telegram. */
  async recibirUbicacion(domiciliarioTelegramId: string, ubicacion: { lat: number; lng: number; enVivo: boolean }): Promise<void> {
    if (!Number.isFinite(ubicacion.lat) || !Number.isFinite(ubicacion.lng)) return;
    const ahora = this.reloj.ahora();
    const datos = { lat: ubicacion.lat, lng: ubicacion.lng, enVivo: ubicacion.enVivo, recibidaEn: ahora };
    await this.prisma.ubicacionDomiciliario.upsert({
      where: { domiciliarioTelegramId }, update: datos, create: { domiciliarioTelegramId, ...datos },
    });
    // BR-025: el recorrido se guarda solo mientras hay un pedido «en camino».
    const enCamino = await this.prisma.pedido.findFirst({ where: { domiciliarioTelegramId, estado: 'EN_CAMINO' } });
    if (enCamino && ubicacion.enVivo) {
      await this.prisma.recorridoUbicacion.create({ data: { pedidoId: enCamino.id, lat: ubicacion.lat, lng: ubicacion.lng, fechaHora: ahora } });
    }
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

  /** RF-050 a RF-052, AC-050 a AC-053, AC-067: de «recogido» a «en camino». */
  async iniciarRecorrido(domiciliarioTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado<Paso>> {
    const { pedido, error } = await this.pedidoPropio(domiciliarioTelegramId, pedidoId);
    if (error) return error;
    if (pedido!.estado !== 'RECOGIDO') return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'Solo un pedido «recogido» puede salir «en camino».');
    const usuario = await this.prisma.usuario.findUniqueOrThrow({ where: { telegramId: domiciliarioTelegramId } });
    if (!(await this.prisma.autorizacionDatos.findFirst({ where: { usuarioId: usuario.id, tipo: 'UBICACION_DOMICILIARIO', revocadaEn: null } }))) {
      return fallo(ErrorSeguimiento.CONSENTIMIENTO_REQUERIDO, 'Antes de salir debes aceptar el uso de tu ubicación.');
    }
    const ahora = this.reloj.ahora();
    const ubicacion = await this.prisma.ubicacionDomiciliario.findUnique({ where: { domiciliarioTelegramId } });
    if (!ubicacion || !ubicacion.enVivo || ahora.getTime() - ubicacion.recibidaEn.getTime() > UMBRAL_SENAL_MS) {
      return fallo(ErrorSeguimiento.UBICACION_REQUERIDA, 'Comparte tu ubicación en tiempo real de Telegram para salir con el pedido.');
    }
    if (await this.prisma.pedido.findFirst({ where: { domiciliarioTelegramId, estado: 'EN_CAMINO', id: { not: pedidoId } } })) {
      return fallo(ErrorSeguimiento.OTRO_PEDIDO_EN_CAMINO, 'Ya llevas un pedido «en camino»; entrégalo o registra la novedad antes de salir con otro.');
    }
    if (!confirmado) return ok({ requiereConfirmacion: true as const });
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, ['RECOGIDO'], 'EN_CAMINO', domiciliarioTelegramId, ahora))) {
      return fallo(ErrorSeguimiento.ESTADO_NO_PERMITE, 'Solo un pedido «recogido» puede salir «en camino».');
    }
    await this.prisma.recorridoUbicacion.create({ data: { pedidoId, lat: ubicacion.lat, lng: ubicacion.lng, fechaHora: ahora } });
    const datos = { pedido: numeroPedido(pedidoId) };
    if (pedido!.clienteTelegramId) await this.notificador.enviar(pedido!.clienteTelegramId, 'pedido_en_camino', datos);
    await this.avisarPersonal(pedido!.negocioId, 'pedido_en_camino_personal', datos);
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
    const datos = { pedido: numeroPedido(pedidoId) };
    if (pedido!.clienteTelegramId) await this.notificador.enviar(pedido!.clienteTelegramId, 'pedido_entregado', datos);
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
    const datos = { pedido: numeroPedido(pedidoId), novedad: motivo };
    await this.avisarPersonal(pedido!.negocioId, 'pedido_con_novedad', datos);
    if (pedido!.clienteTelegramId) await this.notificador.enviar(pedido!.clienteTelegramId, 'pedido_con_novedad_cliente', { pedido: datos.pedido });
    this.registro.info('pedido con novedad', { pedidoId, tipo: novedad.tipo });
    return ok({ requiereConfirmacion: false as const, aplicado: true as const });
  }
}
