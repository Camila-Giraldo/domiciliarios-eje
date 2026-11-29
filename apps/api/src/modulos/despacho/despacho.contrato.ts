/**
 * Contrato del módulo despacho (SPEC-005 v2.2, incremento 1: REQ-008 y REQ-009).
 * El contrato se escribió en S3; la implementación la hizo el asistente sin cambiar firmas ni códigos.
 */
import { EstadoAsignacion, EstadoPedido, Prisma, PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';
import { esPersonal, personalDe } from '../../comunes/acceso';
import { ESTADOS_FINALES, bloquear, cambiarEstadoPedido, numeroPedido } from '../../comunes/pedido-estado';
import { clienteParaAvisos } from '../../comunes/cliente-pedido';
import { MINUTO_MS, fallo, ok, okVacio } from '../../comunes/util';
import { ConfiguracionServicio } from '../configuracion/configuracion.contrato';

export const ErrorDespacho = {
  SIN_PERMISO: 'SIN_PERMISO',
  ESTADO_NO_PERMITE: 'ESTADO_NO_PERMITE',
  TOPE_ALCANZADO: 'TOPE_ALCANZADO',
  YA_ASIGNADO: 'YA_ASIGNADO',
  NO_DISPONIBLE: 'NO_DISPONIBLE',
  ASIGNACION_NO_ACEPTADA: 'ASIGNACION_NO_ACEPTADA',
  ASIGNACION_VENCIDA: 'ASIGNACION_VENCIDA',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
} as const;

export interface CargaDomiciliario {
  pendientes: number;
  aceptados: number;
  recogidos: number;
  enCamino: number;
}

export interface ConsolaDespacho {
  pedidosSinRepartidor: { pedidoId: string; estado: string; origen: string }[];
  domiciliarios: { telegramId: string; nombreCuenta: string; disponible: boolean; tope: number; carga: CargaDomiciliario }[];
}

export interface DetalleParaDomiciliario {
  productos: { nombre: string; cantidad: number }[];
  nombreCliente: string;
  direccion: string;
  referencias?: string;
  telefono: string;
}

/** Plazo para aceptar o rechazar una asignación (DEC-E54). */
const PLAZO_RESPUESTA_MS = 3 * MINUTO_MS;
/** Estados en los que el pedido espera repartidor (RF-002, RF-003). */
const DESPACHABLES: EstadoPedido[] = ['EN_PREPARACION', 'LISTO_PARA_RECOGER'];
/** Asignaciones que cuentan para la carga y bloquean otra asignación del mismo pedido. */
const ACTIVAS: EstadoAsignacion[] = ['PENDIENTE', 'ACEPTADA'];

export class DespachoServicio {
  private readonly configuracion: ConfiguracionServicio;

  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {
    this.configuracion = new ConfiguracionServicio(prisma, notificador, reloj, registro);
  }

  private async avisarPersonal(negocioId: string, plantilla: string, datos: Record<string, string>, excepto?: string) {
    for (const destino of await personalDe(this.prisma, negocioId, ['ADMIN', 'EMPLEADO'])) {
      if (destino !== excepto) await this.notificador.enviar(destino, plantilla, datos);
    }
  }

  /** RF-001, AC-001, AC-002. */
  async marcarListo(actorTelegramId: string, pedidoId: string): Promise<Resultado> {
    const pedido = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!pedido) return fallo(ErrorDespacho.NO_ENCONTRADO, 'El pedido no existe.');
    if (!(await esPersonal(this.prisma, actorTelegramId, pedido.negocioId, ['ADMIN', 'EMPLEADO']))) {
      return fallo(ErrorDespacho.SIN_PERMISO, 'Solo el administrador o un empleado del negocio puede hacerlo.');
    }
    // SPEC-009 RF-012: un pedido «en el local» no pasa por «listo para recoger».
    if (pedido.tipo === 'LOCAL') return fallo(ErrorDespacho.ESTADO_NO_PERMITE, 'Un pedido en el local se marca «entregado» desde «en preparación».');
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, ['EN_PREPARACION'], 'LISTO_PARA_RECOGER', actorTelegramId, this.reloj.ahora()))) {
      return fallo(ErrorDespacho.ESTADO_NO_PERMITE, 'Solo un pedido «en preparación» puede pasar a «listo para recoger».');
    }
    const datos = { pedido: numeroPedido(pedidoId) };
    const asignada = await this.prisma.asignacion.findFirst({ where: { pedidoId, estado: 'ACEPTADA' } });
    if (asignada) await this.notificador.enviar(asignada.domiciliarioTelegramId, 'pedido_listo', datos);
    const cliente = await clienteParaAvisos(this.prisma, pedido);
    if (cliente) await this.notificador.enviar(cliente, 'pedido_listo_cliente', datos);
    this.registro.info('pedido listo para recoger', { pedidoId });
    return okVacio();
  }

  /** RF-002, AC-003. */
  async consolaDespacho(actorTelegramId: string, negocioId: string): Promise<Resultado<ConsolaDespacho>> {
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) {
      return fallo(ErrorDespacho.SIN_PERMISO, 'Solo el administrador o un empleado del negocio ve la consola de despacho.');
    }
    const pedidos = await this.prisma.pedido.findMany({ where: { negocioId, estado: { in: DESPACHABLES }, tipo: 'DOMICILIO' }, orderBy: { creadoEn: 'asc' } });
    const ocupados = new Set(
      (await this.prisma.asignacion.findMany({ where: { negocioId, pedidoId: { in: pedidos.map((p) => p.id) }, estado: { in: ACTIVAS } } })).map((a) => a.pedidoId),
    );
    const tope = await this.configuracion.topeVigente(negocioId);
    const vinculos = await this.prisma.vinculacionPersonal.findMany({
      where: { negocioId, rol: 'DOMICILIARIO', estado: 'ACTIVA' }, include: { usuario: true }, orderBy: { usuario: { nombreCuenta: 'asc' } },
    });
    const domiciliarios = [];
    for (const v of vinculos) {
      domiciliarios.push({
        telegramId: v.usuario.telegramId, nombreCuenta: v.usuario.nombreCuenta, disponible: v.disponible, tope,
        carga: await this.cargaActual(v.usuario.telegramId, negocioId),
      });
    }
    return ok({
      pedidosSinRepartidor: pedidos.filter((p) => !ocupados.has(p.id)).map((p) => ({ pedidoId: p.id, estado: p.estado, origen: p.origen })),
      domiciliarios,
    });
  }

  /** RF-003, RF-004, AC-004 a AC-006: asignación atómica bajo el tope. */
  async asignar(actorTelegramId: string, pedidoId: string, domiciliarioTelegramId: string, confirmado: boolean): Promise<Resultado<{ asignacionId: string }>> {
    const pedido = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!pedido) return fallo(ErrorDespacho.NO_ENCONTRADO, 'El pedido no existe.');
    const negocioId = pedido.negocioId;
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) {
      return fallo(ErrorDespacho.SIN_PERMISO, 'Solo el administrador o un empleado del negocio puede asignar.');
    }
    if (pedido.tipo === 'LOCAL') return fallo(ErrorDespacho.ESTADO_NO_PERMITE, 'Un pedido en el local no se asigna a un domiciliario.');
    const vinculo = await this.prisma.vinculacionPersonal.findFirst({
      where: { negocioId, rol: 'DOMICILIARIO', estado: 'ACTIVA', usuario: { telegramId: domiciliarioTelegramId } },
    });
    if (!vinculo || !vinculo.disponible) return fallo(ErrorDespacho.NO_DISPONIBLE, 'Ese domiciliario no está disponible en tu negocio.');
    if (!confirmado) return fallo(ErrorDespacho.CONFIRMACION_REQUERIDA, '¿Confirmas asignar este pedido a ese domiciliario?');
    const tope = await this.configuracion.topeVigente(negocioId);
    const ahora = this.reloj.ahora();

    const resultado = await this.prisma.$transaction(async (tx) => {
      // Mismo orden de candados en todas las llamadas: primero el domiciliario (tope), luego el pedido (una sola asignación).
      await bloquear(tx, `domiciliario:${domiciliarioTelegramId}`);
      await bloquear(tx, `pedido:${pedidoId}`);
      const actual = await tx.pedido.findUniqueOrThrow({ where: { id: pedidoId } });
      if (!DESPACHABLES.includes(actual.estado)) return { error: ErrorDespacho.ESTADO_NO_PERMITE };
      if (await tx.asignacion.count({ where: { pedidoId, estado: { in: ACTIVAS } } })) return { error: ErrorDespacho.YA_ASIGNADO };
      const carga = await tx.asignacion.count({
        where: { domiciliarioTelegramId, negocioId, estado: { in: ACTIVAS }, pedidoId: { in: await this.pedidosActivos(tx, negocioId) } },
      });
      if (carga >= tope) return { error: ErrorDespacho.TOPE_ALCANZADO };
      const a = await tx.asignacion.create({
        data: { negocioId, pedidoId, domiciliarioTelegramId, asignadoPorTelegramId: actorTelegramId, estado: 'PENDIENTE', asignadoEn: ahora, expiraEn: new Date(ahora.getTime() + PLAZO_RESPUESTA_MS) },
      });
      await tx.pedido.update({ where: { id: pedidoId }, data: { domiciliarioTelegramId } });
      return { asignacionId: a.id };
    });

    if ('error' in resultado) {
      const mensajes: Record<string, string> = {
        [ErrorDespacho.ESTADO_NO_PERMITE]: 'Solo se asignan pedidos «en preparación» o «listo para recoger».',
        [ErrorDespacho.YA_ASIGNADO]: 'Otro usuario ya asignó este pedido.',
        [ErrorDespacho.TOPE_ALCANZADO]: `Ese domiciliario ya tiene ${tope} pedidos a cargo, el tope del negocio.`,
      };
      return fallo(resultado.error!, mensajes[resultado.error!]);
    }
    await this.notificador.enviar(domiciliarioTelegramId, 'asignacion_nueva', {
      pedido: numeroPedido(pedidoId), asignacionId: resultado.asignacionId, minutos: '3', opciones: 'Aceptar o Rechazar',
    });
    this.registro.info('pedido asignado', { pedidoId, negocioId });
    return ok({ asignacionId: resultado.asignacionId });
  }

  /** Pedidos del negocio que aún no terminan (los finales no cuentan para la carga). */
  private async pedidosActivos(tx: Prisma.TransactionClient | PrismaClient, negocioId: string): Promise<string[]> {
    const pedidos = await tx.pedido.findMany({ where: { negocioId, estado: { notIn: ESTADOS_FINALES } }, select: { id: true } });
    return pedidos.map((p) => p.id);
  }

  /** Deja la asignación en un estado final y el pedido otra vez sin repartidor, solo si seguía activa. */
  private async soltar(asignacionId: string, desde: EstadoAsignacion[], hacia: EstadoAsignacion, motivo: string | null): Promise<boolean> {
    const ahora = this.reloj.ahora();
    return this.prisma.$transaction(async (tx) => {
      const a = await tx.asignacion.findUniqueOrThrow({ where: { id: asignacionId } });
      const r = await tx.asignacion.updateMany({
        where: { id: asignacionId, estado: { in: desde } },
        data: { estado: hacia, respondidaEn: ahora, motivoLiberacion: motivo },
      });
      if (!r.count) return false;
      await tx.pedido.updateMany({ where: { id: a.pedidoId, domiciliarioTelegramId: a.domiciliarioTelegramId }, data: { domiciliarioTelegramId: null } });
      return true;
    });
  }

  /** RF-005, RF-006, AC-007, AC-008, AC-018: respuesta del domiciliario dentro de los 3 minutos. */
  async responderAsignacion(domiciliarioTelegramId: string, asignacionId: string, acepta: boolean): Promise<Resultado> {
    const a = await this.prisma.asignacion.findUnique({ where: { id: asignacionId } });
    if (!a) return fallo(ErrorDespacho.NO_ENCONTRADO, 'La asignación no existe.');
    if (a.domiciliarioTelegramId !== domiciliarioTelegramId) return fallo(ErrorDespacho.SIN_PERMISO, 'Esa asignación no es tuya.');
    if (a.estado !== 'PENDIENTE') return fallo(ErrorDespacho.ESTADO_NO_PERMITE, 'Esa asignación ya no está pendiente.');
    const ahora = this.reloj.ahora();
    const datos = { pedido: numeroPedido(a.pedidoId) };
    if (ahora.getTime() > a.expiraEn.getTime()) {
      if (await this.soltar(asignacionId, ['PENDIENTE'], 'EXPIRADA', 'sin respuesta en 3 minutos')) {
        await this.notificador.enviar(a.asignadoPorTelegramId, 'asignacion_expirada', datos);
      }
      return fallo(ErrorDespacho.ASIGNACION_VENCIDA, 'Pasaron los 3 minutos para responder; el pedido volvió a la consola de despacho.');
    }
    if (acepta) {
      const r = await this.prisma.asignacion.updateMany({ where: { id: asignacionId, estado: 'PENDIENTE' }, data: { estado: 'ACEPTADA', respondidaEn: ahora } });
      if (!r.count) return fallo(ErrorDespacho.ESTADO_NO_PERMITE, 'Esa asignación ya no está pendiente.');
      await this.prisma.pedido.update({ where: { id: a.pedidoId }, data: { domiciliarioTelegramId } });
      await this.notificador.enviar(domiciliarioTelegramId, 'asignacion_aceptada', datos);
      await this.notificador.enviar(a.asignadoPorTelegramId, 'asignacion_aceptada_personal', datos);
      this.registro.info('asignación aceptada', { asignacionId });
      return okVacio();
    }
    if (!(await this.soltar(asignacionId, ['PENDIENTE'], 'RECHAZADA', null))) {
      return fallo(ErrorDespacho.ESTADO_NO_PERMITE, 'Esa asignación ya no está pendiente.');
    }
    await this.notificador.enviar(a.asignadoPorTelegramId, 'asignacion_rechazada', datos);
    this.registro.info('asignación rechazada', { asignacionId });
    return okVacio();
  }

  /** RF-005, BR-004, RNF-005, AC-009: la llama el cron de cada minuto. Devuelve cuántas expiró. */
  async expirarAsignacionesVencidas(): Promise<number> {
    const ahora = this.reloj.ahora();
    const vencidas = await this.prisma.asignacion.findMany({ where: { estado: 'PENDIENTE', expiraEn: { lte: ahora } } });
    let expiradas = 0;
    for (const a of vencidas) {
      if (!(await this.soltar(a.id, ['PENDIENTE'], 'EXPIRADA', 'sin respuesta en 3 minutos'))) continue;
      expiradas++;
      const datos = { pedido: numeroPedido(a.pedidoId) };
      await this.notificador.enviar(a.asignadoPorTelegramId, 'asignacion_expirada', datos);
      await this.notificador.enviar(a.domiciliarioTelegramId, 'asignacion_expirada_domiciliario', datos);
    }
    if (expiradas) this.registro.info('asignaciones expiradas', { expiradas });
    return expiradas;
  }

  /** RF-007, RF-008, AC-010. */
  async cambiarDisponibilidad(domiciliarioTelegramId: string, disponible: boolean, confirmado: boolean): Promise<Resultado> {
    const vinculo = await this.prisma.vinculacionPersonal.findFirst({
      where: { rol: 'DOMICILIARIO', estado: 'ACTIVA', usuario: { telegramId: domiciliarioTelegramId } },
    });
    if (!vinculo) return fallo(ErrorDespacho.SIN_PERMISO, 'Solo un domiciliario vinculado a un negocio puede cambiar su disponibilidad.');
    if (!confirmado) {
      return fallo(ErrorDespacho.CONFIRMACION_REQUERIDA, disponible ? '¿Confirmas que estás disponible?' : '¿Confirmas que no estás disponible? Se liberarán los pedidos que no has recogido.');
    }
    await this.prisma.vinculacionPersonal.update({ where: { id: vinculo.id }, data: { disponible } });
    const negocioId = vinculo.negocioId;
    let liberados: string[] = [];
    if (!disponible) {
      const asignaciones = await this.prisma.asignacion.findMany({
        where: { negocioId, domiciliarioTelegramId, estado: { in: ACTIVAS } },
      });
      const pedidos = await this.prisma.pedido.findMany({ where: { id: { in: asignaciones.map((a) => a.pedidoId) }, estado: { in: DESPACHABLES } } });
      const noRecogidos = new Set(pedidos.map((p) => p.id));
      for (const a of asignaciones.filter((x) => noRecogidos.has(x.pedidoId))) {
        if (await this.soltar(a.id, ACTIVAS, 'LIBERADA', 'domiciliario no disponible')) liberados.push(a.pedidoId);
      }
    }
    await this.avisarPersonal(negocioId, disponible ? 'domiciliario_disponible' : 'domiciliario_no_disponible', {
      liberados: String(liberados.length), pedidos: liberados.map(numeroPedido).join(', '),
    });
    this.registro.info('disponibilidad cambiada', { negocioId, disponible, liberados: liberados.length });
    return okVacio();
  }

  /** La asignación aceptada del domiciliario para ese pedido, si existe. */
  private async asignacionDe(domiciliarioTelegramId: string, pedidoId: string, estados: EstadoAsignacion[]) {
    return this.prisma.asignacion.findFirst({ where: { pedidoId, domiciliarioTelegramId, estado: { in: estados } }, orderBy: { asignadoEn: 'desc' } });
  }

  /** RF-009, RF-010, AC-011: datos del cliente solo mientras el pedido está activo y asignado a él. */
  async detalleParaDomiciliario(domiciliarioTelegramId: string, pedidoId: string): Promise<Resultado<DetalleParaDomiciliario>> {
    const pedido = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    const sinPermiso = fallo(ErrorDespacho.SIN_PERMISO, 'Ese pedido no está activo a tu cargo.');
    if (!pedido || ESTADOS_FINALES.includes(pedido.estado)) return sinPermiso;
    if (!(await this.asignacionDe(domiciliarioTelegramId, pedidoId, ['ACEPTADA']))) return sinPermiso;
    const detalles = await this.prisma.detallePedido.findMany({ where: { pedidoId } });
    let nombreCliente = '';
    let telefono = '';
    if (pedido.clienteTelegramId) {
      const usuario = await this.prisma.usuario.findUnique({ where: { telegramId: pedido.clienteTelegramId } });
      const cliente = usuario
        ? await this.prisma.clienteNegocio.findUnique({ where: { negocioId_usuarioId: { negocioId: pedido.negocioId, usuarioId: usuario.id } } })
        : null;
      nombreCliente = usuario?.nombreCuenta ?? '';
      telefono = cliente?.telefonoVerificado ?? usuario?.telefonoVerificado ?? '';
    }
    // SPEC-009: pedido registrado por el negocio, con el teléfono de contacto que escribió el personal.
    if (!pedido.clienteTelegramId && pedido.telefonoContacto) {
      nombreCliente = 'Cliente sin cuenta';
      telefono = pedido.telefonoContacto;
    }
    return ok({
      productos: detalles.map((d) => ({ nombre: d.nombreSnapshot, cantidad: d.cantidad })),
      nombreCliente,
      direccion: pedido.direccionEntrega ?? '',
      ...(pedido.referencias ? { referencias: pedido.referencias } : {}),
      telefono,
    });
  }

  /** RF-012, AC-013, AC-017: solo con la asignación aceptada; sin ubicación. */
  async marcarRecogido(domiciliarioTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    const pedido = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!pedido) return fallo(ErrorDespacho.NO_ENCONTRADO, 'El pedido no existe.');
    const asignacion = await this.asignacionDe(domiciliarioTelegramId, pedidoId, ACTIVAS);
    if (!asignacion) return fallo(ErrorDespacho.SIN_PERMISO, 'Ese pedido no está asignado a ti.');
    if (asignacion.estado !== 'ACEPTADA') return fallo(ErrorDespacho.ASIGNACION_NO_ACEPTADA, 'Primero acepta la asignación.');
    if (!confirmado) return fallo(ErrorDespacho.CONFIRMACION_REQUERIDA, '¿Confirmas que recogiste el pedido?');
    // SPEC-001 CL-007: mismo candado que la suspensión o eliminación del domiciliario; gana solo una de las dos.
    const error = await this.prisma.$transaction(async (tx) => {
      await bloquear(tx, `domiciliario:${domiciliarioTelegramId}`);
      const vigente = await tx.asignacion.findFirst({ where: { id: asignacion.id, estado: 'ACEPTADA' } });
      const vinculo = await tx.vinculacionPersonal.findFirst({
        where: { negocioId: pedido.negocioId, rol: 'DOMICILIARIO', estado: 'ACTIVA', usuario: { telegramId: domiciliarioTelegramId } },
      });
      if (!vigente || !vinculo) return fallo(ErrorDespacho.SIN_PERMISO, 'Ese pedido ya no está asignado a ti.');
      if (!(await cambiarEstadoPedido(tx, pedidoId, ['LISTO_PARA_RECOGER'], 'RECOGIDO', domiciliarioTelegramId, this.reloj.ahora()))) {
        return fallo(ErrorDespacho.ESTADO_NO_PERMITE, 'Solo se recoge un pedido «listo para recoger».');
      }
      return null;
    });
    if (error) return error;
    const datos = { pedido: numeroPedido(pedidoId) };
    const cliente = await clienteParaAvisos(this.prisma, pedido);
    if (cliente) await this.notificador.enviar(cliente, 'pedido_recogido', datos);
    await this.avisarPersonal(pedido.negocioId, 'pedido_recogido', datos);
    this.registro.info('pedido recogido', { pedidoId });
    return okVacio();
  }

  /** BR-002: carga simultánea actual del domiciliario (pendientes, aceptados, recogidos y en camino). */
  async cargaActual(domiciliarioTelegramId: string, negocioId: string): Promise<CargaDomiciliario> {
    const asignaciones = await this.prisma.asignacion.findMany({ where: { domiciliarioTelegramId, negocioId, estado: { in: ACTIVAS } } });
    const estados = new Map(
      (await this.prisma.pedido.findMany({ where: { id: { in: asignaciones.map((a) => a.pedidoId) } }, select: { id: true, estado: true } })).map((p) => [p.id, p.estado]),
    );
    const carga: CargaDomiciliario = { pendientes: 0, aceptados: 0, recogidos: 0, enCamino: 0 };
    for (const a of asignaciones) {
      const estado = estados.get(a.pedidoId);
      if (!estado || ESTADOS_FINALES.includes(estado)) continue;
      if (a.estado === 'PENDIENTE') carga.pendientes++;
      else if (estado === 'RECOGIDO') carga.recogidos++;
      else if (estado === 'EN_CAMINO') carga.enCamino++;
      else carga.aceptados++;
    }
    return carga;
  }

  /** Consulta para el bot (B2): servicios a cargo del domiciliario (asignaciones pendientes o aceptadas de pedidos en curso). */
  async serviciosDe(
    domiciliarioTelegramId: string,
  ): Promise<{ pedidoId: string; numero: string; estado: EstadoPedido; asignacionId: string; asignacion: EstadoAsignacion }[]> {
    const asignaciones = await this.prisma.asignacion.findMany({
      where: { domiciliarioTelegramId, estado: { in: ACTIVAS } }, orderBy: { asignadoEn: 'asc' },
    });
    const pedidos = new Map(
      (await this.prisma.pedido.findMany({ where: { id: { in: asignaciones.map((a) => a.pedidoId) }, estado: { notIn: ESTADOS_FINALES } } })).map((p) => [p.id, p]),
    );
    return asignaciones
      .filter((a) => pedidos.has(a.pedidoId))
      .map((a) => ({ pedidoId: a.pedidoId, numero: numeroPedido(a.pedidoId), estado: pedidos.get(a.pedidoId)!.estado, asignacionId: a.id, asignacion: a.estado }));
  }
}

