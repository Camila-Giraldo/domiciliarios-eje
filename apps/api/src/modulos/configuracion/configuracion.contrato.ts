/**
 * Contrato del módulo configuracion (SPEC-002 v1.6, incremento 1: REQ-003 y REQ-004).
 * Escrito en S3; cada método lanza NoImplementado hasta que lo implementen los agentes B.
 */
import { PrismaClient } from '@prisma/client';
import { NoImplementado, Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';

export const ErrorConfiguracion = {
  SIN_PERMISO: 'SIN_PERMISO',
  DATO_OBLIGATORIO: 'DATO_OBLIGATORIO',
  FUERA_DE_RANGO: 'FUERA_DE_RANGO',
  FORMATO_INVALIDO: 'FORMATO_INVALIDO',
  NOMBRE_DUPLICADO: 'NOMBRE_DUPLICADO',
  TIPO_NO_PERMITIDO: 'TIPO_NO_PERMITIDO',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
} as const;

export interface DatosComerciales {
  nombreComercial: string;
  direccionFisica: string;
  telefonoContacto: string;
}

export interface AccesoPublico {
  codigo: string;
  enlace: string;
  /** Contenido del QR (el enlace); la imagen se genera al vuelo (DEC-E63). */
  qr: string;
}

export interface Horario {
  apertura: string; // HH:MM
  cierre: string; // HH:MM
}

export interface ConsultaApertura {
  abierto: boolean;
  /** Horario que aplica ese día (semana o festivo); null si está cerrado. */
  horario: Horario | null;
}

export interface ResumenSuscripcion {
  negocioId: string;
  nombreComercial: string;
  estadoSuscripcion: 'AL_DIA' | 'VENCIDO';
}

export class ConfiguracionServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** RF-001, AC-001, AC-002, AC-003, AC-022. */
  async actualizarDatosComerciales(actorTelegramId: string, negocioId: string, datos: DatosComerciales): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.actualizarDatosComerciales');
  }

  /** RF-003, RF-004, AC-004: accesos de clientes para cualquier administrador; el de personal solo para el administrador. */
  async consultarAccesos(
    actorTelegramId: string,
    negocioId: string,
  ): Promise<Resultado<{ clientes: AccesoPublico; personal?: AccesoPublico }>> {
    throw new NoImplementado('ConfiguracionServicio.consultarAccesos');
  }

  /** RF-005 a RF-008, AC-005, AC-006, AC-029. El valor llega como texto, tal como lo escribe el administrador. */
  async configurarTope(actorTelegramId: string, negocioId: string, valor: string): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.configurarTope');
  }

  /** RF-006, AC-017: tope vigente (3 si el negocio no lo ha configurado). */
  async topeVigente(negocioId: string): Promise<number> {
    throw new NoImplementado('ConfiguracionServicio.topeVigente');
  }

  /** RF-009, RF-010, AC-007, AC-008, AC-028. */
  async registrarZona(
    actorTelegramId: string,
    negocioId: string,
    nombreBarrio: string,
    tarifa: number,
  ): Promise<Resultado<{ zonaId: string }>> {
    throw new NoImplementado('ConfiguracionServicio.registrarZona');
  }

  /** RF-011, AC-009: la nueva tarifa aplica solo a pedidos futuros. */
  async actualizarTarifa(actorTelegramId: string, negocioId: string, zonaId: string, tarifa: number): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.actualizarTarifa');
  }

  /** RF-012, AC-010. */
  async desactivarZona(actorTelegramId: string, negocioId: string, zonaId: string): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.desactivarZona');
  }

  /** Zonas que puede elegir el cliente (solo activas) con su tarifa vigente. */
  async zonasParaCotizar(negocioId: string): Promise<{ zonaId: string; nombreBarrio: string; tarifa: number }[]> {
    throw new NoImplementado('ConfiguracionServicio.zonasParaCotizar');
  }

  /** RF-002: horario de un día de la semana (0 = domingo). null = cerrado. */
  async configurarHorarioDia(actorTelegramId: string, negocioId: string, diaSemana: number, horario: Horario | null): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.configurarHorarioDia');
  }

  /** RF-024, AC-025: solo el dueño de la plataforma mantiene la lista de festivos. */
  async agregarFestivo(actorTelegramId: string, fecha: string, nombre: string): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.agregarFestivo');
  }

  /** Festivos que ve un negocio en su configuración (AC-025). */
  async festivosVisibles(actorTelegramId: string, negocioId: string): Promise<Resultado<{ fecha: string; nombre: string }[]>> {
    throw new NoImplementado('ConfiguracionServicio.festivosVisibles');
  }

  /** RF-025, AC-026, AC-027: el negocio cierra el festivo (null) o atiende con horario propio. */
  async configurarFestivo(actorTelegramId: string, negocioId: string, fecha: string, horario: Horario | null): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.configurarFestivo');
  }

  /** RF-002, RF-025, AC-018, AC-026, AC-027: si el negocio atiende en ese momento (hora de Colombia). */
  async consultarApertura(negocioId: string, momento: Date): Promise<ConsultaApertura> {
    throw new NoImplementado('ConfiguracionServicio.consultarApertura');
  }

  /** RF-020, AC-019. */
  async registrarFormaPago(
    actorTelegramId: string,
    negocioId: string,
    tipo: string,
    nombre: string,
  ): Promise<Resultado<{ formaPagoId: string; cobroAlEntregar: boolean }>> {
    throw new NoImplementado('ConfiguracionServicio.registrarFormaPago');
  }

  /** AC-019: formas que puede elegir el cliente (solo activas). */
  async formasPagoParaCliente(negocioId: string): Promise<{ formaPagoId: string; nombre: string; tipo: string }[]> {
    throw new NoImplementado('ConfiguracionServicio.formasPagoParaCliente');
  }

  /** RF-021, AC-020, AC-021. El valor llega como texto. */
  async configurarValorMinimo(actorTelegramId: string, negocioId: string, valor: string): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.configurarValorMinimo');
  }

  /** Valor mínimo vigente del negocio. */
  async valorMinimoVigente(negocioId: string): Promise<number> {
    throw new NoImplementado('ConfiguracionServicio.valorMinimoVigente');
  }

  /** RF-014, AC-011. */
  async listarSuscripciones(actorTelegramId: string): Promise<Resultado<ResumenSuscripcion[]>> {
    throw new NoImplementado('ConfiguracionServicio.listarSuscripciones');
  }

  /** RF-015, AC-012: cuántos pedidos no despachados se cancelarían. */
  async prepararVencimiento(actorTelegramId: string, negocioId: string): Promise<Resultado<{ pedidosACancelar: number }>> {
    throw new NoImplementado('ConfiguracionServicio.prepararVencimiento');
  }

  /** RF-016, RF-017, AC-013, AC-014: vencimiento atómico. */
  async confirmarVencimiento(actorTelegramId: string, negocioId: string, confirmacion: { confirmado: boolean }): Promise<Resultado<{ cancelados: number }>> {
    throw new NoImplementado('ConfiguracionServicio.confirmarVencimiento');
  }

  /** RF-018, AC-015. */
  async reactivarSuscripcion(actorTelegramId: string, negocioId: string, confirmacion: { confirmado: boolean }): Promise<Resultado> {
    throw new NoImplementado('ConfiguracionServicio.reactivarSuscripcion');
  }

  /** BR-003, AC-013, AC-015: si el negocio admite pedidos nuevos (suscripción al día). */
  async admitePedidos(negocioId: string): Promise<boolean> {
    throw new NoImplementado('ConfiguracionServicio.admitePedidos');
  }
}
