/**
 * Contrato del módulo pedidos (SPEC-004 v1.3, incremento 1: REQ-006 y REQ-007).
 * Escrito en S3; cada método lanza NoImplementado hasta que lo implementen los agentes B.
 */
import { PrismaClient } from '@prisma/client';
import { NoImplementado, Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';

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
  FORMA_PAGO_INVALIDA: 'FORMA_PAGO_INVALIDA',
  SIN_PERMISO: 'SIN_PERMISO',
  ESTADO_NO_PERMITE: 'ESTADO_NO_PERMITE',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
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

export class PedidosServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** RF-001, RF-002, AC-001, AC-005: al entrar por el acceso de clientes; indica si debe aceptar la autorización de ese negocio. */
  async ingresarComoCliente(telegramId: string, codigoAcceso: string): Promise<Resultado<{ negocioId: string; requiereRegistro: boolean }>> {
    throw new NoImplementado('PedidosServicio.ingresarComoCliente');
  }

  /** RF-002, BR-009, AC-001: texto completo de la autorización del cliente para ese negocio. */
  async textoAutorizacionCliente(negocioId: string): Promise<{ version: string; texto: string }> {
    throw new NoImplementado('PedidosServicio.textoAutorizacionCliente');
  }

  /** RF-002, RF-003, AC-002 a AC-005. */
  async registrarCliente(cmd: RegistroClienteCmd): Promise<Resultado<{ negocioId: string }>> {
    throw new NoImplementado('PedidosServicio.registrarCliente');
  }

  /** RF-006, RF-007, AC-006, AC-007, AC-028: valida suscripción y horario al iniciar. */
  async iniciarPedido(clienteTelegramId: string, negocioId: string): Promise<Resultado> {
    throw new NoImplementado('PedidosServicio.iniciarPedido');
  }

  /** RF-004, RF-005, RF-008, AC-008, AC-009. */
  async cotizar(clienteTelegramId: string, negocioId: string, items: ItemCarrito[], zonaId: string): Promise<Resultado<Cotizacion>> {
    throw new NoImplementado('PedidosServicio.cotizar');
  }

  /** RF-009, RF-010, RF-016 a RF-018, AC-010 a AC-013, AC-019 a AC-021, AC-024, AC-026, AC-027. */
  async enviarPedido(
    clienteTelegramId: string,
    negocioId: string,
    borrador: BorradorPedido,
    opciones: OpcionesEnvio,
  ): Promise<Resultado<RespuestaEnvio>> {
    throw new NoImplementado('PedidosServicio.enviarPedido');
  }

  /** RF-011, AC-014, AC-016. */
  async confirmarPedido(actorTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    throw new NoImplementado('PedidosServicio.confirmarPedido');
  }

  /** RF-012, AC-015, AC-016. */
  async rechazarPedido(actorTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    throw new NoImplementado('PedidosServicio.rechazarPedido');
  }

  /** RF-013 a RF-015, AC-016 a AC-018: cliente o personal, hasta antes de «recogido». */
  async cancelarPedido(actorTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado> {
    throw new NoImplementado('PedidosServicio.cancelarPedido');
  }
}
