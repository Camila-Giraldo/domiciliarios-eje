/**
 * Contrato del módulo privacidad (SPEC-008 v1.2, incremento 2: REQ-021, REQ-022 y REQ-023).
 * El contrato se escribió en S3; la implementación la hizo el asistente sin cambiar firmas ni códigos.
 * Decisiones: DEC-E104 (días hábiles), DEC-E105 (fin de la relación), DEC-E106 (negar), DEC-E109 (correo),
 * DEC-E113 (supresión de cliente), DEC-E114 (supresión de personal), DEC-E115 (corrección); casos: qa/casos/TC-privacidad.md.
 */
import { Prisma, PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';
import { esClienteDe, esDueno, personalDe, rolEn } from '../../comunes/acceso';
import { hoyEnColombia, instanteDe, sumarAnios, sumarDiasHabiles, sumarMeses } from '../../comunes/fechas';
import { ESTADOS_FINALES, bloquear, numeroPedido } from '../../comunes/pedido-estado';
import { TEXTO_GENERAL_PLATAFORMA, TEXTO_TERMINOS_Y_TRANSMISION, TEXTO_UBICACION_DOMICILIARIO, textoClienteNegocio } from '../../comunes/textos-legales';
import { fallo, ok, okVacio, vacio } from '../../comunes/util';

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

type Tx = Prisma.TransactionClient;

const OBJETOS_DE_RETIRO: ObjetoReclamo[] = ['SUPRESION', 'REVOCACION', 'REVOCACION_UBICACION'];
const ABIERTOS: EstadoTramite[] = ['REGISTRADO', 'EN_TRAMITE', 'REQUIERE_SUBSANACION'];
const NOMBRE_OBJETO: Record<ObjetoReclamo, string> = {
  CORRECCION_NOMBRE: 'corrección del nombre',
  CORRECCION_TELEFONO: 'corrección del teléfono',
  SUPRESION: 'supresión de datos',
  REVOCACION: 'revocación de la autorización',
  REVOCACION_UBICACION: 'revocación del uso de la ubicación',
};
const ANONIMO = 'anonimo';
const SIC = 'Si no estás de acuerdo, puedes acudir a la Superintendencia de Industria y Comercio.';

const codigoDe = (numero: number) => `PRIV-${String(numero).padStart(6, '0')}`;
const prefijoSuprimido = 'suprimido-';

type FilaTramite = Awaited<ReturnType<PrismaClient['tramitePrivacidad']['findUniqueOrThrow']>>;

export class PrivacidadServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  private hoy(): string {
    return hoyEnColombia(this.reloj.ahora());
  }

  private resumen(t: FilaTramite): ResumenTramite {
    return {
      tramiteId: t.id, codigo: codigoDe(t.numero), tipo: t.tipo, ...(t.objeto ? { objeto: t.objeto } : {}), canal: t.canal, estado: t.estado,
      descripcion: t.descripcion, ...(t.valorNuevo && t.objeto === 'CORRECCION_NOMBRE' ? { valorNuevo: t.valorNuevo } : {}),
      recibidoEn: t.recibidoEn, fechaLimite: t.fechaLimite, ...(t.limiteMarca ? { limiteMarca: t.limiteMarca } : {}),
      marcaActiva: t.marcaActiva, prorrogado: t.prorrogado,
    };
  }

  private async autorizacionesDe(usuarioId: string, filtro: Prisma.AutorizacionDatosWhereInput = {}): Promise<AutorizacionDelTitular[]> {
    const lista = await this.prisma.autorizacionDatos.findMany({ where: { usuarioId, ...filtro }, orderBy: { fechaAceptacion: 'asc' } });
    const negocios = new Map(
      (await this.prisma.negocio.findMany({ where: { id: { in: lista.map((a) => a.negocioId).filter((x): x is string => !!x) } } })).map((n) => [n.id, n.nombreComercial]),
    );
    return lista.map((a) => ({
      autorizacionId: a.id, tipo: a.tipo, ...(a.tipo === 'CLIENTE_NEGOCIO' && a.negocioId ? { negocio: negocios.get(a.negocioId) } : {}),
      version: a.version, fechaAceptacion: a.fechaAceptacion, revocada: !!a.revocadaEn,
    }));
  }

  private async marcasDe(telegramId: string, filtro: Prisma.TramitePrivacidadWhereInput = {}): Promise<MisDatos['marcas']> {
    const tramites = await this.prisma.tramitePrivacidad.findMany({ where: { titularTelegramId: telegramId, marcaActiva: true, ...filtro }, orderBy: { numero: 'asc' } });
    const negocios = new Map(
      (await this.prisma.negocio.findMany({ where: { id: { in: tramites.map((t) => t.negocioId).filter((x): x is string => !!x) } } })).map((n) => [n.id, n.nombreComercial]),
    );
    return tramites.map((t) => ({ codigo: codigoDe(t.numero), ...(t.negocioId ? { negocio: negocios.get(t.negocioId) } : {}) }));
  }

  private async vinculosDe(usuarioId: string): Promise<MisDatos['vinculos']> {
    const v = await this.prisma.vinculacionPersonal.findMany({ where: { usuarioId }, include: { negocio: true }, orderBy: { negocio: { nombreComercial: 'asc' } } });
    return v.map((x) => ({ negocioId: x.negocioId, nombreComercial: x.negocio.nombreComercial, rol: x.rol, estado: x.estado }));
  }

  /** RF-004, RF-006, AC-003, AC-005. */
  async consultarMisDatos(titularTelegramId: string): Promise<Resultado<MisDatos>> {
    const usuario = await this.prisma.usuario.findUnique({ where: { telegramId: titularTelegramId } });
    if (!usuario) return fallo(ErrorPrivacidad.NO_ENCONTRADO, 'No tenemos datos tuyos registrados.');
    const clientes = await this.prisma.clienteNegocio.findMany({ where: { usuarioId: usuario.id } });
    const negocios = new Map(
      (await this.prisma.negocio.findMany({ where: { id: { in: clientes.map((c) => c.negocioId) } } })).map((n) => [n.id, n.nombreComercial]),
    );
    const pedidos = await this.prisma.pedido.findMany({ where: { clienteTelegramId: titularTelegramId }, orderBy: { creadoEn: 'asc' } });
    const nombresPedido = new Map(
      (await this.prisma.negocio.findMany({ where: { id: { in: pedidos.map((p) => p.negocioId) } } })).map((n) => [n.id, n.nombreComercial]),
    );
    return ok({
      nombreCuenta: usuario.nombreCuenta,
      telefono: usuario.telefonoVerificado,
      negociosCliente: clientes
        .map((c) => ({ negocioId: c.negocioId, nombreComercial: negocios.get(c.negocioId) ?? '', telefono: c.telefonoVerificado }))
        .sort((a, b) => a.nombreComercial.localeCompare(b.nombreComercial)),
      vinculos: await this.vinculosDe(usuario.id),
      autorizaciones: await this.autorizacionesDe(usuario.id),
      pedidos: pedidos.map((p) => ({
        pedidoId: p.id, numero: numeroPedido(p.id), negocio: nombresPedido.get(p.negocioId) ?? '', fecha: p.creadoEn, direccion: p.direccionEntrega, estado: p.estado,
      })),
      marcas: await this.marcasDe(titularTelegramId),
    });
  }

  /** RF-005, RF-006, AC-004, AC-005: el texto exacto que se aceptó, solo para su titular. */
  async copiaAutorizacion(
    titularTelegramId: string,
    autorizacionId: string,
  ): Promise<Resultado<{ tipo: AutorizacionDelTitular['tipo']; version: string; fechaAceptacion: Date; texto: string }>> {
    const a = await this.prisma.autorizacionDatos.findUnique({ where: { id: autorizacionId }, include: { usuario: true } });
    if (!a || a.usuario.telegramId !== titularTelegramId) {
      // E1 de SPEC-008: intento de ver la autorización de otra persona (sin datos personales en el log).
      if (a) this.registro.error('alerta de seguridad: consulta de una autorización ajena', { autorizacionId });
      return fallo(ErrorPrivacidad.SIN_PERMISO, 'Solo puedes ver tus propias autorizaciones.');
    }
    return ok({ tipo: a.tipo, version: a.version, fechaAceptacion: a.fechaAceptacion, texto: a.textoAceptado ?? (await this.textoVigente(a.tipo, a.negocioId)) });
  }

  /** Para autorizaciones aceptadas antes de guardar la copia exacta: el texto vigente de esa versión. */
  private async textoVigente(tipo: AutorizacionDelTitular['tipo'], negocioId: string | null): Promise<string> {
    if (tipo === 'CLIENTE_NEGOCIO' && negocioId) {
      const n = await this.prisma.negocio.findUniqueOrThrow({ where: { id: negocioId } });
      return textoClienteNegocio(n.nombreComercial, n.correoHabeasData);
    }
    return { GENERAL_PLATAFORMA: TEXTO_GENERAL_PLATAFORMA, TERMINOS_Y_TRANSMISION: TEXTO_TERMINOS_Y_TRANSMISION, UBICACION_DOMICILIARIO: TEXTO_UBICACION_DOMICILIARIO }[
      tipo as 'GENERAL_PLATAFORMA'
    ];
  }

  /** Si el titular tiene un pedido o servicio en curso, la supresión o revocación espera (RF-010, BR-005). */
  private async tieneServicioActivo(db: Tx | PrismaClient, telegramId: string, negocioId: string | null): Promise<boolean> {
    if (negocioId) {
      return (await db.pedido.count({ where: { negocioId, clienteTelegramId: telegramId, estado: { notIn: ESTADOS_FINALES } } })) > 0;
    }
    const asignaciones = await db.asignacion.findMany({ where: { domiciliarioTelegramId: telegramId, estado: { in: ['PENDIENTE', 'ACEPTADA'] } } });
    if (!asignaciones.length) return false;
    return (await db.pedido.count({ where: { id: { in: asignaciones.map((a) => a.pedidoId) }, estado: { notIn: ESTADOS_FINALES } } })) > 0;
  }

  private async responsablesDe(t: { responsable: string; negocioId: string | null }): Promise<string[]> {
    if (t.responsable === 'NEGOCIO' && t.negocioId) return personalDe(this.prisma, t.negocioId, ['ADMIN']);
    return (await this.prisma.usuario.findMany({ where: { esDuenoPlataforma: true } })).map((u) => u.telegramId);
  }

  private async avisarTitular(t: FilaTramite, plantilla: string, datos: Record<string, string>) {
    if (t.titularTelegramId) await this.notificador.enviar(t.titularTelegramId, plantilla, { codigo: codigoDe(t.numero), ...datos });
  }

  /** RF-007 a RF-011, AC-006 a AC-009, AC-017. */
  async radicar(cmd: RadicacionCmd): Promise<Resultado<{ tramiteId: string; codigo: string; fechaLimite: string; diferida: boolean }>> {
    const usuario = await this.prisma.usuario.findUnique({ where: { telegramId: cmd.titularTelegramId } });
    if (!usuario) return fallo(ErrorPrivacidad.NO_ENCONTRADO, 'No tenemos datos tuyos registrados.');
    if (vacio(cmd.descripcion)) return fallo(ErrorPrivacidad.DATO_OBLIGATORIO, 'Describe tu consulta o reclamo.');
    if (cmd.tipo === 'RECLAMO' && !cmd.objeto) return fallo(ErrorPrivacidad.DATO_OBLIGATORIO, 'Elige qué quieres corregir, suprimir o revocar.');
    const negocioId = 'negocioId' in cmd.ambito ? cmd.ambito.negocioId : null;
    if (negocioId && !(await esClienteDe(this.prisma, cmd.titularTelegramId, negocioId))) {
      return fallo(ErrorPrivacidad.NO_ES_CLIENTE, 'No eres cliente de ese negocio.');
    }
    let valorNuevo: string | null = null;
    if (cmd.tipo === 'RECLAMO' && cmd.objeto === 'CORRECCION_NOMBRE') {
      if (vacio(cmd.valorNuevo)) return fallo(ErrorPrivacidad.DATO_OBLIGATORIO, 'Escribe el nombre correcto.');
      valorNuevo = cmd.valorNuevo!.trim();
    }
    if (cmd.tipo === 'RECLAMO' && cmd.objeto === 'CORRECCION_TELEFONO') {
      // DEC-E115 y DEC-E01: el teléfono nuevo solo entra por el botón nativo de contacto de la propia cuenta.
      if (!cmd.contacto?.viaBotonNativo || cmd.contacto.telegramIdDelContacto !== cmd.titularTelegramId || vacio(cmd.contacto.telefono)) {
        return fallo(ErrorPrivacidad.CONTACTO_NO_NATIVO, 'Comparte tu número nuevo con el botón de Telegram; no se acepta escrito a mano.');
      }
      valorNuevo = cmd.contacto.telefono;
    }
    if (cmd.objeto === 'REVOCACION_UBICACION') {
      if (negocioId || !(await this.prisma.autorizacionDatos.findFirst({ where: { usuarioId: usuario.id, tipo: 'UBICACION_DOMICILIARIO', revocadaEn: null } }))) {
        return fallo(ErrorPrivacidad.NO_ENCONTRADO, 'No tienes una autorización de ubicación vigente.');
      }
    }
    const ahora = this.reloj.ahora();
    const hoy = hoyEnColombia(ahora);
    const reclamo = cmd.tipo === 'RECLAMO';
    const tramite = await this.prisma.tramitePrivacidad.create({
      data: {
        tipo: cmd.tipo, objeto: reclamo ? cmd.objeto : null, canal: 'BOT', responsable: negocioId ? 'NEGOCIO' : 'PLATAFORMA', negocioId,
        titularTelegramId: cmd.titularTelegramId, descripcion: cmd.descripcion.trim(), valorNuevo,
        estado: reclamo ? 'EN_TRAMITE' : 'REGISTRADO', recibidoEn: ahora,
        fechaLimite: await sumarDiasHabiles(this.prisma, hoy, reclamo ? 15 : 10),
        // RF-011: la marca se pone al registrar, así queda dentro de los 2 días hábiles; se guarda la fecha límite (AC-017).
        limiteMarca: reclamo ? await sumarDiasHabiles(this.prisma, hoy, 2) : null, marcaActiva: reclamo,
      },
    });
    const diferida = reclamo && OBJETOS_DE_RETIRO.includes(cmd.objeto!) && (await this.tieneServicioActivo(this.prisma, cmd.titularTelegramId, negocioId));
    await this.avisarTitular(tramite, 'tramite_recibido', {
      tipo: reclamo ? 'reclamo' : 'consulta', dias: reclamo ? '15' : '10', prorroga: reclamo ? '8' : '5', fechaLimite: tramite.fechaLimite, diferida: diferida ? 'sí' : 'no',
    });
    for (const destino of await this.responsablesDe(tramite)) {
      await this.notificador.enviar(destino, 'tramite_nuevo', {
        codigo: codigoDe(tramite.numero), tramiteId: tramite.id, tipo: reclamo ? `reclamo de ${NOMBRE_OBJETO[cmd.objeto!]}` : 'consulta', descripcion: tramite.descripcion, fechaLimite: tramite.fechaLimite,
      });
    }
    this.registro.info('trámite de privacidad radicado', { tramiteId: tramite.id, tipo: tramite.tipo });
    return ok({ tramiteId: tramite.id, codigo: codigoDe(tramite.numero), fechaLimite: tramite.fechaLimite, diferida });
  }

  /** RF-020, AC-019: trámite de un cliente sin Telegram recibido en el correo del negocio. */
  async registrarPorCorreo(
    actorTelegramId: string,
    negocioId: string,
    cmd: RegistroPorCorreoCmd,
  ): Promise<Resultado<{ tramiteId: string; codigo: string; fechaLimite: string }>> {
    if ((await rolEn(this.prisma, actorTelegramId, negocioId)) !== 'ADMIN') {
      return fallo(ErrorPrivacidad.SIN_PERMISO, 'La tramitación es responsabilidad exclusiva del Responsable del tratamiento.');
    }
    if (vacio(cmd.nombre) || vacio(cmd.correo) || vacio(cmd.descripcion) || !/^\d{4}-\d{2}-\d{2}$/.test(cmd.fechaRecibo ?? '') || (cmd.tipo === 'RECLAMO' && !cmd.objeto)) {
      return fallo(ErrorPrivacidad.DATO_OBLIGATORIO, 'Escribe el nombre, el correo, el tipo, la descripción y la fecha de recibo (AAAA-MM-DD).');
    }
    if (cmd.fechaRecibo > this.hoy()) return fallo(ErrorPrivacidad.DATO_OBLIGATORIO, 'La fecha de recibo no puede ser futura.');
    const reclamo = cmd.tipo === 'RECLAMO';
    const tramite = await this.prisma.tramitePrivacidad.create({
      data: {
        tipo: cmd.tipo, objeto: reclamo ? cmd.objeto : null, canal: 'CORREO', responsable: 'NEGOCIO', negocioId,
        nombreContacto: cmd.nombre.trim(), correoContacto: cmd.correo.trim(), descripcion: cmd.descripcion.trim(),
        estado: reclamo ? 'EN_TRAMITE' : 'REGISTRADO', recibidoEn: instanteDe(cmd.fechaRecibo),
        fechaLimite: await sumarDiasHabiles(this.prisma, cmd.fechaRecibo, reclamo ? 15 : 10),
        limiteMarca: reclamo ? await sumarDiasHabiles(this.prisma, cmd.fechaRecibo, 2) : null, marcaActiva: reclamo,
      },
    });
    this.registro.info('trámite de privacidad registrado por correo', { tramiteId: tramite.id });
    return ok({ tramiteId: tramite.id, codigo: codigoDe(tramite.numero), fechaLimite: tramite.fechaLimite });
  }

  /** El Responsable competente: el administrador del negocio o el dueño de la plataforma (RF-016 a RF-018). */
  private async esResponsable(actorTelegramId: string, t: { responsable: string; negocioId: string | null }): Promise<boolean> {
    if (t.responsable === 'NEGOCIO') return !!t.negocioId && (await rolEn(this.prisma, actorTelegramId, t.negocioId)) === 'ADMIN';
    return esDueno(this.prisma, actorTelegramId);
  }

  private sinPermiso() {
    return fallo(ErrorPrivacidad.SIN_PERMISO, 'La tramitación es responsabilidad exclusiva del Responsable del tratamiento.');
  }

  private async tramiteDelResponsable(actorTelegramId: string, tramiteId: string) {
    const t = await this.prisma.tramitePrivacidad.findUnique({ where: { id: tramiteId } });
    if (!t) return { error: fallo(ErrorPrivacidad.NO_ENCONTRADO, 'El trámite no existe.') };
    if (!(await this.esResponsable(actorTelegramId, t))) return { error: this.sinPermiso() };
    return { t };
  }

  /** RF-016, RF-017, RF-018, AC-012, AC-013. */
  async listarTramites(actorTelegramId: string, ambito: Ambito): Promise<Resultado<ResumenTramite[]>> {
    const filtro = 'negocioId' in ambito ? { responsable: 'NEGOCIO' as const, negocioId: ambito.negocioId } : { responsable: 'PLATAFORMA' as const, negocioId: null };
    if (!(await this.esResponsable(actorTelegramId, filtro))) return this.sinPermiso();
    const lista = await this.prisma.tramitePrivacidad.findMany({ where: filtro, orderBy: { numero: 'asc' } });
    return ok(lista.map((t) => this.resumen(t)));
  }

  /** RF-016, AC-012: el trámite con los datos del titular (sin pedidos ni clientes para el dueño). */
  async verTramite(actorTelegramId: string, tramiteId: string): Promise<Resultado<{ tramite: ResumenTramite; titular: DatosTitular | null }>> {
    const { t, error } = await this.tramiteDelResponsable(actorTelegramId, tramiteId);
    if (error) return error;
    const usuario = t!.titularTelegramId ? await this.prisma.usuario.findUnique({ where: { telegramId: t!.titularTelegramId } }) : null;
    if (!usuario) return ok({ tramite: this.resumen(t!), titular: null });
    let titular: DatosTitular;
    if (t!.responsable === 'NEGOCIO') {
      const cliente = await this.prisma.clienteNegocio.findUnique({ where: { negocioId_usuarioId: { negocioId: t!.negocioId!, usuarioId: usuario.id } } });
      titular = {
        nombreCuenta: usuario.nombreCuenta, telefono: cliente?.telefonoVerificado ?? null, vinculos: [],
        autorizaciones: await this.autorizacionesDe(usuario.id, { tipo: 'CLIENTE_NEGOCIO', negocioId: t!.negocioId }),
        marcas: await this.marcasDe(usuario.telegramId, { negocioId: t!.negocioId }),
      };
    } else {
      // DEC-E84: el dueño ve solo los datos de la cuenta del titular; nada de pedidos ni clientes de negocios.
      titular = {
        nombreCuenta: usuario.nombreCuenta, telefono: usuario.telefonoVerificado, vinculos: await this.vinculosDe(usuario.id),
        autorizaciones: await this.autorizacionesDe(usuario.id, { tipo: { not: 'CLIENTE_NEGOCIO' } }),
        marcas: await this.marcasDe(usuario.telegramId, { responsable: 'PLATAFORMA' }),
      };
    }
    return ok({ tramite: this.resumen(t!), titular });
  }

  /** RF-012, AC-010: dentro de los 5 días hábiles; avisa al titular con el plazo de 2 meses. */
  async requerirSubsanacion(actorTelegramId: string, tramiteId: string, motivo: string): Promise<Resultado> {
    const { t, error } = await this.tramiteDelResponsable(actorTelegramId, tramiteId);
    if (error) return error;
    if (vacio(motivo)) return fallo(ErrorPrivacidad.MOTIVO_REQUERIDO, 'Escribe qué le falta al reclamo.');
    if (t!.tipo !== 'RECLAMO' || t!.estado !== 'EN_TRAMITE') return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'Solo se pide subsanar un reclamo en trámite.');
    const limite = await sumarDiasHabiles(this.prisma, hoyEnColombia(t!.recibidoEn), 5);
    if (this.hoy() > limite) {
      return fallo(ErrorPrivacidad.FUERA_DE_PLAZO, `El plazo para pedir la subsanación venció el ${limite} (5 días hábiles desde el recibo).`);
    }
    const r = await this.prisma.tramitePrivacidad.updateMany({
      where: { id: tramiteId, estado: 'EN_TRAMITE' },
      data: { estado: 'REQUIERE_SUBSANACION', subsanacionPedidaEn: this.reloj.ahora(), motivoSubsanacion: motivo.trim() },
    });
    if (!r.count) return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'Solo se pide subsanar un reclamo en trámite.');
    await this.avisarTitular(t!, 'tramite_subsanacion', { motivo: motivo.trim(), desistimiento: sumarMeses(this.hoy(), 2) });
    return okVacio();
  }

  /** BR-006, TC-132: el titular completa el reclamo y vuelve a «en trámite». */
  async responderSubsanacion(titularTelegramId: string, tramiteId: string, texto: string): Promise<Resultado> {
    const t = await this.prisma.tramitePrivacidad.findUnique({ where: { id: tramiteId } });
    if (!t || t.titularTelegramId !== titularTelegramId) return fallo(ErrorPrivacidad.SIN_PERMISO, 'Ese trámite no es tuyo.');
    if (vacio(texto)) return fallo(ErrorPrivacidad.DATO_OBLIGATORIO, 'Escribe la información que te pidieron.');
    const r = await this.prisma.tramitePrivacidad.updateMany({
      where: { id: tramiteId, estado: 'REQUIERE_SUBSANACION' }, data: { estado: 'EN_TRAMITE', textoSubsanacion: texto.trim() },
    });
    if (!r.count) return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'Ese trámite no espera información tuya.');
    for (const destino of await this.responsablesDe(t)) await this.notificador.enviar(destino, 'tramite_subsanado', { codigo: codigoDe(t.numero) });
    return okVacio();
  }

  /** RF-013, AC-015: una sola prórroga, con motivo. */
  async solicitarProrroga(actorTelegramId: string, tramiteId: string, motivo: string): Promise<Resultado<{ fechaLimite: string }>> {
    const { t, error } = await this.tramiteDelResponsable(actorTelegramId, tramiteId);
    if (error) return error;
    if (vacio(motivo)) return fallo(ErrorPrivacidad.MOTIVO_REQUERIDO, 'Escribe el motivo de la prórroga.');
    if (!ABIERTOS.includes(t!.estado)) return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'El trámite ya está cerrado.');
    if (t!.prorrogado) return fallo(ErrorPrivacidad.PRORROGA_USADA, 'La prórroga legal ya se usó en este trámite.');
    const fechaLimite = await sumarDiasHabiles(this.prisma, t!.fechaLimite, t!.tipo === 'CONSULTA' ? 5 : 8);
    const r = await this.prisma.tramitePrivacidad.updateMany({
      where: { id: tramiteId, prorrogado: false }, data: { prorrogado: true, motivoProrroga: motivo.trim(), fechaLimite },
    });
    if (!r.count) return fallo(ErrorPrivacidad.PRORROGA_USADA, 'La prórroga legal ya se usó en este trámite.');
    await this.avisarTitular(t!, 'tramite_prorroga', { motivo: motivo.trim(), fechaLimite });
    return ok({ fechaLimite });
  }

  /** RF-007: respuesta a una consulta. */
  async responderConsulta(actorTelegramId: string, tramiteId: string, respuesta: string): Promise<Resultado> {
    const { t, error } = await this.tramiteDelResponsable(actorTelegramId, tramiteId);
    if (error) return error;
    if (vacio(respuesta)) return fallo(ErrorPrivacidad.DATO_OBLIGATORIO, 'Escribe la respuesta.');
    if (t!.tipo !== 'CONSULTA') return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'Ese trámite es un reclamo.');
    const r = await this.prisma.tramitePrivacidad.updateMany({
      where: { id: tramiteId, estado: 'REGISTRADO' },
      data: { estado: 'RESPONDIDO', respuesta: respuesta.trim(), resueltoPorTelegramId: actorTelegramId, resueltoEn: this.reloj.ahora() },
    });
    if (!r.count) return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'La consulta ya fue respondida.');
    await this.avisarTitular(t!, 'tramite_respondido', { respuesta: respuesta.trim() });
    return okVacio();
  }

  /** DEC-E114: un único administrador activo de un negocio no puede quedar fuera por supresión. */
  private async esUnicoAdministrador(telegramId: string): Promise<boolean> {
    const vinculos = await this.prisma.vinculacionPersonal.findMany({ where: { rol: 'ADMIN', estado: 'ACTIVA', usuario: { telegramId } } });
    for (const v of vinculos) {
      if ((await this.prisma.vinculacionPersonal.count({ where: { negocioId: v.negocioId, rol: 'ADMIN', estado: 'ACTIVA' } })) === 1) return true;
    }
    return false;
  }

  private claveDe(t: FilaTramite): string {
    return t.negocioId ? `cliente:${t.negocioId}:${t.titularTelegramId}` : `titular:${t.titularTelegramId}`;
  }

  /** RF-010, RF-014, AC-008, AC-011: aplica el reclamo, o lo deja diferido si hay un pedido o servicio en curso. */
  async aprobar(
    actorTelegramId: string,
    tramiteId: string,
    confirmacion: { confirmado: boolean },
  ): Promise<Resultado<{ estado: 'RESUELTO' | 'APROBADO_DIFERIDO' }>> {
    const { t, error } = await this.tramiteDelResponsable(actorTelegramId, tramiteId);
    if (error) return error;
    if (t!.tipo !== 'RECLAMO' || t!.estado !== 'EN_TRAMITE') return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'Solo se aprueba un reclamo en trámite.');
    const retiro = OBJETOS_DE_RETIRO.includes(t!.objeto!);
    if (t!.responsable === 'PLATAFORMA' && t!.titularTelegramId && (t!.objeto === 'SUPRESION' || t!.objeto === 'REVOCACION') && (await this.esUnicoAdministrador(t!.titularTelegramId))) {
      return fallo(ErrorPrivacidad.UNICO_ADMINISTRADOR, 'Es el único administrador de un negocio: no se puede aprobar. Niégalo con motivo mientras no haya otro administrador.');
    }
    if (!confirmacion.confirmado) {
      return fallo(ErrorPrivacidad.CONFIRMACION_REQUERIDA, `¿Confirmas aprobar el reclamo ${codigoDe(t!.numero)} (${NOMBRE_OBJETO[t!.objeto!]})?`);
    }
    const ahora = this.reloj.ahora();
    const estado = await this.prisma.$transaction(async (tx) => {
      if (t!.titularTelegramId) await bloquear(tx, this.claveDe(t!));
      const diferir = retiro && !!t!.titularTelegramId && (await this.tieneServicioActivo(tx, t!.titularTelegramId, t!.negocioId));
      const r = await tx.tramitePrivacidad.updateMany({
        where: { id: tramiteId, estado: 'EN_TRAMITE' },
        data: diferir
          ? { estado: 'APROBADO_DIFERIDO', resueltoPorTelegramId: actorTelegramId }
          : { estado: 'RESUELTO', marcaActiva: false, resueltoPorTelegramId: actorTelegramId, resueltoEn: ahora },
      });
      if (!r.count) return null;
      if (!diferir) await this.aplicar(tx, t!);
      return diferir ? ('APROBADO_DIFERIDO' as const) : ('RESUELTO' as const);
    });
    if (!estado) return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'Solo se aprueba un reclamo en trámite.');
    await this.avisarTitular(t!, estado === 'RESUELTO' ? 'tramite_resuelto' : 'tramite_aprobado_diferido', { objeto: NOMBRE_OBJETO[t!.objeto!] });
    this.registro.info('reclamo de privacidad aprobado', { tramiteId, estado });
    return ok({ estado });
  }

  /** Ejecuta la corrección, supresión o revocación aprobada (DEC-E113, DEC-E114, DEC-E115). */
  private async aplicar(tx: Tx, t: FilaTramite): Promise<void> {
    if (!t.titularTelegramId) return; // trámite por correo: el negocio aplica la decisión por fuera del sistema
    const usuario = await tx.usuario.findUnique({ where: { telegramId: t.titularTelegramId } });
    if (!usuario) return;
    switch (t.objeto) {
      case 'CORRECCION_NOMBRE':
        await tx.usuario.update({ where: { id: usuario.id }, data: { nombreCuenta: t.valorNuevo! } });
        return;
      case 'CORRECCION_TELEFONO':
        await tx.usuario.update({ where: { id: usuario.id }, data: { telefonoVerificado: t.valorNuevo } });
        if (t.negocioId) await tx.clienteNegocio.updateMany({ where: { negocioId: t.negocioId, usuarioId: usuario.id }, data: { telefonoVerificado: t.valorNuevo! } });
        return;
      case 'REVOCACION_UBICACION':
        await tx.autorizacionDatos.updateMany({ where: { usuarioId: usuario.id, tipo: 'UBICACION_DOMICILIARIO', revocadaEn: null }, data: { revocadaEn: this.reloj.ahora() } });
        return;
      default:
        if (t.negocioId) await this.suprimirCliente(tx, t.negocioId, usuario.id, usuario.telegramId);
        else await this.suprimirPersonal(tx, usuario.id, usuario.telegramId);
    }
  }

  /** DEC-E113: borra la cuenta de cliente y su autorización en el negocio y anonimiza sus pedidos de ese negocio. */
  private async suprimirCliente(tx: Tx, negocioId: string, usuarioId: string, telegramId: string): Promise<void> {
    await tx.clienteNegocio.deleteMany({ where: { negocioId, usuarioId } });
    await tx.autorizacionDatos.deleteMany({ where: { negocioId, usuarioId, tipo: 'CLIENTE_NEGOCIO' } });
    const pedidos = await tx.pedido.findMany({ where: { negocioId, clienteTelegramId: telegramId }, select: { id: true } });
    const ids = pedidos.map((p) => p.id);
    await tx.pedido.updateMany({
      where: { id: { in: ids } },
      data: { clienteTelegramId: null, direccionEntrega: null, referencias: null, puntoEntregaLat: null, puntoEntregaLng: null },
    });
    await tx.trazabilidadEstadoPedido.updateMany({ where: { pedidoId: { in: ids }, actorTelegramId: telegramId }, data: { actorTelegramId: ANONIMO } });
    await this.anonimizarSiNoQuedaRelacion(tx, usuarioId, telegramId);
  }

  /** DEC-E114: termina la vinculación, borra sus datos y deja anónimas sus acciones pasadas. */
  private async suprimirPersonal(tx: Tx, usuarioId: string, telegramId: string): Promise<void> {
    await tx.vinculacionPersonal.updateMany({ where: { usuarioId, estado: { not: 'ELIMINADA' } }, data: { estado: 'ELIMINADA', disponible: false, terminadaEn: this.reloj.ahora() } });
    await tx.autorizacionDatos.deleteMany({ where: { usuarioId, tipo: { not: 'CLIENTE_NEGOCIO' } } });
    await tx.trazabilidadEstadoPedido.updateMany({ where: { actorTelegramId: telegramId }, data: { actorTelegramId: ANONIMO } });
    await tx.asignacion.updateMany({ where: { domiciliarioTelegramId: telegramId }, data: { domiciliarioTelegramId: ANONIMO } });
    await tx.asignacion.updateMany({ where: { asignadoPorTelegramId: telegramId }, data: { asignadoPorTelegramId: ANONIMO } });
    await tx.pedido.updateMany({ where: { domiciliarioTelegramId: telegramId }, data: { domiciliarioTelegramId: null } });
    await tx.ubicacionDomiciliario.deleteMany({ where: { domiciliarioTelegramId: telegramId } });
    await this.anonimizarSiNoQuedaRelacion(tx, usuarioId, telegramId);
  }

  /** Si la persona ya no es cliente de ningún negocio ni personal activo, su cuenta queda sin datos personales. */
  private async anonimizarSiNoQuedaRelacion(tx: Tx, usuarioId: string, telegramId: string): Promise<void> {
    const usuario = await tx.usuario.findUniqueOrThrow({ where: { id: usuarioId } });
    if (usuario.esDuenoPlataforma) return;
    const clientes = await tx.clienteNegocio.count({ where: { usuarioId } });
    const vinculos = await tx.vinculacionPersonal.count({ where: { usuarioId, estado: { not: 'ELIMINADA' } } });
    if (clientes || vinculos) return;
    await tx.autorizacionDatos.deleteMany({ where: { usuarioId } });
    await tx.usuario.update({ where: { id: usuarioId }, data: { telegramId: `${prefijoSuprimido}${usuarioId}`, nombreCuenta: 'Titular suprimido', telefonoVerificado: null } });
    await tx.sesionBot.deleteMany({ where: { telegramId } });
  }

  /** RF-019, AC-016. */
  async negar(actorTelegramId: string, tramiteId: string, motivo: string, confirmacion: { confirmado: boolean }): Promise<Resultado> {
    const { t, error } = await this.tramiteDelResponsable(actorTelegramId, tramiteId);
    if (error) return error;
    if (vacio(motivo)) return fallo(ErrorPrivacidad.MOTIVO_REQUERIDO, 'Para negar un reclamo escribe el motivo.');
    if (t!.tipo !== 'RECLAMO' || !['EN_TRAMITE', 'REQUIERE_SUBSANACION'].includes(t!.estado)) {
      return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'Solo se niega un reclamo en trámite.');
    }
    if (!confirmacion.confirmado) return fallo(ErrorPrivacidad.CONFIRMACION_REQUERIDA, `¿Confirmas negar el reclamo ${codigoDe(t!.numero)}?`);
    const r = await this.prisma.tramitePrivacidad.updateMany({
      where: { id: tramiteId, estado: { in: ['EN_TRAMITE', 'REQUIERE_SUBSANACION'] } },
      data: { estado: 'NEGADO', marcaActiva: false, respuesta: motivo.trim(), resueltoPorTelegramId: actorTelegramId, resueltoEn: this.reloj.ahora() },
    });
    if (!r.count) return fallo(ErrorPrivacidad.ESTADO_NO_PERMITE, 'Solo se niega un reclamo en trámite.');
    await this.avisarTitular(t!, 'tramite_negado', { motivo: motivo.trim(), sic: SIC });
    return okVacio();
  }

  /** RF-010, BR-005: la llama el cron de cada minuto; aplica las supresiones diferidas cuyo pedido terminó. */
  async aplicarDiferidas(): Promise<number> {
    const diferidos = await this.prisma.tramitePrivacidad.findMany({ where: { estado: 'APROBADO_DIFERIDO' } });
    let aplicados = 0;
    for (const t of diferidos) {
      const ahora = this.reloj.ahora();
      const listo = await this.prisma.$transaction(async (tx) => {
        if (t.titularTelegramId) await bloquear(tx, this.claveDe(t));
        if (t.titularTelegramId && (await this.tieneServicioActivo(tx, t.titularTelegramId, t.negocioId))) return false;
        const r = await tx.tramitePrivacidad.updateMany({ where: { id: t.id, estado: 'APROBADO_DIFERIDO' }, data: { estado: 'RESUELTO', marcaActiva: false, resueltoEn: ahora } });
        if (!r.count) return false;
        await this.aplicar(tx, t);
        return true;
      });
      if (!listo) continue;
      aplicados++;
      await this.avisarTitular(t, 'tramite_resuelto', { objeto: NOMBRE_OBJETO[t.objeto!] });
    }
    if (aplicados) this.registro.info('supresiones diferidas aplicadas', { aplicados });
    return aplicados;
  }

  /** BR-006, RF-015, AC-014, AC-018: la llama el cron diario (desistimientos y conservación de 1 año). */
  async tareaDiaria(): Promise<{ desistidos: number; suprimidos: number }> {
    const hoy = this.hoy();
    let desistidos = 0;
    for (const t of await this.prisma.tramitePrivacidad.findMany({ where: { estado: 'REQUIERE_SUBSANACION' } })) {
      if (!t.subsanacionPedidaEn || sumarMeses(hoyEnColombia(t.subsanacionPedidaEn), 2) > hoy) continue;
      const r = await this.prisma.tramitePrivacidad.updateMany({ where: { id: t.id, estado: 'REQUIERE_SUBSANACION' }, data: { estado: 'DESISTIDO', marcaActiva: false, resueltoEn: this.reloj.ahora() } });
      if (!r.count) continue;
      desistidos++;
      await this.avisarTitular(t, 'tramite_desistido', {});
    }

    let suprimidos = 0;
    // Clientes: 1 año desde su último pedido en el negocio (o desde su registro si no pidió), DEC-E87 y DEC-E105.
    for (const c of await this.prisma.clienteNegocio.findMany()) {
      const usuario = await this.prisma.usuario.findUnique({ where: { id: c.usuarioId } });
      if (!usuario) continue;
      const ultimo = await this.prisma.pedido.findFirst({ where: { negocioId: c.negocioId, clienteTelegramId: usuario.telegramId }, orderBy: { creadoEn: 'desc' } });
      const fin = hoyEnColombia(ultimo?.creadoEn ?? c.creadoEn);
      if (sumarAnios(fin, 1) > hoy) continue;
      const hecho = await this.prisma.$transaction(async (tx) => {
        await bloquear(tx, `cliente:${c.negocioId}:${usuario.telegramId}`);
        if (await this.tieneServicioActivo(tx, usuario.telegramId, c.negocioId)) return false;
        await this.suprimirCliente(tx, c.negocioId, usuario.id, usuario.telegramId);
        return true;
      });
      if (hecho) suprimidos++;
    }
    // Pedidos del negocio con un cliente sin cuenta (SPEC-009 RF-009, BR-004, DEC-E118): 1 año desde el último pedido de ese
    // teléfono en el negocio; se borran la dirección, las referencias, el teléfono y el punto, y se conservan total y productos.
    const conTelefono = await this.prisma.pedido.findMany({
      where: { origen: 'NEGOCIO', clienteTelegramId: null, telefonoContacto: { not: null } },
      select: { negocioId: true, telefonoContacto: true, creadoEn: true, estado: true },
    });
    const grupos = new Map<string, { negocioId: string; telefono: string; ultimo: Date; activo: boolean }>();
    for (const p of conTelefono) {
      const clave = `${p.negocioId}|${p.telefonoContacto}`;
      const g = grupos.get(clave) ?? { negocioId: p.negocioId, telefono: p.telefonoContacto!, ultimo: p.creadoEn, activo: false };
      if (p.creadoEn > g.ultimo) g.ultimo = p.creadoEn;
      if (!ESTADOS_FINALES.includes(p.estado)) g.activo = true;
      grupos.set(clave, g);
    }
    for (const g of grupos.values()) {
      if (g.activo || sumarAnios(hoyEnColombia(g.ultimo), 1) > hoy) continue;
      const r = await this.prisma.pedido.updateMany({
        where: { negocioId: g.negocioId, origen: 'NEGOCIO', clienteTelegramId: null, telefonoContacto: g.telefono },
        data: { telefonoContacto: null, direccionEntrega: null, referencias: null, puntoEntregaLat: null, puntoEntregaLng: null },
      });
      if (r.count) suprimidos++;
    }
    // Personal: 1 año desde la eliminación de su vinculación, si no le queda otra activa.
    const terminadas = await this.prisma.vinculacionPersonal.findMany({ where: { estado: 'ELIMINADA', terminadaEn: { not: null } }, include: { usuario: true } });
    const revisados = new Set<string>();
    for (const v of terminadas) {
      if (revisados.has(v.usuarioId) || v.usuario.telegramId.startsWith(prefijoSuprimido)) continue;
      revisados.add(v.usuarioId);
      const ultimaFin = terminadas.filter((x) => x.usuarioId === v.usuarioId).map((x) => x.terminadaEn!.getTime()).reduce((a, b) => Math.max(a, b), 0);
      if (sumarAnios(hoyEnColombia(new Date(ultimaFin)), 1) > hoy) continue;
      if (await this.prisma.vinculacionPersonal.count({ where: { usuarioId: v.usuarioId, estado: { not: 'ELIMINADA' } } })) continue;
      await this.prisma.$transaction(async (tx) => {
        await bloquear(tx, `titular:${v.usuario.telegramId}`);
        await this.suprimirPersonal(tx, v.usuarioId, v.usuario.telegramId);
      });
      suprimidos++;
    }
    if (desistidos || suprimidos) this.registro.info('tarea diaria de privacidad', { desistidos, suprimidos });
    return { desistidos, suprimidos };
  }

  /** Consulta para el bot (B2): los trámites del propio titular con su estado. */
  async misTramites(titularTelegramId: string): Promise<ResumenTramite[]> {
    const lista = await this.prisma.tramitePrivacidad.findMany({ where: { titularTelegramId }, orderBy: { numero: 'asc' } });
    return lista.map((t) => this.resumen(t));
  }
}
