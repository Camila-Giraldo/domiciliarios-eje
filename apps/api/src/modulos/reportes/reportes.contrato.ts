/**
 * Contrato del módulo reportes (SPEC-007 v1.3, incremento 5: REQ-018 y REQ-019).
 * El contrato se escribió en S3 a partir de los casos TC-196 a TC-214 aprobados por Camila.
 */
import { EstadoPedido, PrismaClient } from '@prisma/client';
import { Registro, Reloj, Resultado } from '../../comunes/contrato';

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

  /** Zonas y domiciliarios (incluidos los ya desvinculados que tuvieron pedidos) para los filtros del historial. */
  async opcionesFiltro(actorTelegramId: string, negocioId: string): Promise<Resultado<OpcionesFiltro>> {
    throw new Error('No implementado');
  }

  /** RF-003, AC-005, AC-014, AC-016, AC-017: historial filtrable (por defecto hoy). Administrador o empleado. */
  async historial(actorTelegramId: string, negocioId: string, filtros: FiltrosHistorial): Promise<Resultado<{ desde: string; hasta: string; pedidos: FilaHistorial[] }>> {
    throw new Error('No implementado');
  }

  /** RF-001, RF-002, AC-001 a AC-003, AC-006, AC-014, CL-003, CL-005. Administrador o empleado. */
  async trazabilidad(actorTelegramId: string, negocioId: string, pedidoId: string): Promise<Resultado<Trazabilidad>> {
    throw new Error('No implementado');
  }

  /** RF-004, AC-007: pedidos por estado del período y desglose diario. Solo el administrador. */
  async reportePorEstado(actorTelegramId: string, negocioId: string, rango: Rango): Promise<Resultado<ReportePorEstado>> {
    throw new Error('No implementado');
  }

  /** RF-005, AC-008, AC-009: pedidos a domicilio y tarifas por zona (solo entregados suman). Solo el administrador. */
  async reportePorZona(actorTelegramId: string, negocioId: string, rango: Rango): Promise<Resultado<ReportePorZona>> {
    throw new Error('No implementado');
  }

  /** RF-006, RF-007, AC-009, AC-011, AC-012, AC-015: ventas del catálogo de pedidos entregados. Solo el administrador. */
  async reporteVentas(actorTelegramId: string, negocioId: string, rango: Rango): Promise<Resultado<ReporteVentas>> {
    throw new Error('No implementado');
  }
}