/** Estados en los que el domiciliario ya tiene el pedido en sus manos (SPEC-005 BR-010, DEC-E83). */
const EN_SUS_MANOS: EstadoPedido[] = ['RECOGIDO', 'EN_CAMINO'];

/**
 * SPEC-005 RF-013, BR-010; SPEC-001 RF-023, RF-024: se llama dentro de la transacción de la suspensión o eliminación, con
 * el candado «domiciliario:» ya tomado. Si el domiciliario tiene un pedido «recogido» o «en camino» en el negocio devuelve
 * null y no cambia nada; si no, libera sus asignaciones pendientes o aceptadas y devuelve a quién avisar por cada pedido.
 */
export async function liberarPedidosDe(
  tx: Prisma.TransactionClient,
  domiciliarioTelegramId: string,
  negocioId: string,
  ahora: Date,
): Promise<{ pedidoId: string; asignadoPorTelegramId: string }[] | null> {
  const activas = await tx.asignacion.findMany({ where: { negocioId, domiciliarioTelegramId, estado: { in: ACTIVAS } } });
  const pedidos = await tx.pedido.findMany({ where: { id: { in: activas.map((a) => a.pedidoId) } } });
  const enManos = await tx.pedido.count({ where: { negocioId, domiciliarioTelegramId, estado: { in: EN_SUS_MANOS } } });
  if (enManos || pedidos.some((p) => EN_SUS_MANOS.includes(p.estado))) return null;
  const liberables = activas.filter((a) => pedidos.some((p) => p.id === a.pedidoId && DESPACHABLES.includes(p.estado)));
  for (const a of liberables) {
    await tx.asignacion.update({ where: { id: a.id }, data: { estado: 'LIBERADA', motivoLiberacion: 'domiciliario desvinculado', respondidaEn: ahora } });
    await tx.pedido.updateMany({ where: { id: a.pedidoId, domiciliarioTelegramId }, data: { domiciliarioTelegramId: null } });
  }
  return liberables.map((a) => ({ pedidoId: a.pedidoId, asignadoPorTelegramId: a.asignadoPorTelegramId }));
}
