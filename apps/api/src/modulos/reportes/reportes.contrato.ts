/**
 * Contrato del módulo reportes (SPEC-007 v1.3, incremento 5: REQ-018 y REQ-019).
 * El contrato se escribió en S3 a partir de los casos TC-196 a TC-214 aprobados por Camila; la implementación la hizo
 * el asistente sin cambiar firmas ni códigos.
 */
import { EstadoPedido, Pedido, PrismaClient, Rol } from '@prisma/client';
import { Registro, Reloj, Resultado } from '../../comunes/contrato';
import { esPersonal } from '../../comunes/acceso';
import { hoyEnColombia } from '../../comunes/fechas';
import { nombresDe } from '../../comunes/nombres';
import { numeroPedido } from '../../comunes/pedido-estado';
import { fallo, ok } from '../../comunes/util';

const ESTADOS: EstadoPedido[] = ['RECIBIDO', 'EN_PREPARACION', 'LISTO_PARA_RECOGER', 'RECOGIDO', 'EN_CAMINO', 'ENTREGADO', 'CON_NOVEDAD', 'CANCELADO', 'RECHAZADO'];
const DIA_MS = 86_400_000;

/** Rango ya validado: fechas de Colombia y los instantes [inicio, fin) que las cubren. */
interface RangoValido {
  desde: string;
  hasta: string;
  inicio: Date;
  fin: Date;
}

const esFecha = (texto: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
};

const contar = (lista: { estado: EstadoPedido }[]) => {
  const conteo: Partial<Record<EstadoPedido, number>> = {};
  for (const p of lista) conteo[p.estado] = (conteo[p.estado] ?? 0) + 1;
  return conteo;
};

/** SPEC-007 RF-010, TC-243: confirmación del cliente de un pedido entregado; sin solicitud, no aplica. */
const confirmacionDe = (p: Pick<Pedido, 'estado' | 'confirmacionSolicitadaA' | 'confirmacionCliente'>): ConfirmacionCliente =>
  p.estado !== 'ENTREGADO' || !p.confirmacionSolicitadaA ? 'NO_APLICA' : (p.confirmacionCliente as ConfirmacionCliente | null) ?? 'SIN_CONFIRMAR';

const origenDe = (p: Pick<Pedido, 'origen' | 'tipo'>): OrigenFiltro => (p.origen !== 'NEGOCIO' ? 'BOT' : p.tipo === 'LOCAL' ? 'NEGOCIO_LOCAL' : 'NEGOCIO_DOMICILIO');

export const ErrorReportes = {
  SIN_PERMISO: 'SIN_PERMISO',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
  RANGO_INVALIDO: 'RANGO_INVALIDO',
} as const;

/** Rango de fechas AAAA-MM-DD en hora de Colombia; sin rango, el día actual (DEC-E59). Máximo 366 días (TC-204). */
export interface Rango {
  desde?: string;
  hasta?: string;
}

export const DIAS_MAXIMOS_RANGO = 366;

/** Origen del pedido para el filtro del historial (SPEC-007 RF-003). */
export type OrigenFiltro = 'BOT' | 'NEGOCIO_DOMICILIO' | 'NEGOCIO_LOCAL';

export interface FiltrosHistorial extends Rango {
  estado?: EstadoPedido;
  domiciliarioTelegramId?: string;
  zonaId?: string;
  origen?: OrigenFiltro;
}

/** Texto en lugar del cliente cuando no hay cliente del bot (TC-202, TC-203). */
export const CLIENTE_SIN_CUENTA = 'Cliente sin cuenta';
export const CLIENTE_ANONIMIZADO = 'Cliente anonimizado';

/** SPEC-007 RF-010: confirmación del cliente en un pedido entregado (TC-243). */
export type ConfirmacionCliente = 'CONFIRMADO' | 'NO_RECIBIDO' | 'SIN_CONFIRMAR' | 'NO_APLICA';

