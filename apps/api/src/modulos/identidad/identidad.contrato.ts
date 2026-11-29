/**
 * Módulo identidad (SPEC-001 v1.3, incremento 1: REQ-001 y REQ-002).
 * El contrato se escribió en S3; la implementación (desarrollo) la hizo el asistente sin cambiar firmas ni códigos.
 */
import { Prisma, PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';
import { esDueno, personalDe, rolEn } from '../../comunes/acceso';
import { HORA_MS, enlaceBot, fallo, generarCodigo, normalizar, ok, okVacio, vacio } from '../../comunes/util';
import { bloquear, numeroPedido } from '../../comunes/pedido-estado';
import { liberarPedidosDe } from '../despacho/despacho.contrato';
import {
  TEXTO_GENERAL_PLATAFORMA, TEXTO_TERMINOS_Y_TRANSMISION, TEXTO_UBICACION_DOMICILIARIO, VERSION_TEXTOS,
} from '../../comunes/textos-legales';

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
  DATO_OBLIGATORIO: 'DATO_OBLIGATORIO',
  MOTIVO_MUY_LARGO: 'MOTIVO_MUY_LARGO',
  PEDIDO_EN_CURSO: 'PEDIDO_EN_CURSO',
  ESTADO_NO_PERMITE: 'ESTADO_NO_PERMITE',
  ROL_NO_PERMITIDO: 'ROL_NO_PERMITIDO',
} as const;

/** SPEC-001 REQ-016: una vinculación de personal del negocio vista por su administrador. */
export interface PersonalDelNegocio {
  vinculacionId: string;
  nombreCuenta: string;
  rol: 'EMPLEADO' | 'DOMICILIARIO';
  estado: 'ACTIVA' | 'SUSPENDIDA';
}

/** Largo máximo del motivo de suspensión o eliminación aprobado por Camila (TC-187). */
export const LARGO_MAXIMO_MOTIVO = 300;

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

const PLAZO_SOLICITUD_MS = 168 * HORA_MS; // 7 días (DEC-E35)

