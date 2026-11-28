/**
 * Contrato del módulo identidad (SPEC-001 v1.3, incremento 1: REQ-001 y REQ-002).
 * Escrito en S3 para que las pruebas rojas compilen; cada método lanza NoImplementado.
 * La implementación la hacen los agentes de construcción (B1/B2) sin cambiar estas firmas.
 */
import { PrismaClient } from '@prisma/client';
import { NoImplementado, Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';

/** Códigos de rechazo que el bot traduce a mensajes con plantillas fijas. */
export const ErrorIdentidad = {
  AUTORIZACION_REQUERIDA: 'AUTORIZACION_REQUERIDA',
  MAYORIA_EDAD_REQUERIDA: 'MAYORIA_EDAD_REQUERIDA',
  CONTACTO_NO_NATIVO: 'CONTACTO_NO_NATIVO',
  CONTACTO_DE_OTRA_CUENTA: 'CONTACTO_DE_OTRA_CUENTA',
  NOMBRE_DUPLICADO: 'NOMBRE_DUPLICADO',
  TRAMITE_VIGENTE: 'TRAMITE_VIGENTE',
  EXCLUSIVIDAD_DOMICILIARIO: 'EXCLUSIVIDAD_DOMICILIARIO',
  CONSENTIMIENTO_UBICACION_REQUERIDO: 'CONSENTIMIENTO_UBICACION_REQUERIDO',
  ACCESO_DE_CLIENTES: 'ACCESO_DE_CLIENTES',
  ACCESO_INVALIDO: 'ACCESO_INVALIDO',
  SIN_PERMISO: 'SIN_PERMISO',
  MOTIVO_REQUERIDO: 'MOTIVO_REQUERIDO',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
  SOLICITUD_RESUELTA: 'SOLICITUD_RESUELTA',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
} as const;

export type TipoTextoLegal = 'GENERAL_PLATAFORMA' | 'TERMINOS_Y_TRANSMISION' | 'UBICACION_DOMICILIARIO';

export interface ContactoCompartido {
  /** true solo si llegó por el botón nativo «compartir contacto» de Telegram. */
  viaBotonNativo: boolean;
  /** Telegram ID del dueño del contacto compartido. */
  telegramIdDelContacto: string;
  telefono: string;
}

export interface AceptacionLegal {
  leyoTextoCompleto: boolean;
  mayorDeEdad: boolean;
  aceptaTratamiento: boolean;
  versionTexto: string;
}

export interface SolicitudRegistroNegocioCmd {
  telegramId: string;
  nombreCuenta: string;
  contacto: ContactoCompartido;
  autorizacion: AceptacionLegal;
  aceptaTerminosYTransmision: boolean;
  negocio: {
    nombreComercial: string;
    ciudad: string;
    direccionFisica: string;
    telefonoContacto: string;
    correoHabeasData: string;
  };
}

export interface SolicitudVinculacionCmd {
  telegramId: string;
  nombreCuenta: string;
  contacto: ContactoCompartido;
  /** Código del acceso con el que llegó (personal o clientes). */
  codigoAcceso: string;
  rol: 'EMPLEADO' | 'DOMICILIARIO';
  autorizacion: AceptacionLegal;
  /** Obligatorio para domiciliario (DEC-E38). */
  consentimientoUbicacion?: { acepta: boolean; versionTexto: string };
}

export interface ResumenSolicitudNegocio {
  solicitudId: string;
  nombreComercial: string;
  ciudad: string;
  nombreCuentaSolicitante: string;
}

export interface ResumenSolicitudVinculacion {
  solicitudId: string;
  nombreCuenta: string;
  rolSolicitado: 'EMPLEADO' | 'DOMICILIARIO';
  creadaEn: Date;
}

export interface AccesoPublico {
  codigo: string;
  enlace: string;
}

export interface Confirmacion {
  confirmado: boolean;
}

export class IdentidadServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** RF-025, AC-025: texto completo de la autorización antes de aceptarla. */
  async textoAutorizacion(tipo: TipoTextoLegal): Promise<{ version: string; texto: string }> {
    throw new NoImplementado('IdentidadServicio.textoAutorizacion');
  }

  /** RF-001 a RF-004, AC-001 a AC-003, AC-016. */
  async solicitarRegistroNegocio(cmd: SolicitudRegistroNegocioCmd): Promise<Resultado<{ solicitudId: string }>> {
    throw new NoImplementado('IdentidadServicio.solicitarRegistroNegocio');
  }

  /** RF-006, AC-004. */
  async listarSolicitudesNegocioPendientes(actorTelegramId: string): Promise<Resultado<ResumenSolicitudNegocio[]>> {
    throw new NoImplementado('IdentidadServicio.listarSolicitudesNegocioPendientes');
  }

  /** RF-007, RF-017, AC-005. Al aprobar se activa el negocio y se generan sus dos accesos (SPEC-002 RF-003). */
  async aprobarSolicitudNegocio(
    actorTelegramId: string,
    solicitudId: string,
    confirmacion: Confirmacion,
  ): Promise<Resultado<{ negocioId: string; accesoPersonal: AccesoPublico; accesoClientes: AccesoPublico }>> {
    throw new NoImplementado('IdentidadServicio.aprobarSolicitudNegocio');
  }

  /** RF-008, RF-017, AC-006. */
  async rechazarSolicitudNegocio(
    actorTelegramId: string,
    solicitudId: string,
    motivo: string,
    confirmacion: Confirmacion,
  ): Promise<Resultado> {
    throw new NoImplementado('IdentidadServicio.rechazarSolicitudNegocio');
  }

  /** RF-009 a RF-013, RF-020, AC-007 a AC-011, AC-015, AC-019. */
  async solicitarVinculacion(cmd: SolicitudVinculacionCmd): Promise<Resultado<{ solicitudId: string }>> {
    throw new NoImplementado('IdentidadServicio.solicitarVinculacion');
  }

  /** RF-014, AC-012. */
  async listarSolicitudesVinculacion(
    actorTelegramId: string,
    negocioId: string,
  ): Promise<Resultado<ResumenSolicitudVinculacion[]>> {
    throw new NoImplementado('IdentidadServicio.listarSolicitudesVinculacion');
  }

  /** RF-015, RF-017, AC-013. */
  async aprobarVinculacion(actorTelegramId: string, solicitudId: string, confirmacion: Confirmacion): Promise<Resultado> {
    throw new NoImplementado('IdentidadServicio.aprobarVinculacion');
  }

  /** RF-016, RF-017, AC-014. */
  async rechazarVinculacion(
    actorTelegramId: string,
    solicitudId: string,
    motivo: string,
    confirmacion: Confirmacion,
  ): Promise<Resultado> {
    throw new NoImplementado('IdentidadServicio.rechazarVinculacion');
  }

  /** RF-019, AC-018. */
  async cancelarSolicitud(actorTelegramId: string, solicitudId: string, confirmacion: Confirmacion): Promise<Resultado> {
    throw new NoImplementado('IdentidadServicio.cancelarSolicitud');
  }

  /** RF-018, AC-017, AC-028: la llama el cron de cada minuto (DEC-E98). Devuelve cuántas expiró. */
  async expirarSolicitudesVencidas(): Promise<number> {
    throw new NoImplementado('IdentidadServicio.expirarSolicitudesVencidas');
  }

  /** RF-020, AC-020: solo el administrador del negocio ve el acceso de personal. */
  async consultarAccesoPersonal(actorTelegramId: string, negocioId: string): Promise<Resultado<AccesoPublico>> {
    throw new NoImplementado('IdentidadServicio.consultarAccesoPersonal');
  }
}