export interface FilaHistorial {
  pedidoId: string;
  numero: string;
  /** Fecha y hora de creación (el pedido cuenta en ese día, TC-206). */
  creadoEn: Date;
  estado: EstadoPedido;
  origen: OrigenFiltro;
  /** Nombre del cliente del bot, o CLIENTE_SIN_CUENTA o CLIENTE_ANONIMIZADO. Nunca teléfono ni dirección (DEC-E103). */
  cliente: string;
  zona: string | null;
  domiciliario: string | null;
  total: number;
  confirmacion: ConfirmacionCliente;
  confirmacionEn: Date | null;
}

export interface EventoTrazabilidad {
  fechaHora: Date;
  estadoAnterior: EstadoPedido | null;
  estado: EstadoPedido;
  /** Nombre del responsable; «Dueño de la plataforma» si lo hizo el dueño (CL-003). */
  responsable: string;
  motivo: string | null;
}

export interface Trazabilidad {
  pedidoId: string;
  numero: string;
  estado: EstadoPedido;
  origen: OrigenFiltro;
  cliente: string;
  zona: string | null;
  total: number;
  cobradoConfirmado: boolean;
  confirmacion: ConfirmacionCliente;
  confirmacionEn: Date | null;
  eventos: EventoTrazabilidad[];
}

export type ConteoPorEstado = Partial<Record<EstadoPedido, number>>;

export interface ReportePorEstado {
  desde: string;
  hasta: string;
  total: number;
  porEstado: ConteoPorEstado;
  /** Solo si el rango abarca más de un día (DEC-E59): un elemento por día con pedidos. */
  porDia?: { fecha: string; total: number; porEstado: ConteoPorEstado }[];
}

export interface ReportePorZona {
  desde: string;
  hasta: string;
  zonas: { zonaId: string; nombre: string; entregados: number; valorTarifas: number; otrosEstados: ConteoPorEstado }[];
}

export interface ReporteVentas {
  desde: string;
  hasta: string;
  productos: { productoId: string; nombre: string; unidades: number; valor: number; desactivado: boolean }[];
  totalUnidades: number;
  /** Pedidos no entregados del período por estado (TC-208). */
  noEntregados: ConteoPorEstado;
  /** Aviso cuando no hubo ventas de productos del catálogo (CL-004). */
  aviso?: string;
}

export interface OpcionesFiltro {
  zonas: { zonaId: string; nombre: string }[];
  domiciliarios: { telegramId: string; nombre: string }[];
}

