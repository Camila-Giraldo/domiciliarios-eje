/**
 * Contrato del módulo pedidos_negocio (SPEC-009 v1.2, incremento 4: REQ-015).
 * El contrato se escribió en S3 a partir de los casos TC-167 a TC-185 aprobados por Camila; la implementación la hizo
 * el asistente sin cambiar firmas ni códigos.
 */
import { Prisma, PrismaClient, Producto } from '@prisma/client';
import { Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';
import { esPersonal } from '../../comunes/acceso';
import { clienteParaAvisos, telefonoInternacional } from '../../comunes/cliente-pedido';
import { InventarioInsuficiente, apartar, cerrarInventario, revisarDisponibles } from '../../comunes/inventario';
import { cambiarEstadoPedido, numeroPedido } from '../../comunes/pedido-estado';
import { VERSION_TEXTOS, textoClienteNegocio } from '../../comunes/textos-legales';
import { fallo, formatoPesos, ok, okVacio, vacio } from '../../comunes/util';
import { ConfiguracionServicio } from '../configuracion/configuracion.contrato';

export const ErrorPedidosNegocio = {
  SIN_PERMISO: 'SIN_PERMISO',
  SUSCRIPCION_VENCIDA: 'SUSCRIPCION_VENCIDA',
  SIN_ZONAS: 'SIN_ZONAS',
  SIN_COBERTURA: 'SIN_COBERTURA',
  DATO_OBLIGATORIO: 'DATO_OBLIGATORIO',
  PUNTO_REQUERIDO: 'PUNTO_REQUERIDO',
  AUTORIZACION_REQUERIDA: 'AUTORIZACION_REQUERIDA',
  FORMA_PAGO_INVALIDA: 'FORMA_PAGO_INVALIDA',
  PRODUCTO_NO_DISPONIBLE: 'PRODUCTO_NO_DISPONIBLE',
  ITEM_INVALIDO: 'ITEM_INVALIDO',
  SIN_ITEMS: 'SIN_ITEMS',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
  ESTADO_NO_PERMITE: 'ESTADO_NO_PERMITE',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
  INVENTARIO_INSUFICIENTE: 'INVENTARIO_INSUFICIENTE',
} as const;

/** Un ítem del consumo: un producto del catálogo con su cantidad, o un valor libre en COP con su descripción (RF-002). */
export type ItemNegocio =
  | { productoId: string; cantidad: number }
  | { descripcion: string; valor: number };

export interface RegistroPedidoNegocioCmd {
  tipo: 'DOMICILIO' | 'LOCAL';
  items: ItemNegocio[];
  formaPagoId: string;
  /** Obligatorios a domicilio (RF-003); en el local se pueden enviar solo el teléfono o nada (RF-007). */
  zonaId?: string;
  direccion?: string;
  referencias?: string;
  telefono?: string;
  /** Punto de entrega marcado en el mapa de la Mini App (CL-001). */
  punto?: { lat: number; lng: number };
  /** Casilla «el cliente autorizó el tratamiento de sus datos» (RF-004, RF-005). */
  autorizacionDatos: boolean;
}

export interface CotizacionNegocio {
  subtotal: number;
  tarifa: number;
  total: number;
}

export type RespuestaRegistro =
  | { tipo: 'REQUIERE_CONFIRMACION'; resumen: CotizacionNegocio }
  | { tipo: 'CREADO'; pedidoId: string; numero: string };

/** Datos que la Mini App necesita para el formulario de registro (catálogo activo, zonas, formas de pago y aviso). */
export interface DatosRegistro {
  productos: { productoId: string; nombre: string; precio: number; disponible: boolean }[];
  zonas: { zonaId: string; nombre: string; tarifa: number }[];
  formasPago: { formaPagoId: string; nombre: string }[];
  aviso: { version: string; texto: string };
}

/** Límites del ítem libre aprobados por Camila (TC-181). */
export const LARGO_MAXIMO_DESCRIPCION = 80;

type Falla = ReturnType<typeof fallo>;
type Linea = { producto: Producto; cantidad: number } | { descripcion: string; valor: number };

/** Comando ya validado: datos limpios, líneas del consumo y la tarifa de la zona. */
interface Validado {
  lineas: Linea[];
  cotizacion: CotizacionNegocio;
  telefono: string | null;
  direccion: string | null;
  formaPagoId: string;
}

export class PedidosNegocioServicio {
  private readonly configuracion: ConfiguracionServicio;

  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {
    this.configuracion = new ConfiguracionServicio(prisma, notificador, reloj, registro);
  }

  private sinPermiso(): Falla {
    return fallo(ErrorPedidosNegocio.SIN_PERMISO, 'Solo el administrador o un empleado del negocio registra pedidos.');
  }

  /** Para la Mini App: catálogo, zonas y formas de pago activas del negocio, y el aviso vigente para leer al cliente. */
  async datosRegistro(actorTelegramId: string, negocioId: string): Promise<Resultado<DatosRegistro>> {
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) return this.sinPermiso();
    const negocio = await this.prisma.negocio.findUniqueOrThrow({ where: { id: negocioId } });
    const productos = await this.prisma.producto.findMany({ where: { negocioId, estado: { not: 'DESACTIVADO' } }, orderBy: { nombre: 'asc' } });
    const zonas = await this.prisma.zonaCobertura.findMany({ where: { negocioId, activa: true }, orderBy: { nombreBarrio: 'asc' } });
    const formas = await this.prisma.formaPagoNegocio.findMany({ where: { negocioId, activa: true }, orderBy: { nombre: 'asc' } });
    return ok({
      // SPEC-009 RF-014: se ofrece si está activo y tiene unidades disponibles.
      productos: productos.map((p) => ({ productoId: p.id, nombre: p.nombre, precio: p.precio, disponible: p.estado === 'ACTIVO' && p.cantidadDisponible > 0 })),
      zonas: zonas.map((z) => ({ zonaId: z.id, nombre: z.nombreBarrio, tarifa: z.tarifaDomicilio })),
      formasPago: formas.map((f) => ({ formaPagoId: f.id, nombre: f.nombre })),
      aviso: { version: VERSION_TEXTOS, texto: textoClienteNegocio(negocio.nombreComercial, negocio.correoHabeasData) },
    });
  }

  /** Total del pedido (consumo + tarifa de la zona si es a domicilio), sin guardar nada. */
  async cotizar(actorTelegramId: string, negocioId: string, cmd: RegistroPedidoNegocioCmd): Promise<Resultado<CotizacionNegocio>> {
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) return this.sinPermiso();
    const consumo = await this.consumo(negocioId, cmd?.items);
    if ('error' in consumo) return consumo.error;
    let tarifa = 0;
    if (cmd.tipo === 'DOMICILIO' && cmd.zonaId) {
      const zona = await this.prisma.zonaCobertura.findFirst({ where: { id: cmd.zonaId, negocioId, activa: true } });
      if (!zona) return fallo(ErrorPedidosNegocio.SIN_COBERTURA, 'Elige una zona de cobertura activa del negocio.');
      tarifa = zona.tarifaDomicilio;
    }
    return ok({ subtotal: consumo.subtotal, tarifa, total: consumo.subtotal + tarifa });
  }

  /** RF-002, TC-181: productos activos del catálogo o ítems libres (valor entero mayor que 0 y descripción de 1 a 80). */
  private async consumo(negocioId: string, items: ItemNegocio[] | undefined): Promise<{ lineas: Linea[]; subtotal: number } | { error: Falla }> {
    if (!Array.isArray(items) || !items.length) return { error: fallo(ErrorPedidosNegocio.SIN_ITEMS, 'Agrega al menos un producto o un valor libre.') };
    const ids = items.flatMap((i) => ('productoId' in i ? [i.productoId] : []));
    const productos = new Map((await this.prisma.producto.findMany({ where: { negocioId, id: { in: ids } } })).map((p) => [p.id, p]));
    const lineas: Linea[] = [];
    for (const i of items) {
      if ('productoId' in i) {
        if (!Number.isInteger(i.cantidad) || i.cantidad < 1) {
          return { error: fallo(ErrorPedidosNegocio.ITEM_INVALIDO, 'La cantidad de cada producto debe ser 1 o más.') };
        }
        const p = productos.get(i.productoId);
        if (!p || p.estado !== 'ACTIVO') {
          return { error: fallo(ErrorPedidosNegocio.PRODUCTO_NO_DISPONIBLE, `${p ? p.nombre : 'Un producto'} no está disponible en el catálogo.`) };
        }
        lineas.push({ producto: p, cantidad: i.cantidad });
      } else {
        const descripcion = typeof i.descripcion === 'string' ? i.descripcion.trim() : '';
        if (!descripcion || descripcion.length > LARGO_MAXIMO_DESCRIPCION || !Number.isInteger(i.valor) || i.valor < 1) {
          return {
            error: fallo(ErrorPedidosNegocio.ITEM_INVALIDO, `Cada valor libre necesita un valor mayor que $0 y una descripción de 1 a ${LARGO_MAXIMO_DESCRIPCION} caracteres.`),
          };
        }
        lineas.push({ descripcion, valor: i.valor });
      }
    }
    // SPEC-009 RF-014: los productos del catálogo deben tener unidades; los valores libres no cuentan.
    const falta = await revisarDisponibles(this.prisma, negocioId, lineas.flatMap((l) => ('producto' in l ? [{ productoId: l.producto.id, cantidad: l.cantidad }] : [])));
    if (falta) return { error: fallo(ErrorPedidosNegocio.INVENTARIO_INSUFICIENTE, falta.message) };
    const subtotal = lineas.reduce((s, l) => s + ('producto' in l ? l.producto.precio * l.cantidad : l.valor), 0);
    return { lineas, subtotal };
  }

  /** Valida el comando completo sin guardar (RF-002 a RF-005, RF-007, RF-013, BR-006, BR-007, CL-001, CL-003). */
  private async validar(actorTelegramId: string, negocioId: string, cmd: RegistroPedidoNegocioCmd): Promise<Validado | { error: Falla }> {
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) return { error: this.sinPermiso() };
    if (!(await this.configuracion.admitePedidos(negocioId))) {
      return { error: fallo(ErrorPedidosNegocio.SUSCRIPCION_VENCIDA, 'El negocio tiene la suscripción vencida; no se pueden registrar pedidos.') };
    }
    if (cmd?.tipo !== 'DOMICILIO' && cmd?.tipo !== 'LOCAL') {
      return { error: fallo(ErrorPedidosNegocio.DATO_OBLIGATORIO, 'Elige si el pedido es a domicilio o en el local.') };
    }
    const consumo = await this.consumo(negocioId, cmd.items);
    if ('error' in consumo) return consumo;
    const forma = cmd.formaPagoId ? await this.prisma.formaPagoNegocio.findFirst({ where: { id: cmd.formaPagoId, negocioId, activa: true } }) : null;
    if (!forma) return { error: fallo(ErrorPedidosNegocio.FORMA_PAGO_INVALIDA, 'Elige una de las formas de pago activas del negocio.') };
    const telefonoEscrito = !vacio(cmd.telefono);
    const telefono = telefonoEscrito ? telefonoInternacional(cmd.telefono) : null;
    if (telefonoEscrito && !telefono) return { error: fallo(ErrorPedidosNegocio.DATO_OBLIGATORIO, 'Escribe un teléfono válido (por ejemplo 300 000 0000).') };
    const direccion = vacio(cmd.direccion) ? null : cmd.direccion!.trim();
    let tarifa = 0;
    if (cmd.tipo === 'DOMICILIO') {
      // CL-003, BR-007: sin horario ni valor mínimo, pero con una zona activa del negocio.
      if (!(await this.prisma.zonaCobertura.count({ where: { negocioId, activa: true } }))) {
        return { error: fallo(ErrorPedidosNegocio.SIN_ZONAS, 'El negocio debe configurar al menos una zona de cobertura activa para registrar pedidos a domicilio.') };
      }
      const zona = cmd.zonaId ? await this.prisma.zonaCobertura.findFirst({ where: { id: cmd.zonaId, negocioId, activa: true } }) : null;
      if (!zona) return { error: fallo(ErrorPedidosNegocio.SIN_COBERTURA, 'Elige una zona de cobertura activa del negocio.') };
      tarifa = zona.tarifaDomicilio;
      if (!direccion) return { error: fallo(ErrorPedidosNegocio.DATO_OBLIGATORIO, 'Escribe la dirección de entrega.') };
      if (!telefono) return { error: fallo(ErrorPedidosNegocio.DATO_OBLIGATORIO, 'Escribe el teléfono de contacto del cliente.') };
      if (!cmd.punto || !Number.isFinite(cmd.punto.lat) || !Number.isFinite(cmd.punto.lng)) {
        return { error: fallo(ErrorPedidosNegocio.PUNTO_REQUERIDO, 'Marca en el mapa el punto de entrega.') };
      }
    }
    // RF-004, RF-005: con datos de contacto, la casilla de autorización es obligatoria.
    if ((telefono || direccion) && cmd.autorizacionDatos !== true) {
      return { error: fallo(ErrorPedidosNegocio.AUTORIZACION_REQUERIDA, 'Marca la casilla: debes certificar que el cliente autorizó el tratamiento de sus datos.') };
    }
    return { lineas: consumo.lineas, cotizacion: { subtotal: consumo.subtotal, tarifa, total: consumo.subtotal + tarifa }, telefono, direccion, formaPagoId: forma.id };
  }

  /** RF-001 a RF-011, RF-013; AC-001 a AC-005, AC-008, AC-009, AC-011, AC-012: registra el pedido «en preparación». */
  async registrar(
    actorTelegramId: string,
    negocioId: string,
    cmd: RegistroPedidoNegocioCmd,
    opciones: { confirmado: boolean },
  ): Promise<Resultado<RespuestaRegistro>> {
    const v = await this.validar(actorTelegramId, negocioId, cmd);
    if ('error' in v) return v.error;
    if (!opciones.confirmado) return ok({ tipo: 'REQUIERE_CONFIRMACION' as const, resumen: v.cotizacion });
    // RF-002, DEC-E108: la fecha la pone el sistema; DEC-E119: también la de la autorización y su versión.
    const ahora = this.reloj.ahora();
    const conDatos = !!(v.telefono || v.direccion);
    const aDomicilio = cmd.tipo === 'DOMICILIO';
    let pedido;
    try {
    pedido = await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const p = await tx.pedido.create({
        data: {
          negocioId, estado: 'EN_PREPARACION', tipo: cmd.tipo, origen: 'NEGOCIO', registradoPorTelegramId: actorTelegramId,
          zonaId: aDomicilio ? cmd.zonaId! : null, tarifaDomicilio: v.cotizacion.tarifa, subtotalProductos: v.cotizacion.subtotal, total: v.cotizacion.total,
          direccionEntrega: v.direccion, referencias: aDomicilio && !vacio(cmd.referencias) ? cmd.referencias!.trim() : null,
          telefonoContacto: v.telefono, puntoEntregaLat: aDomicilio ? cmd.punto!.lat : null, puntoEntregaLng: aDomicilio ? cmd.punto!.lng : null,
          formaPagoId: v.formaPagoId, autorizacionDatosEn: conDatos ? ahora : null, autorizacionDatosVersion: conDatos ? VERSION_TEXTOS : null, creadoEn: ahora,
          inventario: 'APARTADO',
        },
      });
      await apartar(tx, negocioId, v.lineas.flatMap((l) => ('producto' in l ? [{ productoId: l.producto.id, cantidad: l.cantidad }] : [])));
      for (const l of v.lineas) {
        await tx.detallePedido.create({
          data: 'producto' in l
            ? { pedidoId: p.id, productoId: l.producto.id, nombreSnapshot: l.producto.nombre, precioSnapshot: l.producto.precio, cantidad: l.cantidad }
            : { pedidoId: p.id, productoId: null, nombreSnapshot: l.descripcion, precioSnapshot: l.valor, cantidad: 1 },
        });
      }
      await tx.trazabilidadEstadoPedido.create({
        data: { pedidoId: p.id, estadoAnterior: null, estadoNuevo: 'EN_PREPARACION', actorTelegramId, fechaHora: ahora },
      });
      return p;
    });
    } catch (e) {
      if (e instanceof InventarioInsuficiente) return fallo(ErrorPedidosNegocio.INVENTARIO_INSUFICIENTE, e.message);
      throw e;
    }
    // RF-006, DEC-E93: si el teléfono es de un cliente del bot de este negocio, se le avisa (TC-176).
    const cliente = await clienteParaAvisos(this.prisma, pedido);
    if (cliente) await this.notificador.enviar(cliente, 'pedido_registrado_negocio', { pedido: numeroPedido(pedido.id), total: formatoPesos(pedido.total) });
    this.registro.info('pedido registrado por el negocio', { pedidoId: pedido.id, negocioId, tipo: cmd.tipo });
    return ok({ tipo: 'CREADO' as const, pedidoId: pedido.id, numero: numeroPedido(pedido.id) });
  }

  /** RF-012, AC-010: un pedido «en el local» pasa de «en preparación» a «entregado». */
  async entregarEnLocal(actorTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    const pedido = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!pedido) return fallo(ErrorPedidosNegocio.NO_ENCONTRADO, 'El pedido no existe.');
    if (!(await esPersonal(this.prisma, actorTelegramId, pedido.negocioId, ['ADMIN', 'EMPLEADO']))) {
      return fallo(ErrorPedidosNegocio.SIN_PERMISO, 'Solo el administrador o un empleado del negocio puede hacerlo.');
    }
    if (pedido.tipo !== 'LOCAL') {
      return fallo(ErrorPedidosNegocio.ESTADO_NO_PERMITE, 'Solo un pedido «en el local» se entrega así; los de domicilio los entrega el domiciliario.');
    }
    if (pedido.estado !== 'EN_PREPARACION') return fallo(ErrorPedidosNegocio.ESTADO_NO_PERMITE, 'Solo un pedido «en preparación» se marca entregado.');
    if (!confirmado) return fallo(ErrorPedidosNegocio.CONFIRMACION_REQUERIDA, '¿Confirmas que el pedido se entregó en el local?');
    if (!(await cambiarEstadoPedido(this.prisma, pedidoId, ['EN_PREPARACION'], 'ENTREGADO', actorTelegramId, this.reloj.ahora()))) {
      return fallo(ErrorPedidosNegocio.ESTADO_NO_PERMITE, 'Solo un pedido «en preparación» se marca entregado.');
    }
    await cerrarInventario(this.prisma, pedidoId, 'descontar');
    const cliente = await clienteParaAvisos(this.prisma, pedido);
    if (cliente) await this.notificador.enviar(cliente, 'pedido_entregado', { pedido: numeroPedido(pedidoId) });
    this.registro.info('pedido en el local entregado', { pedidoId });
    return okVacio();
  }
}
