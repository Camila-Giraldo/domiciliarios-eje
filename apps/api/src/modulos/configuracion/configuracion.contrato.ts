/**
 * Contrato del módulo configuracion (SPEC-002 v1.6, incremento 1: REQ-003 y REQ-004).
 * El contrato se escribió en S3; la implementación la hizo el asistente sin cambiar firmas ni códigos.
 */
import { EstadoPedido, PrismaClient, TipoFormaPago } from '@prisma/client';
import { Notificador, Registro, Reloj, Resultado } from '../../comunes/contrato';
import { esDueno, esPersonal, personalDe, rolEn } from '../../comunes/acceso';
import { numeroPedido } from '../../comunes/pedido-estado';
import { enColombia, fallo, minutosDe, normalizar, ok, okVacio, vacio } from '../../comunes/util';
import { cerrarInventario } from '../../comunes/inventario';

const TOPE_POR_DEFECTO = 3; // DEC-E40
const TARIFA_MAXIMA = 50_000; // DEC-E43
const TIPOS_PAGO: TipoFormaPago[] = ['EFECTIVO', 'TRANSFERENCIA', 'DATAFONO'];
const NO_DESPACHADOS: EstadoPedido[] = ['RECIBIDO', 'EN_PREPARACION', 'LISTO_PARA_RECOGER'];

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

  private async soloAdmin(actorTelegramId: string, negocioId: string) {
    if ((await rolEn(this.prisma, actorTelegramId, negocioId)) !== 'ADMIN') {
      return fallo(ErrorConfiguracion.SIN_PERMISO, 'Solo el administrador del negocio puede hacerlo.');
    }
    return null;
  }

  private async soloDueno(actorTelegramId: string) {
    if (!(await esDueno(this.prisma, actorTelegramId))) {
      return fallo(ErrorConfiguracion.SIN_PERMISO, 'Solo el dueño de la plataforma puede hacerlo.');
    }
    return null;
  }

  /** RF-001, AC-001, AC-002, AC-003, AC-022. */
  async actualizarDatosComerciales(actorTelegramId: string, negocioId: string, datos: DatosComerciales): Promise<Resultado> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (vacio(datos.direccionFisica) || vacio(datos.telefonoContacto) || vacio(datos.nombreComercial)) {
      return fallo(ErrorConfiguracion.DATO_OBLIGATORIO, 'La dirección y el teléfono son obligatorios: identifican al negocio como Responsable en los avisos de privacidad.');
    }
    await this.prisma.negocio.update({
      where: { id: negocioId },
      data: {
        nombreComercial: datos.nombreComercial.trim(), nombreNormalizado: normalizar(datos.nombreComercial),
        direccionFisica: datos.direccionFisica.trim(), telefonoContacto: datos.telefonoContacto.trim(),
      },
    });
    return okVacio();
  }

  /** RF-003, RF-004, AC-004. */
  async consultarAccesos(
    actorTelegramId: string,
    negocioId: string,
  ): Promise<Resultado<{ clientes: AccesoPublico; personal?: AccesoPublico }>> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const accesos = await this.prisma.accesoNegocio.findMany({ where: { negocioId } });
    const clientes = accesos.find((a) => a.tipo === 'CLIENTE');
    const personal = accesos.find((a) => a.tipo === 'PERSONAL');
    if (!clientes) return fallo(ErrorConfiguracion.NO_ENCONTRADO, 'El negocio no tiene accesos generados.');
    const publico = (a: { codigo: string; enlace: string }) => ({ codigo: a.codigo, enlace: a.enlace, qr: a.enlace });
    return ok({ clientes: publico(clientes), personal: personal ? publico(personal) : undefined });
  }

  private async configuracion(negocioId: string) {
    return this.prisma.configuracionNegocio.upsert({ where: { negocioId }, update: {}, create: { negocioId } });
  }

  /** Convierte el texto del usuario en entero; null si no es un entero. */
  private entero(valor: string): number | null {
    return /^-?\d+$/.test(valor.trim()) ? Number(valor.trim()) : null;
  }

  /** RF-005 a RF-008, AC-005, AC-006, AC-029. */
  async configurarTope(actorTelegramId: string, negocioId: string, valor: string): Promise<Resultado> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const tope = this.entero(valor);
    if (tope === null) return fallo(ErrorConfiguracion.FORMATO_INVALIDO, 'El tope debe ser un número entero entre 1 y 7.');
    if (tope < 1 || tope > 7) return fallo(ErrorConfiguracion.FUERA_DE_RANGO, 'El tope debe ser un número entero entre 1 y 7.');
    await this.configuracion(negocioId);
    await this.prisma.configuracionNegocio.update({ where: { negocioId }, data: { topePedidosDomiciliario: tope } });
    return okVacio();
  }

  /** RF-006, AC-017. */
  async topeVigente(negocioId: string): Promise<number> {
    const c = await this.prisma.configuracionNegocio.findUnique({ where: { negocioId } });
    return c?.topePedidosDomiciliario ?? TOPE_POR_DEFECTO;
  }

  private tarifaValida(tarifa: number) {
    if (!Number.isInteger(tarifa) || tarifa < 0 || tarifa > TARIFA_MAXIMA) {
      return fallo(ErrorConfiguracion.FUERA_DE_RANGO, 'La tarifa debe estar entre $0 y $50.000 COP.');
    }
    return null;
  }

  /** RF-009, RF-010, AC-007, AC-008, AC-028. */
  async registrarZona(actorTelegramId: string, negocioId: string, nombreBarrio: string, tarifa: number): Promise<Resultado<{ zonaId: string }>> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (vacio(nombreBarrio)) return fallo(ErrorConfiguracion.DATO_OBLIGATORIO, 'Escribe el nombre del barrio.');
    const invalida = this.tarifaValida(tarifa);
    if (invalida) return invalida;
    const nombreNormalizado = normalizar(nombreBarrio);
    if (await this.prisma.zonaCobertura.findUnique({ where: { negocioId_nombreNormalizado: { negocioId, nombreNormalizado } } })) {
      return fallo(ErrorConfiguracion.NOMBRE_DUPLICADO, 'Ya existe un barrio con ese nombre en tu negocio.');
    }
    const zona = await this.prisma.zonaCobertura.create({ data: { negocioId, nombreBarrio: nombreBarrio.trim(), nombreNormalizado, tarifaDomicilio: tarifa } });
    return ok({ zonaId: zona.id });
  }

  /** RF-011, AC-009. */
  async actualizarTarifa(actorTelegramId: string, negocioId: string, zonaId: string, tarifa: number): Promise<Resultado> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const invalida = this.tarifaValida(tarifa);
    if (invalida) return invalida;
    const r = await this.prisma.zonaCobertura.updateMany({ where: { id: zonaId, negocioId }, data: { tarifaDomicilio: tarifa } });
    return r.count ? okVacio() : fallo(ErrorConfiguracion.NO_ENCONTRADO, 'El barrio no existe en tu negocio.');
  }

  /** RF-012, AC-010. */
  async desactivarZona(actorTelegramId: string, negocioId: string, zonaId: string): Promise<Resultado> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const r = await this.prisma.zonaCobertura.updateMany({ where: { id: zonaId, negocioId }, data: { activa: false } });
    return r.count ? okVacio() : fallo(ErrorConfiguracion.NO_ENCONTRADO, 'El barrio no existe en tu negocio.');
  }

  async zonasParaCotizar(negocioId: string): Promise<{ zonaId: string; nombreBarrio: string; tarifa: number }[]> {
    const zonas = await this.prisma.zonaCobertura.findMany({ where: { negocioId, activa: true }, orderBy: { nombreBarrio: 'asc' } });
    return zonas.map((z) => ({ zonaId: z.id, nombreBarrio: z.nombreBarrio, tarifa: z.tarifaDomicilio }));
  }

  private horarioValido(horario: Horario | null) {
    if (horario === null) return null;
    const formato = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!formato.test(horario.apertura) || !formato.test(horario.cierre) || minutosDe(horario.apertura) >= minutosDe(horario.cierre)) {
      return fallo(ErrorConfiguracion.FORMATO_INVALIDO, 'El horario debe ser un único rango HH:MM a HH:MM.');
    }
    return null;
  }

  /** RF-002. */
  async configurarHorarioDia(actorTelegramId: string, negocioId: string, diaSemana: number, horario: Horario | null): Promise<Resultado> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (!Number.isInteger(diaSemana) || diaSemana < 0 || diaSemana > 6) return fallo(ErrorConfiguracion.FUERA_DE_RANGO, 'Día de la semana inválido.');
    const invalido = this.horarioValido(horario);
    if (invalido) return invalido;
    const datos = { apertura: horario?.apertura ?? null, cierre: horario?.cierre ?? null, cerrado: horario === null };
    await this.prisma.horarioAtencion.upsert({
      where: { negocioId_diaSemana: { negocioId, diaSemana } }, update: datos, create: { negocioId, diaSemana, ...datos },
    });
    return okVacio();
  }

  /** RF-024, AC-025. */
  async agregarFestivo(actorTelegramId: string, fecha: string, nombre: string): Promise<Resultado> {
    const sinPermiso = await this.soloDueno(actorTelegramId);
    if (sinPermiso) return sinPermiso;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || vacio(nombre)) return fallo(ErrorConfiguracion.FORMATO_INVALIDO, 'Escribe la fecha como AAAA-MM-DD y su nombre.');
    await this.prisma.festivo.upsert({ where: { fecha }, update: { nombre: nombre.trim() }, create: { fecha, nombre: nombre.trim() } });
    return okVacio();
  }

  /** AC-025. */
  async festivosVisibles(actorTelegramId: string, negocioId: string): Promise<Resultado<{ fecha: string; nombre: string }[]>> {
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId))) {
      return fallo(ErrorConfiguracion.SIN_PERMISO, 'Solo el personal del negocio ve su configuración.');
    }
    const festivos = await this.prisma.festivo.findMany({ orderBy: { fecha: 'asc' } });
    return ok(festivos.map((f) => ({ fecha: f.fecha, nombre: f.nombre })));
  }

  /** RF-025, AC-026, AC-027. */
  async configurarFestivo(actorTelegramId: string, negocioId: string, fecha: string, horario: Horario | null): Promise<Resultado> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (!(await this.prisma.festivo.findUnique({ where: { fecha } }))) {
      return fallo(ErrorConfiguracion.NO_ENCONTRADO, 'Esa fecha no está en la lista de festivos de la plataforma.');
    }
    const invalido = this.horarioValido(horario);
    if (invalido) return invalido;
    const datos = { cerrado: horario === null, apertura: horario?.apertura ?? null, cierre: horario?.cierre ?? null };
    await this.prisma.horarioFestivoNegocio.upsert({
      where: { negocioId_fecha: { negocioId, fecha } }, update: datos, create: { negocioId, fecha, ...datos },
    });
    return okVacio();
  }

  /** RF-002, RF-025, AC-018, AC-026, AC-027: abierto si apertura ≤ hora < cierre (CL-001 de SPEC-004). */
  async consultarApertura(negocioId: string, momento: Date): Promise<ConsultaApertura> {
    const { fecha, diaSemana, minutos } = enColombia(momento);
    let horario: Horario | null = null;
    const festivo = await this.prisma.festivo.findUnique({ where: { fecha } });
    const propio = festivo ? await this.prisma.horarioFestivoNegocio.findUnique({ where: { negocioId_fecha: { negocioId, fecha } } }) : null;
    if (propio) {
      horario = propio.cerrado || !propio.apertura || !propio.cierre ? null : { apertura: propio.apertura, cierre: propio.cierre };
    } else {
      const dia = await this.prisma.horarioAtencion.findUnique({ where: { negocioId_diaSemana: { negocioId, diaSemana } } });
      horario = !dia || dia.cerrado || !dia.apertura || !dia.cierre ? null : { apertura: dia.apertura, cierre: dia.cierre };
    }
    const abierto = !!horario && minutos >= minutosDe(horario.apertura) && minutos < minutosDe(horario.cierre);
    return { abierto, horario };
  }

  /** RF-020, AC-019. */
  async registrarFormaPago(
    actorTelegramId: string,
    negocioId: string,
    tipo: string,
    nombre: string,
  ): Promise<Resultado<{ formaPagoId: string; cobroAlEntregar: boolean }>> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (!TIPOS_PAGO.includes(tipo as TipoFormaPago)) {
      return fallo(ErrorConfiguracion.TIPO_NO_PERMITIDO, 'El tipo debe ser efectivo, transferencia o datáfono.');
    }
    if (vacio(nombre)) return fallo(ErrorConfiguracion.DATO_OBLIGATORIO, 'Ponle un nombre a la forma de pago.');
    const cobroAlEntregar = tipo !== 'TRANSFERENCIA'; // DEC-E57
    const forma = await this.prisma.formaPagoNegocio.create({ data: { negocioId, tipo: tipo as TipoFormaPago, nombre: nombre.trim(), cobroAlEntregar } });
    return ok({ formaPagoId: forma.id, cobroAlEntregar });
  }

  async formasPagoParaCliente(negocioId: string): Promise<{ formaPagoId: string; nombre: string; tipo: string }[]> {
    const formas = await this.prisma.formaPagoNegocio.findMany({ where: { negocioId, activa: true }, orderBy: { nombre: 'asc' } });
    return formas.map((f) => ({ formaPagoId: f.id, nombre: f.nombre, tipo: f.tipo }));
  }

  /** RF-021, AC-020, AC-021. */
  async configurarValorMinimo(actorTelegramId: string, negocioId: string, valor: string): Promise<Resultado> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const minimo = this.entero(valor);
    if (minimo === null) return fallo(ErrorConfiguracion.FORMATO_INVALIDO, 'El valor mínimo debe ser un entero mayor o igual a $0.');
    if (minimo < 0) return fallo(ErrorConfiguracion.FUERA_DE_RANGO, 'El valor mínimo debe ser un entero mayor o igual a $0.');
    await this.configuracion(negocioId);
    await this.prisma.configuracionNegocio.update({ where: { negocioId }, data: { valorMinimoCompra: minimo } });
    return okVacio();
  }

  async valorMinimoVigente(negocioId: string): Promise<number> {
    const c = await this.prisma.configuracionNegocio.findUnique({ where: { negocioId } });
    return c?.valorMinimoCompra ?? 0;
  }

  /** RF-014, AC-011. */
  async listarSuscripciones(actorTelegramId: string): Promise<Resultado<ResumenSuscripcion[]>> {
    const sinPermiso = await this.soloDueno(actorTelegramId);
    if (sinPermiso) return sinPermiso;
    const negocios = await this.prisma.negocio.findMany({ orderBy: { nombreComercial: 'asc' } });
    return ok(negocios.map((n) => ({ negocioId: n.id, nombreComercial: n.nombreComercial, estadoSuscripcion: n.estadoSuscripcion })));
  }

  /** RF-015, AC-012. */
  async prepararVencimiento(actorTelegramId: string, negocioId: string): Promise<Resultado<{ pedidosACancelar: number }>> {
    const sinPermiso = await this.soloDueno(actorTelegramId);
    if (sinPermiso) return sinPermiso;
    const pedidosACancelar = await this.prisma.pedido.count({ where: { negocioId, estado: { in: NO_DESPACHADOS } } });
    return ok({ pedidosACancelar });
  }

  /** RF-016, RF-017, AC-013, AC-014: vencimiento atómico; «recogido» y «en camino» siguen su curso (DEC-E94). */
  async confirmarVencimiento(actorTelegramId: string, negocioId: string, confirmacion: { confirmado: boolean }): Promise<Resultado<{ cancelados: number }>> {
    const sinPermiso = await this.soloDueno(actorTelegramId);
    if (sinPermiso) return sinPermiso;
    if (!confirmacion.confirmado) return fallo(ErrorConfiguracion.CONFIRMACION_REQUERIDA, '¿Confirmas marcar el negocio como vencido?');
    const ahora = this.reloj.ahora();
    const cancelados = await this.prisma.$transaction(async (tx) => {
      await tx.negocio.update({ where: { id: negocioId }, data: { estadoSuscripcion: 'VENCIDO' } });
      const pedidos = await tx.pedido.findMany({ where: { negocioId, estado: { in: NO_DESPACHADOS } } });
      for (const p of pedidos) {
        await tx.pedido.update({ where: { id: p.id }, data: { estado: 'CANCELADO', motivoCancelacion: 'suscripción vencida', canceladoPor: actorTelegramId } });
        await tx.trazabilidadEstadoPedido.create({
          data: { pedidoId: p.id, estadoAnterior: p.estado, estadoNuevo: 'CANCELADO', actorTelegramId, motivo: 'suscripción vencida', fechaHora: ahora },
        });
        await tx.asignacion.updateMany({ where: { pedidoId: p.id, estado: { in: ['PENDIENTE', 'ACEPTADA'] } }, data: { estado: 'LIBERADA', motivoLiberacion: 'suscripción vencida' } });
        // TC-229: como toda cancelación, devuelve las unidades apartadas.
        await cerrarInventario(tx, p.id, 'devolver');
      }
      return pedidos;
    });
    for (const admin of await personalDe(this.prisma, negocioId, ['ADMIN'])) {
      await this.notificador.enviar(admin, 'suscripcion_vencida', { cancelados: String(cancelados.length) });
    }
    for (const p of cancelados) {
      const datos = { pedido: numeroPedido(p.id), motivo: 'suscripción vencida' };
      if (p.clienteTelegramId) await this.notificador.enviar(p.clienteTelegramId, 'pedido_cancelado', datos);
      if (p.domiciliarioTelegramId) await this.notificador.enviar(p.domiciliarioTelegramId, 'servicio_cancelado', datos);
    }
    this.registro.info('negocio vencido', { negocioId, cancelados: cancelados.length });
    return ok({ cancelados: cancelados.length });
  }

  /** RF-018, AC-015. */
  async reactivarSuscripcion(actorTelegramId: string, negocioId: string, confirmacion: { confirmado: boolean }): Promise<Resultado> {
    const sinPermiso = await this.soloDueno(actorTelegramId);
    if (sinPermiso) return sinPermiso;
    if (!confirmacion.confirmado) return fallo(ErrorConfiguracion.CONFIRMACION_REQUERIDA, '¿Confirmas marcar el negocio al día?');
    await this.prisma.negocio.update({ where: { id: negocioId }, data: { estadoSuscripcion: 'AL_DIA' } });
    return okVacio();
  }

  /** BR-003, AC-013, AC-015. */
  async admitePedidos(negocioId: string): Promise<boolean> {
    const n = await this.prisma.negocio.findUnique({ where: { id: negocioId } });
    return !!n && n.activo && n.estadoSuscripcion === 'AL_DIA';
  }

  /** SPEC-002 RF-022, AC-023 (incremento 3): activa o desactiva «ver estado» para los clientes, con confirmación. */
  async configurarConsultaEstado(actorTelegramId: string, negocioId: string, activa: boolean, confirmacion: { confirmado: boolean }): Promise<Resultado> {
    const sinPermiso = await this.soloAdmin(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (!confirmacion.confirmado) {
      return fallo(ErrorConfiguracion.CONFIRMACION_REQUERIDA, `¿Confirmas ${activa ? 'activar' : 'desactivar'} la consulta de estado («ver estado») para tus clientes?`);
    }
    await this.configuracion(negocioId);
    await this.prisma.configuracionNegocio.update({ where: { negocioId }, data: { consultaEstadoActiva: activa } });
    return okVacio();
  }
}
