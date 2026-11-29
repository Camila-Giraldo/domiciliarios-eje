/**
 * Contrato del módulo pedidos (SPEC-004 v1.3, incremento 1: REQ-006 y REQ-007).
 * El contrato se escribió en S3; la implementación la hizo el asistente sin cambiar firmas ni códigos.
 */
import { EstadoPedido, PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';
import { esClienteDe, esPersonal, personalDe } from '../../comunes/acceso';
import { ESTADOS_FINALES, bloquear, cambiarEstadoPedido, numeroPedido } from '../../comunes/pedido-estado';
import { clienteParaAvisos } from '../../comunes/cliente-pedido';
import { InventarioInsuficiente, apartar, cerrarInventario, revisarDisponibles } from '../../comunes/inventario';
import { VERSION_TEXTOS, textoClienteNegocio } from '../../comunes/textos-legales';
import { MINUTO_MS, fallo, formatoPesos, normalizar, ok, okVacio, vacio } from '../../comunes/util';
import { ConfiguracionServicio } from '../configuracion/configuracion.contrato';

export const ErrorPedidos = {
  AUTORIZACION_REQUERIDA: 'AUTORIZACION_REQUERIDA',
  MAYORIA_EDAD_REQUERIDA: 'MAYORIA_EDAD_REQUERIDA',
  CONTACTO_NO_NATIVO: 'CONTACTO_NO_NATIVO',
  ACCESO_INVALIDO: 'ACCESO_INVALIDO',
  NO_ES_CLIENTE: 'NO_ES_CLIENTE',
  SUSCRIPCION_VENCIDA: 'SUSCRIPCION_VENCIDA',
  NEGOCIO_CERRADO: 'NEGOCIO_CERRADO',
  SIN_COBERTURA: 'SIN_COBERTURA',
  PRODUCTO_NO_DISPONIBLE: 'PRODUCTO_NO_DISPONIBLE',
  BAJO_VALOR_MINIMO: 'BAJO_VALOR_MINIMO',
  PIN_REQUERIDO: 'PIN_REQUERIDO',
  DATO_OBLIGATORIO: 'DATO_OBLIGATORIO',
  FORMA_PAGO_INVALIDA: 'FORMA_PAGO_INVALIDA',
  SIN_PERMISO: 'SIN_PERMISO',
  ESTADO_NO_PERMITE: 'ESTADO_NO_PERMITE',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
  INVENTARIO_INSUFICIENTE: 'INVENTARIO_INSUFICIENTE',
} as const;

export interface AceptacionCliente {
  leyoTextoCompleto: boolean;
  mayorDeEdad: boolean;
  aceptaTratamiento: boolean;
  versionTexto: string;
}

export interface RegistroClienteCmd {
  telegramId: string;
  nombreCuenta: string;
  codigoAcceso: string;
  autorizacion: AceptacionCliente;
  contacto: { viaBotonNativo: boolean; telegramIdDelContacto: string; telefono: string };
}

export interface ItemCarrito {
  productoId: string;
  cantidad: number;
}

export interface BorradorPedido {
  items: ItemCarrito[];
  zonaId: string;
  direccion: string;
  referencias?: string;
  /** Pin de ubicación nativo de Telegram (RF-018). */
  pin?: { lat: number; lng: number };
  formaPagoId: string;
}

export interface Cotizacion {
  subtotal: number;
  tarifa: number;
  total: number;
}

export type RespuestaEnvio =
  | { tipo: 'REQUIERE_CONFIRMACION'; resumen: Cotizacion }
  | { tipo: 'POSIBLE_DUPLICADO' }
  | { tipo: 'DESCARTADO' }
  | { tipo: 'CREADO'; pedidoId: string };

export interface OpcionesEnvio {
  /** El cliente confirmó el resumen (AC-010). */
  confirmado: boolean;
  /** Respuesta al aviso de duplicado: true sigue, false descarta (AC-012, AC-013). Sin definir si no hubo aviso. */
  confirmaDuplicado?: boolean;
}

/** Estados desde los que el cliente o el personal aún pueden cancelar (RF-013, DEC-E94: desde «recogido» ya no). */
const CANCELABLES: EstadoPedido[] = ['RECIBIDO', 'EN_PREPARACION', 'LISTO_PARA_RECOGER'];
/** Ventana de posible duplicado: 5 minutos inclusive (RF-016, AC-012, AC-026). */
const VENTANA_DUPLICADO_MS = 5 * MINUTO_MS;

export interface EstadoPorNegocio {
  negocioId: string;
  nombreComercial: string;
  /** false: la consulta manual está inactiva en este negocio y no se muestran los pedidos. */
  consultaActiva: boolean;
  pedidos: { pedidoId: string; numero: string; estado: string; total: number; productos: { nombre: string; cantidad: number }[] }[];
}

export class PedidosServicio {
  private readonly configuracion: ConfiguracionServicio;

  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {
    this.configuracion = new ConfiguracionServicio(prisma, notificador, reloj, registro);
  }

  private async accesoClientes(codigoAcceso: string) {
    const acceso = await this.prisma.accesoNegocio.findUnique({ where: { codigo: (codigoAcceso ?? '').trim() } });
    return acceso && acceso.tipo === 'CLIENTE' ? acceso : null;
  }

  /** RF-001, RF-002, AC-001, AC-005: al entrar por el acceso de clientes; indica si debe aceptar la autorización de ese negocio. */
  async ingresarComoCliente(telegramId: string, codigoAcceso: string): Promise<Resultado<{ negocioId: string; requiereRegistro: boolean }>> {
    const acceso = await this.accesoClientes(codigoAcceso);
    if (!acceso) return fallo(ErrorPedidos.ACCESO_INVALIDO, 'Ese enlace o código no corresponde a ningún negocio.');
    const requiereRegistro = !(await esClienteDe(this.prisma, telegramId, acceso.negocioId));
    return ok({ negocioId: acceso.negocioId, requiereRegistro });
  }

  /** RF-002, BR-009, AC-001: texto completo de la autorización del cliente para ese negocio. */
  async textoAutorizacionCliente(negocioId: string): Promise<{ version: string; texto: string }> {
    const negocio = await this.prisma.negocio.findUniqueOrThrow({ where: { id: negocioId } });
    return { version: VERSION_TEXTOS, texto: textoClienteNegocio(negocio.nombreComercial, negocio.correoHabeasData) };
  }

  /** RF-002, RF-003, AC-002 a AC-005. */
  async registrarCliente(cmd: RegistroClienteCmd): Promise<Resultado<{ negocioId: string }>> {
    const acceso = await this.accesoClientes(cmd.codigoAcceso);
    if (!acceso) return fallo(ErrorPedidos.ACCESO_INVALIDO, 'Ese enlace o código no corresponde a ningún negocio.');
    const a = cmd.autorizacion;
    if (!a.mayorDeEdad) return fallo(ErrorPedidos.MAYORIA_EDAD_REQUERIDA, 'El servicio es solo para mayores de 18 años.');
    if (!a.leyoTextoCompleto || !a.aceptaTratamiento || a.versionTexto !== VERSION_TEXTOS) {
      return fallo(ErrorPedidos.AUTORIZACION_REQUERIDA, 'Para pedir debes leer y aceptar la autorización de tratamiento de datos.');
    }
    if (!cmd.contacto.viaBotonNativo || cmd.contacto.telegramIdDelContacto !== cmd.telegramId || vacio(cmd.contacto.telefono)) {
      return fallo(ErrorPedidos.CONTACTO_NO_NATIVO, 'Comparte tu número con el botón «Compartir mi teléfono» de Telegram; no se acepta escrito a mano.');
    }
    const ahora = this.reloj.ahora();
    const negocioId = acceso.negocioId;
    const negocio = await this.prisma.negocio.findUniqueOrThrow({ where: { id: negocioId } });
    await this.prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.upsert({
        where: { telegramId: cmd.telegramId },
        update: { nombreCuenta: cmd.nombreCuenta, telefonoVerificado: cmd.contacto.telefono },
        create: { telegramId: cmd.telegramId, nombreCuenta: cmd.nombreCuenta, telefonoVerificado: cmd.contacto.telefono },
      });
      await tx.autorizacionDatos.create({
        data: {
          usuarioId: usuario.id, negocioId, tipo: 'CLIENTE_NEGOCIO', version: a.versionTexto,
          lecturaPreviaConfirmada: true, mayorEdadConfirmada: true, fechaAceptacion: ahora,
          textoAceptado: textoClienteNegocio(negocio.nombreComercial, negocio.correoHabeasData), // SPEC-008 RF-005
        },
      });
      await tx.clienteNegocio.upsert({
        where: { negocioId_usuarioId: { negocioId, usuarioId: usuario.id } },
        update: { telefonoVerificado: cmd.contacto.telefono, ultimaActividadEn: ahora },
        create: { negocioId, usuarioId: usuario.id, telefonoVerificado: cmd.contacto.telefono, creadoEn: ahora, ultimaActividadEn: ahora },
      });
    });
    this.registro.info('cliente registrado en negocio', { negocioId });
    return ok({ negocioId });
  }

  /** RF-006, RF-007, AC-006, AC-007, AC-028: valida suscripción y horario al iniciar. */
  async iniciarPedido(clienteTelegramId: string, negocioId: string): Promise<Resultado> {
    if (!(await esClienteDe(this.prisma, clienteTelegramId, negocioId))) {
      return fallo(ErrorPedidos.NO_ES_CLIENTE, 'Primero ingresa con el enlace o el código del negocio y acepta su autorización.');
    }
    if (!(await this.configuracion.admitePedidos(negocioId))) {
      return fallo(ErrorPedidos.SUSCRIPCION_VENCIDA, 'Este negocio no está recibiendo pedidos en este momento.');
    }
    const apertura = await this.configuracion.consultarApertura(negocioId, this.reloj.ahora());
    if (!apertura.abierto) {
      const horario = apertura.horario ? `Hoy atiende de ${apertura.horario.apertura} a ${apertura.horario.cierre}.` : 'Hoy no atiende.';
      return fallo(ErrorPedidos.NEGOCIO_CERRADO, `El negocio está cerrado. ${horario}`);
    }
    return okVacio();
  }

  /** Suma los productos del carrito; falla si alguno no está activo en el negocio (AC-019). */
  private async subtotal(negocioId: string, items: ItemCarrito[]) {
    if (!items?.length || items.some((i) => !Number.isInteger(i.cantidad) || i.cantidad < 1)) {
      return { error: fallo(ErrorPedidos.PRODUCTO_NO_DISPONIBLE, 'Agrega al menos un producto con una cantidad válida.') };
    }
    const productos = await this.prisma.producto.findMany({ where: { negocioId, id: { in: items.map((i) => i.productoId) } } });
    const porId = new Map(productos.map((p) => [p.id, p]));
    const lineas = [];
    for (const i of items) {
      const p = porId.get(i.productoId);
      if (!p || p.estado !== 'ACTIVO') {
        return { error: fallo(ErrorPedidos.PRODUCTO_NO_DISPONIBLE, `${p ? p.nombre : 'Un producto'} ya no está disponible; quítalo del pedido para continuar.`) };
      }
      lineas.push({ producto: p, cantidad: i.cantidad });
    }
    // SPEC-003 RF-016: no se piden más unidades de las disponibles (el carrito no aparta, TC-224).
    const falta = await revisarDisponibles(this.prisma, negocioId, items);
    if (falta) return { error: fallo(ErrorPedidos.INVENTARIO_INSUFICIENTE, `${falta.message} Ajusta tu pedido para continuar.`) };
    return { lineas, subtotal: lineas.reduce((s, l) => s + l.producto.precio * l.cantidad, 0) };
  }

  private async zonaActiva(negocioId: string, zonaId: string) {
    return this.prisma.zonaCobertura.findFirst({ where: { id: zonaId, negocioId, activa: true } });
  }

  /** RF-004, RF-005, RF-008, AC-008, AC-009. */
  async cotizar(clienteTelegramId: string, negocioId: string, items: ItemCarrito[], zonaId: string): Promise<Resultado<Cotizacion>> {
    if (!(await esClienteDe(this.prisma, clienteTelegramId, negocioId))) {
      return fallo(ErrorPedidos.NO_ES_CLIENTE, 'Primero ingresa con el enlace o el código del negocio y acepta su autorización.');
    }
    const zona = await this.zonaActiva(negocioId, zonaId);
    if (!zona) return fallo(ErrorPedidos.SIN_COBERTURA, 'El negocio no hace domicilios a ese barrio.');
    const suma = await this.subtotal(negocioId, items);
    if (suma.error) return suma.error;
    return ok({ subtotal: suma.subtotal, tarifa: zona.tarifaDomicilio, total: suma.subtotal + zona.tarifaDomicilio });
  }

  /** Firma comparable del carrito: mismos productos y cantidades, sin importar el orden. */
  private firma(items: { productoId: string | null; cantidad: number }[]): string {
    const total = new Map<string, number>();
    for (const i of items) total.set(i.productoId ?? '', (total.get(i.productoId ?? '') ?? 0) + i.cantidad);
    return [...total.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([id, c]) => `${id}:${c}`).join('|');
  }

  /** RF-016, AC-012, AC-026: pedido igual del mismo cliente en los últimos 5 minutos (inclusive). */
  private async hayDuplicado(clienteTelegramId: string, negocioId: string, borrador: BorradorPedido, ahora: Date): Promise<boolean> {
    const recientes = await this.prisma.pedido.findMany({
      where: {
        negocioId, clienteTelegramId, zonaId: borrador.zonaId,
        creadoEn: { gte: new Date(ahora.getTime() - VENTANA_DUPLICADO_MS) },
        estado: { notIn: ['CANCELADO', 'RECHAZADO'] },
      },
    });
    const firma = this.firma(borrador.items);
    const direccion = normalizar(borrador.direccion);
    for (const p of recientes) {
      if (normalizar(p.direccionEntrega ?? '') !== direccion) continue;
      const detalles = await this.prisma.detallePedido.findMany({ where: { pedidoId: p.id } });
      if (this.firma(detalles) === firma) return true;
    }
    return false;
  }

  /** RF-009, RF-010, RF-016 a RF-018, AC-010 a AC-013, AC-019 a AC-021, AC-024, AC-026, AC-027. */
  async enviarPedido(
    clienteTelegramId: string,
    negocioId: string,
    borrador: BorradorPedido,
    opciones: OpcionesEnvio,
  ): Promise<Resultado<RespuestaEnvio>> {
    const inicio = await this.iniciarPedido(clienteTelegramId, negocioId);
    if (!inicio.ok) return inicio;
    if (vacio(borrador.direccion)) return fallo(ErrorPedidos.DATO_OBLIGATORIO, 'Escribe la dirección de entrega.');
    if (!borrador.pin || !Number.isFinite(borrador.pin.lat) || !Number.isFinite(borrador.pin.lng)) {
      return fallo(ErrorPedidos.PIN_REQUERIDO, 'Comparte el punto de entrega con el botón de ubicación de Telegram.');
    }
    const cotizacion = await this.cotizar(clienteTelegramId, negocioId, borrador.items, borrador.zonaId);
    if (!cotizacion.ok) return cotizacion;
    const minimo = await this.configuracion.valorMinimoVigente(negocioId);
    if (cotizacion.valor.subtotal < minimo) {
      return fallo(ErrorPedidos.BAJO_VALOR_MINIMO, `El pedido mínimo es ${formatoPesos(minimo)} en productos (sin contar el domicilio).`);
    }
    const forma = await this.prisma.formaPagoNegocio.findFirst({ where: { id: borrador.formaPagoId, negocioId, activa: true } });
    if (!forma) return fallo(ErrorPedidos.FORMA_PAGO_INVALIDA, 'Elige una de las formas de pago del negocio.');
    if (!opciones.confirmado) return ok({ tipo: 'REQUIERE_CONFIRMACION' as const, resumen: cotizacion.valor });

    const ahora = this.reloj.ahora();
    if (opciones.confirmaDuplicado !== true && (await this.hayDuplicado(clienteTelegramId, negocioId, borrador, ahora))) {
      return ok(opciones.confirmaDuplicado === false ? { tipo: 'DESCARTADO' as const } : { tipo: 'POSIBLE_DUPLICADO' as const });
    }
    const suma = await this.subtotal(negocioId, borrador.items);
    if (suma.error) return suma.error;
    const { subtotal, tarifa, total } = cotizacion.valor;
    let pedido;
    try {
    pedido = await this.prisma.$transaction(async (tx) => {
      // SPEC-008 CL-001: mismo candado que la supresión de datos de este cliente en el negocio; si ya se suprimió, no hay pedido.
      await bloquear(tx, `cliente:${negocioId}:${clienteTelegramId}`);
      const titular = await tx.usuario.findUnique({ where: { telegramId: clienteTelegramId } });
      const sigueCliente = titular && (await tx.clienteNegocio.findUnique({ where: { negocioId_usuarioId: { negocioId, usuarioId: titular.id } } }));
      if (!sigueCliente) return null;
      const p = await tx.pedido.create({
        data: {
          negocioId, estado: 'RECIBIDO', clienteTelegramId, zonaId: borrador.zonaId, tarifaDomicilio: tarifa,
          subtotalProductos: subtotal, total, direccionEntrega: borrador.direccion.trim(), referencias: borrador.referencias?.trim() || null,
          puntoEntregaLat: borrador.pin!.lat, puntoEntregaLng: borrador.pin!.lng, formaPagoId: forma.id, origen: 'BOT_CLIENTE', creadoEn: ahora,
          inventario: 'APARTADO',
        },
      });
      // SPEC-004 RF-020: se apartan las unidades en la misma transacción; si no alcanzan, no queda pedido.
      await apartar(tx, negocioId, suma.lineas!.map((l) => ({ productoId: l.producto.id, cantidad: l.cantidad })));
      for (const l of suma.lineas!) {
        await tx.detallePedido.create({
          data: { pedidoId: p.id, productoId: l.producto.id, nombreSnapshot: l.producto.nombre, precioSnapshot: l.producto.precio, cantidad: l.cantidad },
        });
      }
      await tx.trazabilidadEstadoPedido.create({
        data: { pedidoId: p.id, estadoAnterior: null, estadoNuevo: 'RECIBIDO', actorTelegramId: clienteTelegramId, fechaHora: ahora },
      });
      const usuario = await tx.usuario.findUniqueOrThrow({ where: { telegramId: clienteTelegramId } });
      await tx.clienteNegocio.update({ where: { negocioId_usuarioId: { negocioId, usuarioId: usuario.id } }, data: { ultimaActividadEn: ahora } });
      return p;
    });
    } catch (e) {
      if (e instanceof InventarioInsuficiente) return fallo(ErrorPedidos.INVENTARIO_INSUFICIENTE, `${e.message} Ajusta tu pedido para continuar.`);
      throw e;
    }
    if (!pedido) return fallo(ErrorPedidos.NO_ES_CLIENTE, 'Primero ingresa con el enlace o el código del negocio y acepta su autorización.');
    // AC-024: al personal solo el número del pedido y el total; nunca teléfono, dirección ni nombre del cliente.
    for (const destino of await personalDe(this.prisma, negocioId, ['ADMIN', 'EMPLEADO'])) {
      await this.notificador.enviar(destino, 'pedido_nuevo', { pedido: numeroPedido(pedido.id), pedidoId: pedido.id, total: formatoPesos(total) });
    }
    await this.notificador.enviar(clienteTelegramId, 'pedido_recibido', { pedido: numeroPedido(pedido.id), total: formatoPesos(total) });
    this.registro.info('pedido creado', { pedidoId: pedido.id, negocioId });
    return ok({ tipo: 'CREADO' as const, pedidoId: pedido.id });
  }

  private async pedidoYPermisoPersonal(actorTelegramId: string, pedidoId: string) {
    const pedido = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!pedido) return { error: fallo(ErrorPedidos.NO_ENCONTRADO, 'El pedido no existe.') };
    if (!(await esPersonal(this.prisma, actorTelegramId, pedido.negocioId, ['ADMIN', 'EMPLEADO']))) {
      return { error: fallo(ErrorPedidos.SIN_PERMISO, 'Solo el administrador o un empleado del negocio puede hacerlo.') };
    }
    return { pedido };
  }

  /** RF-011, AC-014, AC-016. */
  async confirmarPedido(actorTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    const { pedido, error } = await this.pedidoYPermisoPersonal(actorTelegramId, pedidoId);
    if (error) return error;
    if (!confirmado) return fallo(ErrorPedidos.CONFIRMACION_REQUERIDA, '¿Confirmas que el negocio acepta este pedido?');
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, ['RECIBIDO'], 'EN_PREPARACION', actorTelegramId, this.reloj.ahora()))) {
      return fallo(ErrorPedidos.ESTADO_NO_PERMITE, 'El pedido ya no está «recibido».');
    }
    if (pedido!.clienteTelegramId) {
      await this.notificador.enviar(pedido!.clienteTelegramId, 'pedido_confirmado', { pedido: numeroPedido(pedidoId), total: formatoPesos(pedido!.total) });
    }
    this.registro.info('pedido confirmado', { pedidoId });
    return okVacio();
  }

  /** RF-012, AC-015, AC-016. */
  async rechazarPedido(actorTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    const { pedido, error } = await this.pedidoYPermisoPersonal(actorTelegramId, pedidoId);
    if (error) return error;
    if (!confirmado) return fallo(ErrorPedidos.CONFIRMACION_REQUERIDA, '¿Confirmas rechazar este pedido?');
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, ['RECIBIDO'], 'RECHAZADO', actorTelegramId, this.reloj.ahora()))) {
      return fallo(ErrorPedidos.ESTADO_NO_PERMITE, 'El pedido ya no está «recibido».');
    }
    await cerrarInventario(this.prisma, pedidoId, 'devolver');
    if (pedido!.clienteTelegramId) await this.notificador.enviar(pedido!.clienteTelegramId, 'pedido_rechazado', { pedido: numeroPedido(pedidoId) });
    this.registro.info('pedido rechazado', { pedidoId });
    return okVacio();
  }

  /** RF-013 a RF-015, AC-016 a AC-018: cliente o personal, hasta antes de «recogido». */
  async cancelarPedido(actorTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    const pedido = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!pedido) return fallo(ErrorPedidos.NO_ENCONTRADO, 'El pedido no existe.');
    const esSuCliente = !!pedido.clienteTelegramId && pedido.clienteTelegramId === actorTelegramId;
    const esDelPersonal = await esPersonal(this.prisma, actorTelegramId, pedido.negocioId, ['ADMIN', 'EMPLEADO']);
    if (!esSuCliente && !esDelPersonal) return fallo(ErrorPedidos.SIN_PERMISO, 'Solo el cliente del pedido o el personal del negocio puede cancelarlo.');
    if (!CANCELABLES.includes(pedido.estado)) {
      return fallo(ErrorPedidos.ESTADO_NO_PERMITE, 'El pedido ya fue recogido por el domiciliario; no se puede cancelar.');
    }
    if (!confirmado) return fallo(ErrorPedidos.CONFIRMACION_REQUERIDA, '¿Confirmas cancelar este pedido?');
    const motivo = esSuCliente ? 'cancelado por el cliente' : 'cancelado por el negocio';
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, CANCELABLES, 'CANCELADO', actorTelegramId, this.reloj.ahora(), { motivoCancelacion: motivo, canceladoPor: actorTelegramId, motivo }))) {
      return fallo(ErrorPedidos.ESTADO_NO_PERMITE, 'El pedido ya fue recogido por el domiciliario; no se puede cancelar.');
    }
    // SPEC-004 RF-021: las unidades apartadas vuelven a disponibles.
    await cerrarInventario(this.prisma, pedidoId, 'devolver');
    // Despacho AC-012: se liberan las asignaciones y se avisa al domiciliario.
    const asignaciones = await this.prisma.asignacion.findMany({ where: { pedidoId, estado: { in: ['PENDIENTE', 'ACEPTADA'] } } });
    await this.prisma.asignacion.updateMany({
      where: { pedidoId, estado: { in: ['PENDIENTE', 'ACEPTADA'] } },
      data: { estado: 'LIBERADA', motivoLiberacion: 'pedido cancelado', respondidaEn: this.reloj.ahora() },
    });
    const datos = { pedido: numeroPedido(pedidoId), motivo };
    for (const d of new Set(asignaciones.map((a) => a.domiciliarioTelegramId))) await this.notificador.enviar(d, 'servicio_cancelado', datos);
    for (const destino of await personalDe(this.prisma, pedido.negocioId, ['ADMIN', 'EMPLEADO'])) {
      if (destino !== actorTelegramId) await this.notificador.enviar(destino, 'pedido_cancelado', datos);
    }
    const cliente = await clienteParaAvisos(this.prisma, pedido);
    if (cliente && !esSuCliente) await this.notificador.enviar(cliente, 'pedido_cancelado', datos);
    this.registro.info('pedido cancelado', { pedidoId });
    return okVacio();
  }

  /** Consulta para el bot y la Mini App (B2): pedidos en curso del negocio, sin datos del cliente. */
  async pedidosEnCurso(
    actorTelegramId: string,
    negocioId: string,
  ): Promise<Resultado<{ pedidoId: string; numero: string; estado: EstadoPedido; total: number; origen: string; tipo: 'DOMICILIO' | 'LOCAL' }[]>> {
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) {
      return fallo(ErrorPedidos.SIN_PERMISO, 'Solo el administrador o un empleado del negocio ve sus pedidos.');
    }
    const pedidos = await this.prisma.pedido.findMany({
      where: { negocioId, estado: { notIn: ESTADOS_FINALES } }, orderBy: { creadoEn: 'asc' },
    });
    return ok(pedidos.map((p) => ({ pedidoId: p.id, numero: numeroPedido(p.id), estado: p.estado, total: p.total, origen: p.origen, tipo: p.tipo })));
  }

  /** Consulta para el bot (B2): pedidos en curso del propio cliente. */
  async misPedidos(clienteTelegramId: string): Promise<{ pedidoId: string; numero: string; estado: EstadoPedido; total: number; negocio: string }[]> {
    const pedidos = await this.prisma.pedido.findMany({
      where: { clienteTelegramId, estado: { notIn: ESTADOS_FINALES } }, orderBy: { creadoEn: 'asc' },
    });
    const negocios = new Map(
      (await this.prisma.negocio.findMany({ where: { id: { in: pedidos.map((p) => p.negocioId) } } })).map((n) => [n.id, n.nombreComercial]),
    );
    return pedidos.map((p) => ({ pedidoId: p.id, numero: numeroPedido(p.id), estado: p.estado, total: p.total, negocio: negocios.get(p.negocioId) ?? '' }));
  }

  /**
   * SPEC-004 RF-019, AC-022, AC-023, AC-025 (incremento 3): «ver estado». Por cada negocio donde el cliente tiene pedidos
   * activos: si el negocio tiene activa la consulta, sus pedidos con estado y resumen; si no, solo el aviso (DEC-E68, DEC-E100).
   */
  async verEstado(clienteTelegramId: string): Promise<Resultado<EstadoPorNegocio[]>> {
    const pedidos = await this.prisma.pedido.findMany({
      where: { clienteTelegramId, estado: { notIn: ESTADOS_FINALES } }, orderBy: { creadoEn: 'asc' },
    });
    if (!pedidos.length) return ok([]);
    const negocioIds = [...new Set(pedidos.map((p) => p.negocioId))];
    const negocios = await this.prisma.negocio.findMany({ where: { id: { in: negocioIds } } });
    const config = new Map((await this.prisma.configuracionNegocio.findMany({ where: { negocioId: { in: negocioIds } } })).map((c) => [c.negocioId, c.consultaEstadoActiva]));
    const detalles = await this.prisma.detallePedido.findMany({ where: { pedidoId: { in: pedidos.map((p) => p.id) } } });
    const resultado: EstadoPorNegocio[] = negocios
      .sort((a, b) => a.nombreComercial.localeCompare(b.nombreComercial))
      .map((n) => {
        const consultaActiva = config.get(n.id) ?? true; // DEC-E68: activa por defecto
        return {
          negocioId: n.id, nombreComercial: n.nombreComercial, consultaActiva,
          pedidos: consultaActiva
            ? pedidos.filter((p) => p.negocioId === n.id).map((p) => ({
              pedidoId: p.id, numero: numeroPedido(p.id), estado: p.estado, total: p.total,
              productos: detalles.filter((d) => d.pedidoId === p.id).map((d) => ({ nombre: d.nombreSnapshot, cantidad: d.cantidad })),
            }))
            : [],
        };
      });
    return ok(resultado);
  }
}