export class ReportesServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** RNF-001, BR-002, BR-006: personal activo del negocio con esos papeles (el dueño de la plataforma no lo es). */
  private async permitido(actorTelegramId: string, negocioId: string, roles: Rol[]): Promise<boolean> {
    return esPersonal(this.prisma, actorTelegramId, negocioId, roles);
  }

  private sinPermiso(soloAdmin: boolean) {
    return fallo(ErrorReportes.SIN_PERMISO, soloAdmin
      ? 'Solo el administrador del negocio ve los reportes.'
      : 'Para consultar el historial debes ser administrador o empleado activo del negocio.');
  }

  /** BR-007, CL-006, TC-204: por defecto hoy; inicio no posterior al fin; máximo 366 días. */
  private rango(r: Rango | undefined): RangoValido | null {
    const hoy = hoyEnColombia(this.reloj.ahora());
    const desde = r?.desde?.trim() || r?.hasta?.trim() || hoy;
    const hasta = r?.hasta?.trim() || (r?.desde?.trim() ? hoy : desde);
    if (!esFecha(desde) || !esFecha(hasta) || desde > hasta) return null;
    const inicio = new Date(`${desde}T00:00:00-05:00`);
    const fin = new Date(new Date(`${hasta}T00:00:00-05:00`).getTime() + DIA_MS);
    if (Math.round((fin.getTime() - inicio.getTime()) / DIA_MS) > DIAS_MAXIMOS_RANGO) return null;
    return { desde, hasta, inicio, fin };
  }

  private rangoInvalido() {
    return fallo(ErrorReportes.RANGO_INVALIDO, `El rango de fechas no es válido: la fecha de inicio no puede ser posterior a la final y el máximo es de ${DIAS_MAXIMOS_RANGO} días.`);
  }

  /** TC-202, TC-203, DEC-E103: nombre del cliente del bot o el texto que lo reemplaza; nunca teléfono ni dirección. */
  private clienteDe(p: Pedido, nombres: Map<string, string>): string {
    if (p.clienteTelegramId) return nombres.get(p.clienteTelegramId) ?? CLIENTE_ANONIMIZADO;
    if (p.origen !== 'NEGOCIO') return CLIENTE_ANONIMIZADO;
    const borrado = !!p.autorizacionDatosEn && !p.telefonoContacto && !p.direccionEntrega;
    return borrado ? CLIENTE_ANONIMIZADO : CLIENTE_SIN_CUENTA;
  }

  private async zonasDe(negocioId: string): Promise<Map<string, string>> {
    const zonas = await this.prisma.zonaCobertura.findMany({ where: { negocioId } });
    return new Map(zonas.map((z) => [z.id, z.nombreBarrio]));
  }

  /** Zonas y domiciliarios (incluidos los ya desvinculados que tuvieron pedidos) para los filtros del historial. */
  async opcionesFiltro(actorTelegramId: string, negocioId: string): Promise<Resultado<OpcionesFiltro>> {
    if (!(await this.permitido(actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) return this.sinPermiso(false);
    const zonas = await this.prisma.zonaCobertura.findMany({ where: { negocioId }, orderBy: { nombreBarrio: 'asc' } });
    const vinculos = await this.prisma.vinculacionPersonal.findMany({ where: { negocioId, rol: 'DOMICILIARIO' }, include: { usuario: true } });
    const conPedidos = await this.prisma.pedido.findMany({ where: { negocioId, domiciliarioTelegramId: { not: null } }, distinct: ['domiciliarioTelegramId'], select: { domiciliarioTelegramId: true } });
    const ids = [...new Set([...vinculos.map((v) => v.usuario.telegramId), ...conPedidos.map((p) => p.domiciliarioTelegramId!)])];
    const nombres = await nombresDe(this.prisma, ids);
    return ok({
      zonas: zonas.map((z) => ({ zonaId: z.id, nombre: z.nombreBarrio })),
      domiciliarios: ids.map((telegramId) => ({ telegramId, nombre: nombres.get(telegramId)! })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    });
  }

  /** RF-003, AC-005, AC-014, AC-016, AC-017: historial filtrable (por defecto hoy). Administrador o empleado. */
  async historial(actorTelegramId: string, negocioId: string, filtros: FiltrosHistorial): Promise<Resultado<{ desde: string; hasta: string; pedidos: FilaHistorial[] }>> {
    if (!(await this.permitido(actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) return this.sinPermiso(false);
    const r = this.rango(filtros);
    if (!r) return this.rangoInvalido();
    if (filtros?.estado && !ESTADOS.includes(filtros.estado)) return ok({ desde: r.desde, hasta: r.hasta, pedidos: [] });
    const origen = filtros?.origen === 'BOT' ? { origen: { not: 'NEGOCIO' } }
      : filtros?.origen === 'NEGOCIO_DOMICILIO' ? { origen: 'NEGOCIO', tipo: 'DOMICILIO' as const }
        : filtros?.origen === 'NEGOCIO_LOCAL' ? { origen: 'NEGOCIO', tipo: 'LOCAL' as const } : {};
    const pedidos = await this.prisma.pedido.findMany({
      where: {
        negocioId, creadoEn: { gte: r.inicio, lt: r.fin }, ...origen,
        ...(filtros?.estado ? { estado: filtros.estado } : {}),
        ...(filtros?.domiciliarioTelegramId ? { domiciliarioTelegramId: filtros.domiciliarioTelegramId } : {}),
        ...(filtros?.zonaId ? { zonaId: filtros.zonaId } : {}),
      },
      orderBy: { creadoEn: 'desc' },
    });
    const nombres = await nombresDe(this.prisma, pedidos.flatMap((p) => [p.clienteTelegramId, p.domiciliarioTelegramId]));
    const zonas = await this.zonasDe(negocioId);
    return ok({
      desde: r.desde, hasta: r.hasta,
      pedidos: pedidos.map((p) => ({
        pedidoId: p.id, numero: numeroPedido(p.id), creadoEn: p.creadoEn, estado: p.estado, origen: origenDe(p), cliente: this.clienteDe(p, nombres),
        zona: p.zonaId ? zonas.get(p.zonaId) ?? null : null, domiciliario: p.domiciliarioTelegramId ? nombres.get(p.domiciliarioTelegramId) ?? null : null, total: p.total,
        confirmacion: confirmacionDe(p), confirmacionEn: p.confirmacionClienteEn,
      })),
    });
  }

  /** RF-001, RF-002, AC-001 a AC-003, AC-006, AC-014, CL-003, CL-005. Administrador o empleado. */
  async trazabilidad(actorTelegramId: string, negocioId: string, pedidoId: string): Promise<Resultado<Trazabilidad>> {
    if (!(await this.permitido(actorTelegramId, negocioId, ['ADMIN', 'EMPLEADO']))) return this.sinPermiso(false);
    const p = await this.prisma.pedido.findUnique({ where: { id: pedidoId } });
    // E2: un pedido de otro negocio se trata como inexistente (aislamiento entre negocios).
    if (!p || p.negocioId !== negocioId) return fallo(ErrorReportes.NO_ENCONTRADO, 'El pedido no fue encontrado.');
    const eventos = await this.prisma.trazabilidadEstadoPedido.findMany({ where: { pedidoId }, orderBy: { fechaHora: 'asc' } });
    const nombres = await nombresDe(this.prisma, [...eventos.map((e) => e.actorTelegramId), p.clienteTelegramId]);
    const zonas = await this.zonasDe(negocioId);
    return ok({
      pedidoId: p.id, numero: numeroPedido(p.id), estado: p.estado, origen: origenDe(p), cliente: this.clienteDe(p, nombres),
      zona: p.zonaId ? zonas.get(p.zonaId) ?? null : null, total: p.total, cobradoConfirmado: p.cobradoConfirmado,
      confirmacion: confirmacionDe(p), confirmacionEn: p.confirmacionClienteEn,
      eventos: eventos.map((e) => ({
        fechaHora: e.fechaHora, estadoAnterior: e.estadoAnterior, estado: e.estadoNuevo, responsable: nombres.get(e.actorTelegramId)!, motivo: e.motivo,
      })),
    });
  }

  /** Pedidos del negocio creados en el rango (TC-206: cuentan el día de creación, hora de Colombia). */
  private enRango(negocioId: string, r: RangoValido) {
    return this.prisma.pedido.findMany({ where: { negocioId, creadoEn: { gte: r.inicio, lt: r.fin } } });
  }

  /** RF-004, AC-007: pedidos por estado del período y desglose diario. Solo el administrador. */
  async reportePorEstado(actorTelegramId: string, negocioId: string, rango: Rango): Promise<Resultado<ReportePorEstado>> {
    if (!(await this.permitido(actorTelegramId, negocioId, ['ADMIN']))) return this.sinPermiso(true);
    const r = this.rango(rango);
    if (!r) return this.rangoInvalido();
    const pedidos = await this.enRango(negocioId, r);
    const reporte: ReportePorEstado = { desde: r.desde, hasta: r.hasta, total: pedidos.length, porEstado: contar(pedidos) };
    if (r.desde !== r.hasta) {
      const dias = new Map<string, Pedido[]>();
      for (const p of pedidos) {
        const fecha = hoyEnColombia(p.creadoEn);
        dias.set(fecha, [...(dias.get(fecha) ?? []), p]);
      }
      reporte.porDia = [...dias.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([fecha, lista]) => ({ fecha, total: lista.length, porEstado: contar(lista) }));
    }
    return ok(reporte);
  }

  /** RF-005, AC-008, AC-009: pedidos a domicilio y tarifas por zona (solo entregados suman). Solo el administrador. */
  async reportePorZona(actorTelegramId: string, negocioId: string, rango: Rango): Promise<Resultado<ReportePorZona>> {
    if (!(await this.permitido(actorTelegramId, negocioId, ['ADMIN']))) return this.sinPermiso(true);
    const r = this.rango(rango);
    if (!r) return this.rangoInvalido();
    // BR-008: solo pedidos a domicilio (del bot y del negocio); los del local no tienen zona.
    const pedidos = (await this.enRango(negocioId, r)).filter((p) => p.tipo === 'DOMICILIO' && p.zonaId);
    const zonas = await this.zonasDe(negocioId);
    const grupos = new Map<string, Pedido[]>();
    for (const p of pedidos) grupos.set(p.zonaId!, [...(grupos.get(p.zonaId!) ?? []), p]);
    const lista = [...grupos.entries()].map(([zonaId, ps]) => {
      const entregados = ps.filter((p) => p.estado === 'ENTREGADO');
      return {
        zonaId, nombre: zonas.get(zonaId) ?? 'Zona eliminada', entregados: entregados.length,
        valorTarifas: entregados.reduce((s, p) => s + p.tarifaDomicilio, 0), otrosEstados: contar(ps.filter((p) => p.estado !== 'ENTREGADO')),
      };
    });
    return ok({ desde: r.desde, hasta: r.hasta, zonas: lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) });
  }

  /** RF-006, RF-007, AC-009, AC-011, AC-012, AC-015: ventas del catálogo de pedidos entregados. Solo el administrador. */
  async reporteVentas(actorTelegramId: string, negocioId: string, rango: Rango): Promise<Resultado<ReporteVentas>> {
    if (!(await this.permitido(actorTelegramId, negocioId, ['ADMIN']))) return this.sinPermiso(true);
    const r = this.rango(rango);
    if (!r) return this.rangoInvalido();
    const pedidos = await this.enRango(negocioId, r);
    const entregados = pedidos.filter((p) => p.estado === 'ENTREGADO').map((p) => p.id);
    // BR-009, TC-210: cuentan las líneas del catálogo; las de valor libre (sin producto) no.
    const lineas = entregados.length
      ? await this.prisma.detallePedido.findMany({ where: { pedidoId: { in: entregados }, productoId: { not: null } }, include: { producto: true } })
      : [];
    const porProducto = new Map<string, { productoId: string; nombre: string; unidades: number; valor: number; desactivado: boolean }>();
    for (const l of lineas) {
      const actual = porProducto.get(l.productoId!) ?? {
        productoId: l.productoId!, nombre: l.producto?.nombre ?? l.nombreSnapshot, unidades: 0, valor: 0, desactivado: l.producto?.estado === 'DESACTIVADO',
      };
      actual.unidades += l.cantidad;
      actual.valor += l.cantidad * l.precioSnapshot;
      porProducto.set(l.productoId!, actual);
    }
    // DEC-E59, CL-002: unidades, luego valor vendido y luego nombre.
    const productos = [...porProducto.values()].sort((a, b) => b.unidades - a.unidades || b.valor - a.valor || a.nombre.localeCompare(b.nombre, 'es'));
    const reporte: ReporteVentas = {
      desde: r.desde, hasta: r.hasta, productos, totalUnidades: productos.reduce((s, p) => s + p.unidades, 0),
      noEntregados: contar(pedidos.filter((p) => p.estado !== 'ENTREGADO')),
    };
    if (!productos.length) reporte.aviso = 'No hubo ventas de productos del catálogo en el período.';
    return ok(reporte);
  }
}