export class IdentidadServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly reloj: Reloj,
    protected readonly registro: Registro,
  ) {}

  /** RF-025, AC-025: texto completo de la autorización antes de aceptarla. */
  async textoAutorizacion(tipo: TipoTextoLegal): Promise<{ version: string; texto: string }> {
    const textos: Record<TipoTextoLegal, string> = {
      GENERAL_PLATAFORMA: TEXTO_GENERAL_PLATAFORMA,
      TERMINOS_Y_TRANSMISION: TEXTO_TERMINOS_Y_TRANSMISION,
      UBICACION_DOMICILIARIO: TEXTO_UBICACION_DOMICILIARIO,
    };
    return { version: VERSION_TEXTOS, texto: textos[tipo] };
  }

  /** Validaciones comunes de autorización y contacto (RF-002, BR-002, BR-014). */
  private validarIngreso(telegramId: string, autorizacion: AceptacionLegal, contacto: ContactoCompartido) {
    if (!autorizacion.mayorDeEdad) {
      return fallo(ErrorIdentidad.MAYORIA_EDAD_REQUERIDA, 'Debes declarar que eres mayor de 18 años para continuar.');
    }
    if (!autorizacion.aceptaTratamiento) {
      return fallo(ErrorIdentidad.AUTORIZACION_REQUERIDA, 'Debes aceptar la autorización de tratamiento de datos para continuar.');
    }
    if (!contacto.viaBotonNativo) {
      return fallo(ErrorIdentidad.CONTACTO_NO_NATIVO, 'Comparte tu contacto con el botón de Telegram; no se acepta el número escrito.');
    }
    if (contacto.telegramIdDelContacto !== telegramId) {
      return fallo(ErrorIdentidad.CONTACTO_DE_OTRA_CUENTA, 'El contacto compartido debe ser el de tu propia cuenta.');
    }
    return null;
  }

  /** RF-001 a RF-004, AC-001 a AC-003, AC-016. */
  async solicitarRegistroNegocio(cmd: SolicitudRegistroNegocioCmd): Promise<Resultado<{ solicitudId: string }>> {
    const error = this.validarIngreso(cmd.telegramId, cmd.autorizacion, cmd.contacto);
    if (error) return error;
    if (!cmd.aceptaTerminosYTransmision) {
      return fallo(ErrorIdentidad.AUTORIZACION_REQUERIDA, 'Debes aceptar los términos y el acuerdo de transmisión de datos.');
    }
    const n = cmd.negocio;
    if ([n.nombreComercial, n.ciudad, n.direccionFisica, n.telefonoContacto, n.correoHabeasData].some(vacio)) {
      return fallo(ErrorIdentidad.DATO_OBLIGATORIO, 'Nombre, ciudad, dirección, teléfono y correo de atención son obligatorios.');
    }
    const nombreNormalizado = normalizar(n.nombreComercial);
    const ciudad = n.ciudad.trim();
    const ahora = this.reloj.ahora();

    return this.prisma.$transaction(async (tx) => {
      const duplicadoActivo = await tx.negocio.findFirst({ where: { nombreNormalizado, ciudad: { equals: ciudad, mode: 'insensitive' } } });
      const duplicadoPendiente = await tx.solicitudRegistroNegocio.findFirst({
        where: { nombreNormalizado, ciudad: { equals: ciudad, mode: 'insensitive' }, estado: 'PENDIENTE' },
      });
      if (duplicadoActivo || duplicadoPendiente) {
        return fallo(ErrorIdentidad.NOMBRE_DUPLICADO, 'Ya existe un negocio con ese nombre comercial en esa ciudad.');
      }
      const existente = await tx.usuario.findUnique({ where: { telegramId: cmd.telegramId } });
      if (existente && (await tx.solicitudRegistroNegocio.count({ where: { usuarioSolicitanteId: existente.id, estado: 'PENDIENTE' } })) > 0) {
        return fallo(ErrorIdentidad.TRAMITE_VIGENTE, 'Ya tienes una solicitud de negocio en trámite; espera su respuesta o cancélala.');
      }
      const usuario = await tx.usuario.upsert({
        where: { telegramId: cmd.telegramId },
        update: { nombreCuenta: cmd.nombreCuenta, telefonoVerificado: cmd.contacto.telefono },
        create: { telegramId: cmd.telegramId, nombreCuenta: cmd.nombreCuenta, telefonoVerificado: cmd.contacto.telefono },
      });
      for (const tipo of ['GENERAL_PLATAFORMA', 'TERMINOS_Y_TRANSMISION'] as const) {
        await tx.autorizacionDatos.create({
          data: {
            usuarioId: usuario.id, tipo, version: cmd.autorizacion.versionTexto,
            lecturaPreviaConfirmada: cmd.autorizacion.leyoTextoCompleto, mayorEdadConfirmada: true, fechaAceptacion: ahora,
            textoAceptado: tipo === 'GENERAL_PLATAFORMA' ? TEXTO_GENERAL_PLATAFORMA : TEXTO_TERMINOS_Y_TRANSMISION, // SPEC-008 RF-005
          },
        });
      }
      const solicitud = await tx.solicitudRegistroNegocio.create({
        data: {
          usuarioSolicitanteId: usuario.id, nombreComercial: n.nombreComercial.trim(), nombreNormalizado, ciudad,
          direccionFisica: n.direccionFisica.trim(), telefonoContacto: n.telefonoContacto.trim(), correoHabeasData: n.correoHabeasData.trim(),
          terminosVersionAceptada: cmd.autorizacion.versionTexto, creadaEn: ahora,
        },
      });
      await this.notificador.enviar(cmd.telegramId, 'solicitud_negocio_recibida', { nombreComercial: solicitud.nombreComercial });
      this.registro.info('solicitud de negocio registrada', { solicitudId: solicitud.id });
      return ok({ solicitudId: solicitud.id });
    });
  }

  /** RF-006, AC-004. */
  async listarSolicitudesNegocioPendientes(actorTelegramId: string): Promise<Resultado<ResumenSolicitudNegocio[]>> {
    if (!(await esDueno(this.prisma, actorTelegramId))) {
      return fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el dueño de la plataforma revisa las solicitudes de negocio.');
    }
    const pendientes = await this.prisma.solicitudRegistroNegocio.findMany({
      where: { estado: 'PENDIENTE' }, include: { usuarioSolicitante: true }, orderBy: { creadaEn: 'asc' },
    });
    return ok(pendientes.map((s) => ({
      solicitudId: s.id, nombreComercial: s.nombreComercial, ciudad: s.ciudad, nombreCuentaSolicitante: s.usuarioSolicitante.nombreCuenta,
    })));
  }

  private async auditar(tx: Prisma.TransactionClient, datos: { negocioId?: string; entidad: string; entidadId: string; accion: string; actorTelegramId: string; motivo?: string }) {
    const actor = await tx.usuario.findUnique({ where: { telegramId: datos.actorTelegramId } });
    await tx.eventoAuditoria.create({
      data: {
        negocioId: datos.negocioId, entidad: datos.entidad, entidadId: datos.entidadId, accion: datos.accion,
        actorId: actor?.id, motivo: datos.motivo, fechaHora: this.reloj.ahora(),
      },
    });
  }

  /** RF-007, RF-017, AC-005. Al aprobar se activa el negocio y se generan sus dos accesos (SPEC-002 RF-003). */
  async aprobarSolicitudNegocio(
    actorTelegramId: string,
    solicitudId: string,
    confirmacion: Confirmacion,
  ): Promise<Resultado<{ negocioId: string; accesoPersonal: AccesoPublico; accesoClientes: AccesoPublico }>> {
    if (!(await esDueno(this.prisma, actorTelegramId))) {
      return fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el dueño de la plataforma aprueba negocios.');
    }
    if (!confirmacion.confirmado) return fallo(ErrorIdentidad.CONFIRMACION_REQUERIDA, '¿Confirmas la aprobación del negocio?');
    const resultado = await this.prisma.$transaction(async (tx) => {
      const marcada = await tx.solicitudRegistroNegocio.updateMany({
        where: { id: solicitudId, estado: 'PENDIENTE' }, data: { estado: 'APROBADA', resueltaEn: this.reloj.ahora() },
      });
      if (marcada.count === 0) return null;
      const s = await tx.solicitudRegistroNegocio.findUniqueOrThrow({ where: { id: solicitudId }, include: { usuarioSolicitante: true } });
      const personal = { codigo: generarCodigo('PER'), enlace: '' };
      personal.enlace = enlaceBot(personal.codigo);
      const clientes = { codigo: generarCodigo('CLI'), enlace: '' };
      clientes.enlace = enlaceBot(clientes.codigo);
      const negocio = await tx.negocio.create({
        data: {
          nombreComercial: s.nombreComercial, nombreNormalizado: s.nombreNormalizado, ciudad: s.ciudad, direccionFisica: s.direccionFisica,
          telefonoContacto: s.telefonoContacto, correoHabeasData: s.correoHabeasData,
          accesos: { create: [{ tipo: 'PERSONAL', ...personal }, { tipo: 'CLIENTE', ...clientes }] },
        },
      });
      await tx.configuracionNegocio.create({ data: { negocioId: negocio.id } });
      await tx.vinculacionPersonal.create({ data: { negocioId: negocio.id, usuarioId: s.usuarioSolicitanteId, rol: 'ADMIN' } });
      await tx.solicitudRegistroNegocio.update({ where: { id: solicitudId }, data: { negocioId: negocio.id } });
      await this.auditar(tx, { negocioId: negocio.id, entidad: 'SolicitudRegistroNegocio', entidadId: solicitudId, accion: 'APROBAR', actorTelegramId });
      return { negocio, s, personal, clientes };
    });
    if (!resultado) return fallo(ErrorIdentidad.SOLICITUD_RESUELTA, 'La solicitud ya fue resuelta.');
    await this.notificador.enviar(resultado.s.usuarioSolicitante.telegramId, 'bienvenida_negocio', {
      nombreComercial: resultado.negocio.nombreComercial,
      codigoPersonal: resultado.personal.codigo, enlacePersonal: resultado.personal.enlace,
      codigoClientes: resultado.clientes.codigo, enlaceClientes: resultado.clientes.enlace,
    });
    this.registro.info('negocio aprobado', { negocioId: resultado.negocio.id });
    return ok({ negocioId: resultado.negocio.id, accesoPersonal: resultado.personal, accesoClientes: resultado.clientes });
  }

  /** RF-008, RF-017, AC-006. */
  async rechazarSolicitudNegocio(
    actorTelegramId: string,
    solicitudId: string,
    motivo: string,
    confirmacion: Confirmacion,
  ): Promise<Resultado> {
    if (!(await esDueno(this.prisma, actorTelegramId))) {
      return fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el dueño de la plataforma rechaza negocios.');
    }
    if (vacio(motivo)) return fallo(ErrorIdentidad.MOTIVO_REQUERIDO, 'Escribe el motivo del rechazo.');
    if (!confirmacion.confirmado) return fallo(ErrorIdentidad.CONFIRMACION_REQUERIDA, '¿Confirmas el rechazo?');
    const motivoLimpio = motivo.trim();
    const s = await this.prisma.$transaction(async (tx) => {
      const marcada = await tx.solicitudRegistroNegocio.updateMany({
        where: { id: solicitudId, estado: 'PENDIENTE' },
        data: { estado: 'RECHAZADA', motivoRechazo: motivoLimpio, resueltaEn: this.reloj.ahora() },
      });
      if (marcada.count === 0) return null;
      await this.auditar(tx, { entidad: 'SolicitudRegistroNegocio', entidadId: solicitudId, accion: 'RECHAZAR', actorTelegramId, motivo: motivoLimpio });
      return tx.solicitudRegistroNegocio.findUniqueOrThrow({ where: { id: solicitudId }, include: { usuarioSolicitante: true } });
    });
    if (!s) return fallo(ErrorIdentidad.SOLICITUD_RESUELTA, 'La solicitud ya fue resuelta.');
    await this.notificador.enviar(s.usuarioSolicitante.telegramId, 'solicitud_negocio_rechazada', { motivo: motivoLimpio });
    return okVacio();
  }

  /** RF-009 a RF-013, RF-020, AC-007 a AC-011, AC-015, AC-019. */
  async solicitarVinculacion(cmd: SolicitudVinculacionCmd): Promise<Resultado<{ solicitudId: string }>> {
    const error = this.validarIngreso(cmd.telegramId, cmd.autorizacion, cmd.contacto);
    if (error) return error;
    const acceso = await this.prisma.accesoNegocio.findUnique({ where: { codigo: cmd.codigoAcceso }, include: { negocio: true } });
    if (!acceso || !acceso.negocio.activo) return fallo(ErrorIdentidad.ACCESO_INVALIDO, 'El código de acceso no es válido.');
    if (acceso.tipo === 'CLIENTE') {
      return fallo(ErrorIdentidad.ACCESO_DE_CLIENTES, 'Ese acceso es exclusivo para pedidos de clientes; pide al administrador el acceso de personal.');
    }
    if (cmd.rol === 'DOMICILIARIO' && !cmd.consentimientoUbicacion?.acepta) {
      return fallo(ErrorIdentidad.CONSENTIMIENTO_UBICACION_REQUERIDO, 'Para ser domiciliario debes aceptar el uso de tu ubicación en tiempo real.');
    }
    const negocioId = acceso.negocioId;
    const ahora = this.reloj.ahora();

    const resultado = await this.prisma.$transaction(async (tx) => {
      // Serializa las solicitudes de la misma persona para garantizar la exclusividad (AC-015, RNF-003).
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${'vinculacion:' + cmd.telegramId}))::text AS bloqueo`;
      const usuario = await tx.usuario.upsert({
        where: { telegramId: cmd.telegramId },
        update: { nombreCuenta: cmd.nombreCuenta, telefonoVerificado: cmd.contacto.telefono },
        create: { telegramId: cmd.telegramId, nombreCuenta: cmd.nombreCuenta, telefonoVerificado: cmd.contacto.telefono },
      });
      const vigenteMismoNegocio =
        (await tx.solicitudVinculacion.count({ where: { usuarioId: usuario.id, negocioId, rolSolicitado: cmd.rol, estado: 'PENDIENTE' } })) +
        (await tx.vinculacionPersonal.count({ where: { usuarioId: usuario.id, negocioId, rol: cmd.rol, estado: { in: ['ACTIVA', 'SUSPENDIDA'] } } }));
      if (vigenteMismoNegocio > 0) {
        return fallo(ErrorIdentidad.TRAMITE_VIGENTE, 'Ya tienes un trámite o un vínculo vigente con ese rol en este negocio.');
      }
      if (cmd.rol === 'DOMICILIARIO') {
        const otroNegocio =
          (await tx.solicitudVinculacion.count({ where: { usuarioId: usuario.id, rolSolicitado: 'DOMICILIARIO', estado: 'PENDIENTE' } })) +
          (await tx.vinculacionPersonal.count({ where: { usuarioId: usuario.id, rol: 'DOMICILIARIO', estado: { in: ['ACTIVA', 'SUSPENDIDA'] } } }));
        if (otroNegocio > 0) {
          return fallo(ErrorIdentidad.EXCLUSIVIDAD_DOMICILIARIO, 'Un domiciliario solo puede estar vinculado a un negocio; ya tienes un trámite previo.');
        }
      }
      await tx.autorizacionDatos.create({
        data: {
          usuarioId: usuario.id, tipo: 'GENERAL_PLATAFORMA', version: cmd.autorizacion.versionTexto,
          lecturaPreviaConfirmada: cmd.autorizacion.leyoTextoCompleto, mayorEdadConfirmada: true, fechaAceptacion: ahora,
          textoAceptado: TEXTO_GENERAL_PLATAFORMA,
        },
      });
      if (cmd.rol === 'DOMICILIARIO' && cmd.consentimientoUbicacion) {
        await tx.autorizacionDatos.create({
          data: {
            usuarioId: usuario.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version: cmd.consentimientoUbicacion.versionTexto,
            lecturaPreviaConfirmada: cmd.autorizacion.leyoTextoCompleto, mayorEdadConfirmada: true, fechaAceptacion: ahora,
            textoAceptado: TEXTO_UBICACION_DOMICILIARIO,
          },
        });
      }
      const solicitud = await tx.solicitudVinculacion.create({
        data: { negocioId, usuarioId: usuario.id, rolSolicitado: cmd.rol, creadaEn: ahora },
      });
      return ok({ solicitudId: solicitud.id });
    });
    if (!resultado.ok) return resultado;
    await this.notificador.enviar(cmd.telegramId, 'solicitud_vinculacion_recibida', { negocio: acceso.negocio.nombreComercial });
    for (const admin of await personalDe(this.prisma, negocioId, ['ADMIN'])) {
      await this.notificador.enviar(admin, 'nueva_solicitud_vinculacion', {
        nombreCuenta: cmd.nombreCuenta, rol: cmd.rol === 'DOMICILIARIO' ? 'domiciliario' : 'empleado',
        solicitudId: resultado.valor.solicitudId,
      });
    }
    this.registro.info('solicitud de vinculación registrada', { solicitudId: resultado.valor.solicitudId });
    return resultado;
  }

  /** RF-014, AC-012. */
  async listarSolicitudesVinculacion(
    actorTelegramId: string,
    negocioId: string,
  ): Promise<Resultado<ResumenSolicitudVinculacion[]>> {
    if ((await rolEn(this.prisma, actorTelegramId, negocioId)) !== 'ADMIN') {
      return fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el administrador del negocio ve sus solicitudes.');
    }
    const pendientes = await this.prisma.solicitudVinculacion.findMany({
      where: { negocioId, estado: 'PENDIENTE' }, include: { usuario: true }, orderBy: { creadaEn: 'asc' },
    });
    return ok(pendientes.map((s) => ({
      solicitudId: s.id, nombreCuenta: s.usuario.nombreCuenta, rolSolicitado: s.rolSolicitado as 'EMPLEADO' | 'DOMICILIARIO', creadaEn: s.creadaEn,
    })));
  }

  /** RF-015, RF-017, AC-013. */
  async aprobarVinculacion(actorTelegramId: string, solicitudId: string, confirmacion: Confirmacion): Promise<Resultado> {
    const s = await this.prisma.solicitudVinculacion.findUnique({ where: { id: solicitudId }, include: { usuario: true } });
    if (!s) return fallo(ErrorIdentidad.NO_ENCONTRADO, 'La solicitud no existe.');
    if ((await rolEn(this.prisma, actorTelegramId, s.negocioId)) !== 'ADMIN') {
      return fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el administrador del negocio aprueba solicitudes.');
    }
    if (!confirmacion.confirmado) return fallo(ErrorIdentidad.CONFIRMACION_REQUERIDA, '¿Confirmas la aprobación?');
    const hecho = await this.prisma.$transaction(async (tx) => {
      const marcada = await tx.solicitudVinculacion.updateMany({
        where: { id: solicitudId, estado: 'PENDIENTE' }, data: { estado: 'APROBADA', resueltaEn: this.reloj.ahora() },
      });
      if (marcada.count === 0) return false;
      await tx.vinculacionPersonal.create({ data: { negocioId: s.negocioId, usuarioId: s.usuarioId, rol: s.rolSolicitado, creadaEn: this.reloj.ahora() } });
      await this.auditar(tx, { negocioId: s.negocioId, entidad: 'SolicitudVinculacion', entidadId: solicitudId, accion: 'APROBAR', actorTelegramId });
      return true;
    });
    if (!hecho) return fallo(ErrorIdentidad.SOLICITUD_RESUELTA, 'La solicitud ya fue resuelta.');
    await this.notificador.enviar(s.usuario.telegramId, 'vinculacion_aprobada', { rol: s.rolSolicitado === 'DOMICILIARIO' ? 'domiciliario' : 'empleado' });
    return okVacio();
  }

  /** RF-016, RF-017, AC-014. */
  async rechazarVinculacion(
    actorTelegramId: string,
    solicitudId: string,
    motivo: string,
    confirmacion: Confirmacion,
  ): Promise<Resultado> {
    const s = await this.prisma.solicitudVinculacion.findUnique({ where: { id: solicitudId }, include: { usuario: true } });
    if (!s) return fallo(ErrorIdentidad.NO_ENCONTRADO, 'La solicitud no existe.');
    if ((await rolEn(this.prisma, actorTelegramId, s.negocioId)) !== 'ADMIN') {
      return fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el administrador del negocio rechaza solicitudes.');
    }
    if (vacio(motivo)) return fallo(ErrorIdentidad.MOTIVO_REQUERIDO, 'Escribe el motivo del rechazo.');
    if (!confirmacion.confirmado) return fallo(ErrorIdentidad.CONFIRMACION_REQUERIDA, '¿Confirmas el rechazo?');
    const motivoLimpio = motivo.trim();
    const hecho = await this.prisma.$transaction(async (tx) => {
      const marcada = await tx.solicitudVinculacion.updateMany({
        where: { id: solicitudId, estado: 'PENDIENTE' },
        data: { estado: 'RECHAZADA', motivoRechazo: motivoLimpio, resueltaEn: this.reloj.ahora() },
      });
      if (marcada.count === 0) return false;
      await this.auditar(tx, { negocioId: s.negocioId, entidad: 'SolicitudVinculacion', entidadId: solicitudId, accion: 'RECHAZAR', actorTelegramId, motivo: motivoLimpio });
      return true;
    });
    if (!hecho) return fallo(ErrorIdentidad.SOLICITUD_RESUELTA, 'La solicitud ya fue resuelta.');
    await this.notificador.enviar(s.usuario.telegramId, 'vinculacion_rechazada', { motivo: motivoLimpio });
    return okVacio();
  }

  /** RF-019, AC-018. */
  async cancelarSolicitud(actorTelegramId: string, solicitudId: string, confirmacion: Confirmacion): Promise<Resultado> {
    if (!confirmacion.confirmado) return fallo(ErrorIdentidad.CONFIRMACION_REQUERIDA, '¿Confirmas que quieres cancelar el trámite?');
    const usuario = await this.prisma.usuario.findUnique({ where: { telegramId: actorTelegramId } });
    if (!usuario) return fallo(ErrorIdentidad.NO_ENCONTRADO, 'No tienes trámites.');
    const ahora = this.reloj.ahora();
    const negocio = await this.prisma.solicitudRegistroNegocio.updateMany({
      where: { id: solicitudId, usuarioSolicitanteId: usuario.id, estado: 'PENDIENTE' }, data: { estado: 'CANCELADA', resueltaEn: ahora },
    });
    if (negocio.count > 0) return okVacio();
    const vinculo = await this.prisma.solicitudVinculacion.updateMany({
      where: { id: solicitudId, usuarioId: usuario.id, estado: 'PENDIENTE' }, data: { estado: 'CANCELADA', resueltaEn: ahora },
    });
    if (vinculo.count > 0) return okVacio();
    return fallo(ErrorIdentidad.NO_ENCONTRADO, 'No hay un trámite pendiente tuyo con ese identificador.');
  }

  /** RF-018, AC-017, AC-028: la llama el cron de cada minuto (DEC-E98). Devuelve cuántas expiró. */
  async expirarSolicitudesVencidas(): Promise<number> {
    const ahora = this.reloj.ahora();
    const limite = new Date(ahora.getTime() - PLAZO_SOLICITUD_MS);
    const negocios = await this.prisma.solicitudRegistroNegocio.findMany({
      where: { estado: 'PENDIENTE', creadaEn: { lte: limite } }, include: { usuarioSolicitante: true },
    });
    const vinculos = await this.prisma.solicitudVinculacion.findMany({
      where: { estado: 'PENDIENTE', creadaEn: { lte: limite } }, include: { usuario: true },
    });
    let total = 0;
    for (const s of negocios) {
      const r = await this.prisma.solicitudRegistroNegocio.updateMany({ where: { id: s.id, estado: 'PENDIENTE' }, data: { estado: 'EXPIRADA', resueltaEn: ahora } });
      if (r.count) {
        total++;
        await this.notificador.enviar(s.usuarioSolicitante.telegramId, 'solicitud_expirada', { tipo: 'negocio' });
      }
    }
    for (const s of vinculos) {
      const r = await this.prisma.solicitudVinculacion.updateMany({ where: { id: s.id, estado: 'PENDIENTE' }, data: { estado: 'EXPIRADA', resueltaEn: ahora } });
      if (r.count) {
        total++;
        await this.notificador.enviar(s.usuario.telegramId, 'solicitud_expirada', { tipo: 'vinculacion' });
      }
    }
    if (total) this.registro.info('solicitudes expiradas', { total });
    return total;
  }

  /** Consulta para el bot (B2): a qué negocio activo lleva un código o enlace, para decirle a la persona a dónde se une. */
  async negocioDeAcceso(codigo: string): Promise<{ negocioId: string; nombreComercial: string; ciudad: string; tipo: 'CLIENTE' | 'PERSONAL' } | null> {
    const acceso = await this.prisma.accesoNegocio.findUnique({ where: { codigo: (codigo ?? '').trim() }, include: { negocio: true } });
    if (!acceso || !acceso.negocio.activo) return null;
    return { negocioId: acceso.negocioId, nombreComercial: acceso.negocio.nombreComercial, ciudad: acceso.negocio.ciudad, tipo: acceso.tipo };
  }

  /** RF-020, AC-020: solo el administrador del negocio ve el acceso de personal. */
  async consultarAccesoPersonal(actorTelegramId: string, negocioId: string): Promise<Resultado<AccesoPublico>> {
    if ((await rolEn(this.prisma, actorTelegramId, negocioId)) !== 'ADMIN') {
      return fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el administrador ve el acceso de personal.');
    }
    const acceso = await this.prisma.accesoNegocio.findUnique({ where: { negocioId_tipo: { negocioId, tipo: 'PERSONAL' } } });
    if (!acceso) return fallo(ErrorIdentidad.NO_ENCONTRADO, 'El negocio no tiene acceso de personal.');
    return ok({ codigo: acceso.codigo, enlace: acceso.enlace });
  }

  // ---------- Incremento 4: suspensión, eliminación y reactivación de personal (REQ-016, REQ-017) ----------

  /** Empleados y domiciliarios activos o suspendidos del negocio (solo su administrador). */
  async listarPersonal(actorTelegramId: string, negocioId: string): Promise<Resultado<PersonalDelNegocio[]>> {
    if ((await rolEn(this.prisma, actorTelegramId, negocioId)) !== 'ADMIN') {
      return fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el administrador del negocio gestiona su personal.');
    }
    const lista = await this.prisma.vinculacionPersonal.findMany({
      where: { negocioId, rol: { in: ['EMPLEADO', 'DOMICILIARIO'] }, estado: { in: ['ACTIVA', 'SUSPENDIDA'] } },
      include: { usuario: true }, orderBy: [{ usuario: { nombreCuenta: 'asc' } }, { rol: 'asc' }],
    });
    return ok(lista.map((v) => ({
      vinculacionId: v.id, nombreCuenta: v.usuario.nombreCuenta, rol: v.rol as 'EMPLEADO' | 'DOMICILIARIO', estado: v.estado as 'ACTIVA' | 'SUSPENDIDA',
    })));
  }

  /** Vinculación de empleado o domiciliario del negocio del administrador, o el motivo del rechazo (TC-191). */
  private async vinculacionGestionable(actorTelegramId: string, vinculacionId: string) {
    const v = await this.prisma.vinculacionPersonal.findUnique({ where: { id: vinculacionId }, include: { usuario: true, negocio: true } });
    if (!v || (await rolEn(this.prisma, actorTelegramId, v.negocioId)) !== 'ADMIN') {
      return { error: fallo(ErrorIdentidad.SIN_PERMISO, 'Solo el administrador del negocio gestiona su personal.') };
    }
    if (v.rol === 'ADMIN') return { error: fallo(ErrorIdentidad.ROL_NO_PERMITIDO, 'Solo se suspende, elimina o reactiva a empleados y domiciliarios.') };
    return { v };
  }

  /** Suspender o eliminar: motivo obligatorio, bloqueo con pedidos en sus manos y liberación del resto (BR-007, BR-015). */
  private async desvincular(
    actorTelegramId: string, vinculacionId: string, motivo: string, confirmacion: Confirmacion, accion: 'SUSPENDER' | 'ELIMINAR',
  ): Promise<Resultado> {
    const { v, error } = await this.vinculacionGestionable(actorTelegramId, vinculacionId);
    if (error) return error;
    if (vacio(motivo)) return fallo(ErrorIdentidad.MOTIVO_REQUERIDO, 'Escribe el motivo.');
    const motivoLimpio = motivo.trim();
    if (motivoLimpio.length > LARGO_MAXIMO_MOTIVO) return fallo(ErrorIdentidad.MOTIVO_MUY_LARGO, `El motivo puede tener hasta ${LARGO_MAXIMO_MOTIVO} caracteres.`);
    const desde: ('ACTIVA' | 'SUSPENDIDA')[] = accion === 'SUSPENDER' ? ['ACTIVA'] : ['ACTIVA', 'SUSPENDIDA'];
    if (!desde.includes(v!.estado as 'ACTIVA' | 'SUSPENDIDA')) {
      return fallo(ErrorIdentidad.ESTADO_NO_PERMITE, accion === 'SUSPENDER' ? 'Esa persona no está activa.' : 'Esa persona ya fue eliminada.');
    }
    if (!confirmacion.confirmado) {
      return fallo(ErrorIdentidad.CONFIRMACION_REQUERIDA, accion === 'SUSPENDER' ? '¿Confirmas la suspensión?' : '¿Confirmas la eliminación? Es definitiva.');
    }
    const telegramId = v!.usuario.telegramId;
    const ahora = this.reloj.ahora();
    const resultado = await this.prisma.$transaction(async (tx) => {
      let liberados: { pedidoId: string; asignadoPorTelegramId: string }[] = [];
      if (v!.rol === 'DOMICILIARIO') {
        // CL-007: mismo candado que «recogido»; si ya tiene un pedido en sus manos, no se cambia nada (RF-024).
        await bloquear(tx, `domiciliario:${telegramId}`);
        const r = await liberarPedidosDe(tx, telegramId, v!.negocioId, ahora);
        if (!r) return { enCurso: true as const };
        liberados = r;
      }
      const cambio = await tx.vinculacionPersonal.updateMany({
        where: { id: vinculacionId, estado: { in: desde } },
        data: accion === 'SUSPENDER' ? { estado: 'SUSPENDIDA', disponible: false } : { estado: 'ELIMINADA', disponible: false, terminadaEn: ahora },
      });
      if (!cambio.count) return { cambiado: false as const };
      await this.auditar(tx, { negocioId: v!.negocioId, entidad: 'VinculacionPersonal', entidadId: vinculacionId, accion, actorTelegramId, motivo: motivoLimpio });
      return { liberados };
    });
    if ('enCurso' in resultado) {
      return fallo(ErrorIdentidad.PEDIDO_EN_CURSO, 'No es posible suspenderlo ni eliminarlo mientras tenga un pedido en curso («recogido» o «en camino»).');
    }
    if ('cambiado' in resultado) return fallo(ErrorIdentidad.ESTADO_NO_PERMITE, 'La vinculación cambió mientras tanto; vuelve a revisarla.');
    await this.notificador.enviar(telegramId, accion === 'SUSPENDER' ? 'personal_suspendido' : 'personal_eliminado', {
      negocio: v!.negocio.nombreComercial, motivo: motivoLimpio,
    });
    for (const l of resultado.liberados) {
      await this.notificador.enviar(l.asignadoPorTelegramId, 'pedido_liberado', { pedido: numeroPedido(l.pedidoId) });
    }
    this.registro.info(accion === 'SUSPENDER' ? 'personal suspendido' : 'personal eliminado', { vinculacionId, liberados: resultado.liberados.length });
    return okVacio();
  }

  /** RF-021, RF-023, RF-024; AC-021, AC-023, AC-024; SPEC-005 RF-013. */
  async suspenderPersonal(actorTelegramId: string, vinculacionId: string, motivo: string, confirmacion: Confirmacion): Promise<Resultado> {
    return this.desvincular(actorTelegramId, vinculacionId, motivo, confirmacion, 'SUSPENDER');
  }

  /** RF-022, RF-023, RF-024; AC-022, AC-023, AC-024; SPEC-005 RF-013. */
  async eliminarPersonal(actorTelegramId: string, vinculacionId: string, motivo: string, confirmacion: Confirmacion): Promise<Resultado> {
    return this.desvincular(actorTelegramId, vinculacionId, motivo, confirmacion, 'ELIMINAR');
  }

  /** RF-026, AC-026. */
  async reactivarPersonal(actorTelegramId: string, vinculacionId: string, confirmacion: Confirmacion): Promise<Resultado> {
    const { v, error } = await this.vinculacionGestionable(actorTelegramId, vinculacionId);
    if (error) return error;
    if (v!.estado !== 'SUSPENDIDA') return fallo(ErrorIdentidad.ESTADO_NO_PERMITE, 'Solo se reactiva a una persona suspendida.');
    if (!confirmacion.confirmado) return fallo(ErrorIdentidad.CONFIRMACION_REQUERIDA, '¿Confirmas la reactivación?');
    const hecho = await this.prisma.$transaction(async (tx) => {
      const r = await tx.vinculacionPersonal.updateMany({ where: { id: vinculacionId, estado: 'SUSPENDIDA' }, data: { estado: 'ACTIVA' } });
      if (!r.count) return false;
      await this.auditar(tx, { negocioId: v!.negocioId, entidad: 'VinculacionPersonal', entidadId: vinculacionId, accion: 'REACTIVAR', actorTelegramId });
      return true;
    });
    if (!hecho) return fallo(ErrorIdentidad.ESTADO_NO_PERMITE, 'Solo se reactiva a una persona suspendida.');
    await this.notificador.enviar(v!.usuario.telegramId, 'personal_reactivado', { negocio: v!.negocio.nombreComercial });
    this.registro.info('personal reactivado', { vinculacionId });
    return okVacio();
  }
}
