/**
 * Contrato del módulo pedidos_negocio (SPEC-009 v1.2, incremento 4: REQ-015).
 * El contrato se escribió en S3 a partir de los casos TC-167 a TC-185 aprobados por Camila.
 */
import { PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';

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

export class PedidosNegocioServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** Para la Mini App: catálogo, zonas y formas de pago activas del negocio, y el aviso vigente para leer al cliente. */
  async datosRegistro(actorTelegramId: string, negocioId: string): Promise<Resultado<DatosRegistro>> {
    throw new Error('No implementado');
  }

  /** Total del pedido (consumo + tarifa de la zona si es a domicilio), sin guardar nada. */
  async cotizar(actorTelegramId: string, negocioId: string, cmd: RegistroPedidoNegocioCmd): Promise<Resultado<CotizacionNegocio>> {
    throw new Error('No implementado');
  }

  /** RF-001 a RF-011, RF-013; AC-001 a AC-005, AC-008, AC-009, AC-011, AC-012: registra el pedido «en preparación». */
  async registrar(
    actorTelegramId: string,
    negocioId: string,
    cmd: RegistroPedidoNegocioCmd,
    opciones: { confirmado: boolean },
  ): Promise<Resultado<RespuestaRegistro>> {
    throw new Error('No implementado');
  }

  /** RF-012, AC-010: un pedido «en el local» pasa de «en preparación» a «entregado». */
  async entregarEnLocal(actorTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    throw new Error('No implementado');
  }
}
