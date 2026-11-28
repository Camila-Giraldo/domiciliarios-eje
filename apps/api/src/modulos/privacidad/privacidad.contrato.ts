/**
 * Contrato del módulo privacidad (SPEC-008 v1.2, incremento 2: REQ-021, REQ-022 y REQ-023).
 * Escrito en S3; cada método lanza NoImplementado hasta que lo implementen los agentes B.
 * Decisiones: DEC-E104 (días hábiles), DEC-E105 (fin de la relación), DEC-E106 (negar), DEC-E109 (correo),
 * DEC-E113 (supresión de cliente), DEC-E114 (supresión de personal), DEC-E115 (corrección); casos: qa/casos/TC-privacidad.md.
 */
import { PrismaClient } from '@prisma/client';
import { NoImplementado, Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';

export const ErrorPrivacidad = {
  SIN_PERMISO: 'SIN_PERMISO',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
  NO_ES_CLIENTE: 'NO_ES_CLIENTE',
  DATO_OBLIGATORIO: 'DATO_OBLIGATORIO',
  MOTIVO_REQUERIDO: 'MOTIVO_REQUERIDO',
  CONTACTO_NO_NATIVO: 'CONTACTO_NO_NATIVO',
  FUERA_DE_PLAZO: 'FUERA_DE_PLAZO',
  PRORROGA_USADA: 'PRORROGA_USADA',
  ESTADO_NO_PERMITE: 'ESTADO_NO_PERMITE',
  UNICO_ADMINISTRADOR: 'UNICO_ADMINISTRADOR',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
} as const;

export type TipoTramite = 'CONSULTA' | 'RECLAMO';
export type ObjetoReclamo = 'CORRECCION_NOMBRE' | 'CORRECCION_TELEFONO' | 'SUPRESION' | 'REVOCACION' | 'REVOCACION_UBICACION';
export type EstadoTramite =
  | 'REGISTRADO' | 'EN_TRAMITE' | 'REQUIERE_SUBSANACION' | 'APROBADO_DIFERIDO' | 'RESUELTO' | 'RESPONDIDO' | 'NEGADO' | 'DESISTIDO';

/** Ante quién se tramita: el negocio para sus clientes; la plataforma para el personal y los administradores (DEC-E37, DEC-E84). */
export type Ambito = { negocioId: string } | { plataforma: true };

export interface AutorizacionDelTitular {
  autorizacionId: string;
  tipo: 'GENERAL_PLATAFORMA' | 'TERMINOS_Y_TRANSMISION' | 'UBICACION_DOMICILIARIO' | 'CLIENTE_NEGOCIO';
  /** Nombre del negocio si la autorización es de un negocio. */
  negocio?: string;
  version: string;
  fechaAceptacion: Date;
  revocada: boolean;
}

/** RF-004: todos los datos del titular, sin costo. */
export interface MisDatos {
  nombreCuenta: string;
  telefono: string | null;
  negociosCliente: { negocioId: string; nombreComercial: string; telefono: string }[];
  vinculos: { negocioId: string; nombreComercial: string; rol: 'ADMIN' | 'EMPLEADO' | 'DOMICILIARIO'; estado: string }[];
  autorizaciones: AutorizacionDelTitular[];
  pedidos: { pedidoId: string; numero: string; negocio: string; fecha: Date; direccion: string | null; estado: string }[];
  /** Marcas «reclamo en trámite» vigentes (RF-011). */
  marcas: { codigo: string; negocio?: string }[];
}

/** Datos del titular que ve el Responsable al tramitar; el dueño nunca ve pedidos ni clientes (RF-016). */
export interface DatosTitular {
  nombreCuenta: string;
  telefono: string | null;
  vinculos: MisDatos['vinculos'];
  autorizaciones: AutorizacionDelTitular[];
  marcas: MisDatos['marcas'];
}

export interface ResumenTramite {
  tramiteId: string;
  codigo: string;
  tipo: TipoTramite;
  objeto?: ObjetoReclamo;
  canal: 'BOT' | 'CORREO';
  estado: EstadoTramite;
  descripcion: string;
  valorNuevo?: string;
  recibidoEn: Date;
  /** AAAA-MM-DD */
  fechaLimite: string;
  limiteMarca?: string;
  marcaActiva: boolean;
  prorrogado: boolean;
}

export interface RadicacionCmd {
  titularTelegramId: string;
  ambito: Ambito;
  tipo: TipoTramite;
  /** Obligatorio en un reclamo. */
  objeto?: ObjetoReclamo;
  descripcion: string;
  /** Nombre nuevo en CORRECCION_NOMBRE (DEC-E115). */
  valorNuevo?: string;
  /** Teléfono nuevo en CORRECCION_TELEFONO, solo por el botón nativo (DEC-E115, DEC-E01). */
  contacto?: { viaBotonNativo: boolean; telegramIdDelContacto: string; telefono: string };
}

export interface RegistroPorCorreoCmd {
  nombre: string;
  correo: string;
  tipo: TipoTramite;
  objeto?: ObjetoReclamo;
  descripcion: string;
  /** AAAA-MM-DD: fecha en que llegó el correo (los plazos cuentan desde ella). */
  fechaRecibo: string;
}

export class PrivacidadServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** RF-004, RF-006, AC-003, AC-005. */
  async consultarMisDatos(titularTelegramId: string): Promise<Resultado<MisDatos>> {
    throw new NoImplementado('PrivacidadServicio.consultarMisDatos');
  }

  /** RF-005, RF-006, AC-004, AC-005: el texto exacto que se aceptó, solo para su titular. */
  async copiaAutorizacion(
    titularTelegramId: string,
    autorizacionId: string,
  ): Promise<Resultado<{ tipo: AutorizacionDelTitular['tipo']; version: string; fechaAceptacion: Date; texto: string }>> {
    throw new NoImplementado('PrivacidadServicio.copiaAutorizacion');
  }

  /** RF-007 a RF-011, AC-006 a AC-009, AC-017. */
  async radicar(cmd: RadicacionCmd): Promise<Resultado<{ tramiteId: string; codigo: string; fechaLimite: string; diferida: boolean }>> {
    throw new NoImplementado('PrivacidadServicio.radicar');
  }

  /** RF-020, AC-019: trámite de un cliente sin Telegram recibido en el correo del negocio. */
  async registrarPorCorreo(
    actorTelegramId: string,
    negocioId: string,
    cmd: RegistroPorCorreoCmd,
  ): Promise<Resultado<{ tramiteId: string; codigo: string; fechaLimite: string }>> {
    throw new NoImplementado('PrivacidadServicio.registrarPorCorreo');
  }

  /** RF-016, RF-017, RF-018, AC-012, AC-013. */
  async listarTramites(actorTelegramId: string, ambito: Ambito): Promise<Resultado<ResumenTramite[]>> {
    throw new NoImplementado('PrivacidadServicio.listarTramites');
  }

  /** RF-016, AC-012: el trámite con los datos del titular (sin pedidos ni clientes para el dueño). */
  async verTramite(actorTelegramId: string, tramiteId: string): Promise<Resultado<{ tramite: ResumenTramite; titular: DatosTitular | null }>> {
    throw new NoImplementado('PrivacidadServicio.verTramite');
  }

  /** RF-012, AC-010: dentro de los 5 días hábiles; avisa al titular con el plazo de 2 meses. */
  async requerirSubsanacion(actorTelegramId: string, tramiteId: string, motivo: string): Promise<Resultado> {
    throw new NoImplementado('PrivacidadServicio.requerirSubsanacion');
  }

  /** BR-006, TC-132: el titular completa el reclamo y vuelve a «en trámite». */
  async responderSubsanacion(titularTelegramId: string, tramiteId: string, texto: string): Promise<Resultado> {
    throw new NoImplementado('PrivacidadServicio.responderSubsanacion');
  }

  /** RF-013, AC-015: una sola prórroga, con motivo. */
  async solicitarProrroga(actorTelegramId: string, tramiteId: string, motivo: string): Promise<Resultado<{ fechaLimite: string }>> {
    throw new NoImplementado('PrivacidadServicio.solicitarProrroga');
  }

  /** RF-007: respuesta a una consulta. */
  async responderConsulta(actorTelegramId: string, tramiteId: string, respuesta: string): Promise<Resultado> {
    throw new NoImplementado('PrivacidadServicio.responderConsulta');
  }

  /** RF-010, RF-014, AC-008, AC-011: aplica el reclamo, o lo deja diferido si hay un pedido o servicio en curso. */
  async aprobar(
    actorTelegramId: string,
    tramiteId: string,
    confirmacion: { confirmado: boolean },
  ): Promise<Resultado<{ estado: 'RESUELTO' | 'APROBADO_DIFERIDO' }>> {
    throw new NoImplementado('PrivacidadServicio.aprobar');
  }

  /** RF-019, AC-016. */
  async negar(actorTelegramId: string, tramiteId: string, motivo: string, confirmacion: { confirmado: boolean }): Promise<Resultado> {
    throw new NoImplementado('PrivacidadServicio.negar');
  }

  /** RF-010, BR-005: la llama el cron de cada minuto; aplica las supresiones diferidas cuyo pedido terminó. */
  async aplicarDiferidas(): Promise<number> {
    throw new NoImplementado('PrivacidadServicio.aplicarDiferidas');
  }

  /** BR-006, RF-015, AC-014, AC-018: la llama el cron diario (desistimientos y conservación de 1 año). */
  async tareaDiaria(): Promise<{ desistidos: number; suprimidos: number }> {
    throw new NoImplementado('PrivacidadServicio.tareaDiaria');
  }
}
