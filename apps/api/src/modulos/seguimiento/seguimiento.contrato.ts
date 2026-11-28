/**
 * Contrato del módulo seguimiento (SPEC-006 v1.4, incremento 1: REQ-010).
 * El mapa, la ruta, la ubicación en los chats y la señal perdida son del incremento 3 y se agregan en su S3.
 * Escrito en S3; cada método lanza NoImplementado hasta que lo implementen los agentes B.
 */
import { PrismaClient } from '@prisma/client';
import { NoImplementado, Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';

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

export class SeguimientoServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** Entrada del webhook: una ubicación del domiciliario. enVivo = mensaje con live_period de Telegram. */
  async recibirUbicacion(domiciliarioTelegramId: string, ubicacion: { lat: number; lng: number; enVivo: boolean }): Promise<void> {
    throw new NoImplementado('SeguimientoServicio.recibirUbicacion');
  }

  /** RF-050 a RF-052, AC-050 a AC-053, AC-067: de «recogido» a «en camino». */
  async iniciarRecorrido(domiciliarioTelegramId: string, pedidoId: string, confirmado: boolean): Promise<Resultado<Paso>> {
    throw new NoImplementado('SeguimientoServicio.iniciarRecorrido');
  }

  /** RF-054, AC-054, AC-066: cobrado solo se exige si la forma de pago se cobra al entregar. */
  async marcarEntregado(domiciliarioTelegramId: string, pedidoId: string, opciones: { confirmado: boolean; cobrado?: boolean }): Promise<Resultado<Paso>> {
    throw new NoImplementado('SeguimientoServicio.marcarEntregado');
  }

  /** RF-055, AC-055. */
  async registrarNovedad(
    domiciliarioTelegramId: string,
    pedidoId: string,
    novedad: { tipo: TipoNovedad; texto?: string },
    confirmado: boolean,
  ): Promise<Resultado<Paso>> {
    throw new NoImplementado('SeguimientoServicio.registrarNovedad');
  }
}
