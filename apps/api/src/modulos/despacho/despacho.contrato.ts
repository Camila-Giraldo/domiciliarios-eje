/**
 * Contrato del módulo despacho (SPEC-005 v2.2, incremento 1: REQ-008 y REQ-009).
 * Escrito en S3; cada método lanza NoImplementado hasta que lo implementen los agentes B.
 */
import { PrismaClient } from '@prisma/client';
import { NoImplementado, Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';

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

export class DespachoServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** RF-001, AC-001, AC-002. */
  async marcarListo(actorTelegramId: string, pedidoId: string): Promise<Resultado> {
    throw new NoImplementado('DespachoServicio.marcarListo');
  }

  /** RF-002, AC-003. */
  async consolaDespacho(actorTelegramId: string, negocioId: string): Promise<Resultado<ConsolaDespacho>> {
    throw new NoImplementado('DespachoServicio.consolaDespacho');
  }

  /** RF-003, RF-004, AC-004 a AC-006: asignación atómica bajo el tope. */
  async asignar(actorTelegramId: string, pedidoId: string, domiciliarioTelegramId: string, confirmado: boolean): Promise<Resultado<{ asignacionId: string }>> {
    throw new NoImplementado('DespachoServicio.asignar');
  }

  /** RF-005, RF-006, AC-007, AC-008, AC-018: respuesta del domiciliario dentro de los 3 minutos. */
  async responderAsignacion(domiciliarioTelegramId: string, asignacionId: string, acepta: boolean): Promise<Resultado> {
    throw new NoImplementado('DespachoServicio.responderAsignacion');
  }

  /** RF-005, BR-004, RNF-005, AC-009: la llama el cron de cada minuto. Devuelve cuántas expiró. */
  async expirarAsignacionesVencidas(): Promise<number> {
    throw new NoImplementado('DespachoServicio.expirarAsignacionesVencidas');
  }

  /** RF-007, RF-008, AC-010. */
  async cambiarDisponibilidad(domiciliarioTelegramId: string, disponible: boolean, confirmado: boolean): Promise<Resultado> {
    throw new NoImplementado('DespachoServicio.cambiarDisponibilidad');
  }

  /** RF-009, RF-010, AC-011: datos del cliente solo mientras el pedido está activo y asignado a él. */
  async detalleParaDomiciliario(domiciliarioTelegramId: string, pedidoId: string): Promise<Resultado<DetalleParaDomiciliario>> {
    throw new NoImplementado('DespachoServicio.detalleParaDomiciliario');
  }

  /** RF-012, AC-013, AC-017: solo con la asignación aceptada; sin ubicación. */
  async marcarRecogido(domiciliarioTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    throw new NoImplementado('DespachoServicio.marcarRecogido');
  }

  /** BR-002: carga simultánea actual del domiciliario (pendientes, aceptados, recogidos y en camino). */
  async cargaActual(domiciliarioTelegramId: string, negocioId: string): Promise<CargaDomiciliario> {
    throw new NoImplementado('DespachoServicio.cargaActual');
  }
}
