/**
 * Pruebas rojas del incremento 3 de seguimiento (SPEC-006 REQ-011 y REQ-012). Casos: qa/casos/TC-seguimiento.md (TC-148 a
 * TC-161 y TC-166), aprobados por Camila el 2026-11-28. PostgreSQL real (Testcontainers); datos sintéticos.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { ErrorSeguimiento, SeguimientoServicio, UbicacionesChat } from '../seguimiento.contrato';

let entorno: Entorno;
const E1 = '900000021';
const D1 = '900000011';
const D2 = '900000012';
const D3 = '900000013';
const C1 = '900000031';
const C2 = '900000032';
const C3 = '900000033';
const TEL_C1 = '+573000000031';
const POS_D1 = { lat: 5.068, lng: -75.517 };
const POS_D2 = { lat: 5.069, lng: -75.519 };
const ENTREGA = { lat: 5.07, lng: -75.51 };

class UbicacionesEspia implements UbicacionesChat {
  llamadas: { accion: 'iniciar' | 'actualizar' | 'detener'; chat: string; messageId: number; lat?: number; lng?: number }[] = [];
  private siguiente = 500;
  async iniciar(chat: string, lat: number, lng: number) {
    const messageId = this.siguiente++;
    this.llamadas.push({ accion: 'iniciar', chat, messageId, lat, lng });
    return messageId;
  }
  async actualizar(chat: string, messageId: number, lat: number, lng: number) {
    this.llamadas.push({ accion: 'actualizar', chat, messageId, lat, lng });
  }
  async detener(chat: string, messageId: number) {
    this.llamadas.push({ accion: 'detener', chat, messageId });
  }
  chats(accion: 'iniciar' | 'actualizar' | 'detener') {
    return this.llamadas.filter((l) => l.accion === accion).map((l) => l.chat).sort();
  }
}

function crear(prisma: PrismaClient, momento = '2026-12-01T10:00:00-05:00') {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date(momento));
  const ubicaciones = new UbicacionesEspia();
  return { servicio: new SeguimientoServicio(prisma, notificador, reloj, registro, ubicaciones), notificador, registro, reloj, ubicaciones };
}

async function usuario(prisma: PrismaClient, negocioId: string, telegramId: string, nombre: string, rol: 'EMPLEADO' | 'DOMICILIARIO' | 'CLIENTE', telefono?: string) {
  const u = await prisma.usuario.create({ data: { telegramId, nombreCuenta: nombre, telefonoVerificado: telefono } });
  if (rol === 'CLIENTE') {
    await prisma.clienteNegocio.create({ data: { negocioId, usuarioId: u.id, telefonoVerificado: telefono ?? `+57300000${telegramId.slice(-4)}` } });
  } else {
    await prisma.vinculacionPersonal.create({ data: { negocioId, usuarioId: u.id, rol, disponible: true } });
    if (rol === 'DOMICILIARIO') {
      await prisma.autorizacionDatos.create({ data: { usuarioId: u.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version: 'v1', mayorEdadConfirmada: true } });
    }
  }
  return u;
}

async function escenario(prisma: PrismaClient) {
  const n1 = await negocioActivo(prisma);
  const n2 = await negocioActivo(prisma, 'Negocio B', 'Manizales', '900000003');
  await usuario(prisma, n1.negocio.id, E1, 'Empleado Prueba', 'EMPLEADO');
  await usuario(prisma, n1.negocio.id, D1, 'Domiciliario Uno', 'DOMICILIARIO');
  await usuario(prisma, n1.negocio.id, D2, 'Domiciliario Dos', 'DOMICILIARIO');
  await usuario(prisma, n2.negocio.id, D3, 'Domiciliario Tres', 'DOMICILIARIO');
  await usuario(prisma, n1.negocio.id, C1, 'Cliente Uno', 'CLIENTE', TEL_C1);
  await usuario(prisma, n1.negocio.id, C2, 'Cliente Dos', 'CLIENTE');
  await usuario(prisma, n2.negocio.id, C3, 'Cliente Tres', 'CLIENTE', TEL_C1);
  const pago = await prisma.formaPagoNegocio.create({ data: { negocioId: n1.negocio.id, tipo: 'TRANSFERENCIA', nombre: 'Nequi', cobroAlEntregar: false } });
  return { n1, n2, pago };
}

type Estado = 'RECOGIDO' | 'EN_CAMINO' | 'ENTREGADO' | 'CON_NOVEDAD';
async function pedido(prisma: PrismaClient, negocioId: string, estado: Estado, domiciliario: string, datos: { cliente?: string; origen?: string; telefono?: string; formaPagoId?: string } = {}) {
  const p = await prisma.pedido.create({
    data: {
      negocioId, estado, domiciliarioTelegramId: domiciliario, clienteTelegramId: datos.cliente ?? null, origen: datos.origen ?? 'BOT_CLIENTE',
      telefonoContacto: datos.telefono ?? null, puntoEntregaLat: ENTREGA.lat, puntoEntregaLng: ENTREGA.lng, total: 15000, formaPagoId: datos.formaPagoId,
    },
  });
  await prisma.asignacion.create({
    data: { negocioId, pedidoId: p.id, domiciliarioTelegramId: domiciliario, asignadoPorTelegramId: E1, estado: 'ACEPTADA', expiraEn: new Date('2026-12-01T10:03:00-05:00') },
  });
  return p;
}

beforeAll(async () => {
  entorno = await levantarBase();
}, 180_000);

afterAll(async () => {
  await entorno?.prisma.$disconnect();
  await entorno?.contenedor.stop();
});

beforeEach(async () => {
  await limpiar(entorno.prisma);
});

describe('seguimiento — mapa de la Mini App (REQ-011)', () => {
  it('AC-051 / TC-148: el aviso «en camino» al cliente lleva el pedido para abrir su mapa', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C1, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    expect(await ctx.servicio.iniciarRecorrido(D1, p1.id, true)).toMatchObject({ ok: true });
    expect(ctx.notificador.para(C1)).toEqual([expect.objectContaining({ plantilla: 'pedido_en_camino', datos: expect.objectContaining({ pedidoId: p1.id }) })]);
  });

  it('AC-059 / TC-149: el cliente ve solo la posición de su domiciliario y su punto de entrega', async () => {
    const { n1 } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', D1, { cliente: C1 });
    await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', D2, { cliente: C2 });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    await ctx.servicio.recibirUbicacion(D2, { ...POS_D2, enVivo: true });
    const r = await ctx.servicio.seguimientoPedido(C1, p1.id);
    expect(r).toEqual({
      ok: true,
      valor: {
        pedidoId: p1.id, numero: p1.id.slice(0, 6).toUpperCase(), estado: 'EN_CAMINO', finalizado: false,
        domiciliario: { ...POS_D1, recibidaEn: new Date('2026-12-01T10:00:00-05:00'), senalInterrumpida: false }, entrega: ENTREGA,
      },
    });
    expect(JSON.stringify(r)).not.toContain(String(POS_D2.lat));
  });

  it('AC-060 / TC-150: antes de «en camino» y en estados finales no hay posición; al finalizar se indica', async () => {
    const { n1 } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C1 });
    const p2 = await pedido(entorno.prisma, n1.negocio.id, 'CON_NOVEDAD', D2, { cliente: C1 });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    const antes = await ctx.servicio.seguimientoPedido(C1, p1.id);
    expect(antes).toMatchObject({ ok: true, valor: { estado: 'RECOGIDO', finalizado: false } });
    expect(antes.ok && antes.valor).not.toHaveProperty('domiciliario');
    await entorno.prisma.pedido.update({ where: { id: p1.id }, data: { estado: 'ENTREGADO' } });
    for (const id of [p1.id, p2.id]) {
      const r = await ctx.servicio.seguimientoPedido(C1, id);
      expect(r).toMatchObject({ ok: true, valor: { finalizado: true } });
      expect(r.ok && r.valor).not.toHaveProperty('domiciliario');
      expect(r.ok && r.valor).not.toHaveProperty('entrega');
    }
  });

  it('AC-061 / TC-151: el cliente no ve el pedido de otro cliente ni de otro negocio', async () => {
    const { n1, n2 } = await escenario(entorno.prisma);
    const p2 = await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', D2, { cliente: C2 });
    const p3 = await pedido(entorno.prisma, n2.negocio.id, 'EN_CAMINO', D3, { cliente: C3 });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D2, { ...POS_D2, enVivo: true });
    for (const id of [p2.id, p3.id]) {
      const r = await ctx.servicio.seguimientoPedido(C1, id);
      expect(r).toMatchObject({ ok: false, error: ErrorSeguimiento.SIN_PERMISO });
      expect(JSON.stringify(r)).not.toContain(String(POS_D2.lat));
    }
  });

  it('AC-062 / TC-152: el administrador y el empleado ven a todos sus domiciliarios en ruta, no a los de otro negocio', async () => {
    const { n1, n2 } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', D1, { cliente: C1 });
    const p2 = await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', D2, { cliente: C2 });
    await pedido(entorno.prisma, n2.negocio.id, 'EN_CAMINO', D3, { cliente: C3 });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    await ctx.servicio.recibirUbicacion(D2, { ...POS_D2, enVivo: true });
    for (const actor of [n1.admin, E1]) {
      const r = await ctx.servicio.monitoreo(actor, n1.negocio.id);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.valor.map((d) => [d.nombreCuenta, d.pedidoId]).sort()).toEqual([['Domiciliario Dos', p2.id], ['Domiciliario Uno', p1.id]]);
      expect(r.valor.find((d) => d.pedidoId === p1.id)?.posicion).toEqual({ ...POS_D1, recibidaEn: new Date('2026-12-01T10:00:00-05:00') });
      expect(JSON.stringify(r)).not.toContain('Domiciliario Tres');
    }
  });

  it('AC-063 / TC-153: domiciliario, cliente y administrador de otro negocio no ven el monitoreo', async () => {
    const { n1, n2 } = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    for (const actor of [D1, C1, n2.admin]) {
      expect(await ctx.servicio.monitoreo(actor, n1.negocio.id)).toMatchObject({ ok: false, error: ErrorSeguimiento.SIN_PERMISO });
    }
  });

  it('AC-068 / TC-154: el domiciliario recibe su posición como origen y el punto de entrega como destino', async () => {
    const { n1 } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', D1, { cliente: C1 });
    const p2 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C2 });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    expect(await ctx.servicio.rutaDomiciliario(D1, p1.id)).toEqual({
      ok: true, valor: { origen: { ...POS_D1, recibidaEn: new Date('2026-12-01T10:00:00-05:00') }, destino: ENTREGA },
    });
    expect(await ctx.servicio.rutaDomiciliario(D2, p1.id)).toMatchObject({ ok: false, error: ErrorSeguimiento.SIN_PERMISO });
    expect(await ctx.servicio.rutaDomiciliario(D1, p2.id)).toMatchObject({ ok: false, error: ErrorSeguimiento.ESTADO_NO_PERMITE });
  });
});

describe('seguimiento — ubicación en vivo con el celular quieto (prueba real, DEC-E95)', () => {
  // Telegram solo envía actualizaciones cuando el celular se mueve: vale el tiempo en vivo que eligió el domiciliario.
  it('con el tiempo en vivo vigente sale «en camino» aunque la última ubicación sea de hace 10 minutos; vencido, no', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C1, formaPagoId: pago.id });
    const p2 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D2, { cliente: C2, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true, vivoHasta: new Date('2026-12-01T11:00:00-05:00') });
    await ctx.servicio.recibirUbicacion(D2, { ...POS_D1, enVivo: true, vivoHasta: new Date('2026-12-01T10:05:00-05:00') });
    ctx.reloj.momento = new Date('2026-12-01T10:10:00-05:00');
    expect(await ctx.servicio.iniciarRecorrido(D1, p1.id, true)).toMatchObject({ ok: true });
    expect(await ctx.servicio.iniciarRecorrido(D2, p2.id, true)).toMatchObject({ ok: false, error: ErrorSeguimiento.UBICACION_REQUERIDA });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p2.id } })).estado).toBe('RECOGIDO');
  });

  it('si el domiciliario detiene la ubicación en vivo, la siguiente revisión registra la interrupción sin esperar 2 minutos', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', D1, { cliente: C1, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true, vivoHasta: new Date('2026-12-01T11:00:00-05:00') });
    expect(await ctx.servicio.revisarSenal()).toBe(0);
    // Al detenerla, Telegram envía una última edición sin «live_period».
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: false });
    expect(await ctx.servicio.revisarSenal()).toBe(1);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } })).estado).toBe('EN_CAMINO');
  });
});

describe('seguimiento — chats y señal (REQ-012)', () => {
  it('AC-057 y AC-073 / TC-155: a 1:59 no hay alerta; a los 2 minutos se registra, se avisa una vez y se puede entregar', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', D1, { cliente: C1, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    ctx.reloj.momento = new Date('2026-12-01T10:01:59-05:00');
    expect(await ctx.servicio.revisarSenal()).toBe(0);
    expect(ctx.notificador.mensajes.filter((m) => m.plantilla === 'senal_perdida')).toHaveLength(0);
    ctx.reloj.momento = new Date('2026-12-01T10:02:00-05:00');
    expect(await ctx.servicio.revisarSenal()).toBe(1);
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } })).toMatchObject({
      estado: 'EN_CAMINO', senalPerdidaEn: new Date('2026-12-01T10:02:00-05:00'), senalUltimaLat: POS_D1.lat, senalUltimaLng: POS_D1.lng,
      senalUltimaEn: new Date('2026-12-01T10:00:00-05:00'),
    });
    for (const staff of [n1.admin, E1]) {
      expect(ctx.notificador.para(staff)).toEqual([expect.objectContaining({ plantilla: 'senal_perdida', datos: expect.objectContaining({ pedido: p1.id.slice(0, 6).toUpperCase(), hora: '10:00' }) })]);
    }
    expect(ctx.notificador.para(D1).map((m) => m.plantilla)).toEqual(['reactivar_ubicacion']);
    ctx.reloj.momento = new Date('2026-12-01T10:03:00-05:00');
    expect(await ctx.servicio.revisarSenal()).toBe(0);
    expect(ctx.notificador.mensajes.filter((m) => m.plantilla === 'senal_perdida')).toHaveLength(2);
    expect(await ctx.servicio.marcarEntregado(D1, p1.id, { confirmado: true })).toMatchObject({ ok: true });
  });

  it('AC-058 / TC-156: al reactivar la ubicación se borra la interrupción, se actualizan los chats y se avisa al personal', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C1, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    await ctx.servicio.iniciarRecorrido(D1, p1.id, true);
    ctx.reloj.momento = new Date('2026-12-01T10:03:00-05:00');
    await ctx.servicio.revisarSenal();
    ctx.reloj.momento = new Date('2026-12-01T10:04:00-05:00');
    await ctx.servicio.recibirUbicacion(D1, { lat: 5.0695, lng: -75.512, enVivo: true });
    const p = await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } });
    expect(p).toMatchObject({ estado: 'EN_CAMINO', senalPerdidaEn: null });
    expect(ctx.ubicaciones.llamadas.filter((l) => l.accion === 'actualizar' && l.lat === 5.0695)).toHaveLength(3);
    expect(await ctx.servicio.seguimientoPedido(C1, p1.id)).toMatchObject({ ok: true, valor: { domiciliario: { lat: 5.0695, senalInterrumpida: false } } });
    expect(ctx.notificador.para(n1.admin).map((m) => m.plantilla)).toContain('senal_recuperada');
  });

  it('AC-069 / TC-157: la ubicación en vivo llega a cliente, administrador y empleado; se actualiza y se detiene al entregar', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C1, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    await ctx.servicio.iniciarRecorrido(D1, p1.id, true);
    expect(ctx.ubicaciones.chats('iniciar')).toEqual([n1.admin, E1, C1].sort());
    expect(ctx.ubicaciones.llamadas.filter((l) => l.accion === 'iniciar').every((l) => l.lat === POS_D1.lat && l.lng === POS_D1.lng)).toBe(true);
    await ctx.servicio.recibirUbicacion(D1, { lat: 5.0685, lng: -75.515, enVivo: true });
    await ctx.servicio.recibirUbicacion(D1, { lat: 5.069, lng: -75.513, enVivo: true });
    expect(ctx.ubicaciones.chats('actualizar')).toEqual([n1.admin, n1.admin, E1, E1, C1, C1].sort());
    await ctx.servicio.marcarEntregado(D1, p1.id, { confirmado: true });
    expect(ctx.ubicaciones.chats('detener')).toEqual([n1.admin, E1, C1].sort());
    const antes = ctx.ubicaciones.llamadas.length;
    await ctx.servicio.recibirUbicacion(D1, { lat: 5.07, lng: -75.511, enVivo: true });
    expect(ctx.ubicaciones.llamadas).toHaveLength(antes);
  });

  it('AC-070 / TC-158: con un consentimiento de ubicación anterior a v1 no sale hasta aceptar el texto vigente', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    await entorno.prisma.autorizacionDatos.updateMany({ where: { tipo: 'UBICACION_DOMICILIARIO', usuario: { telegramId: D1 } }, data: { version: 'v0' } });
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C1, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    const r = await ctx.servicio.iniciarRecorrido(D1, p1.id, true);
    expect(r).toMatchObject({ ok: false, error: ErrorSeguimiento.CONSENTIMIENTO_REQUERIDO });
    if (!r.ok) expect(r.mensaje).toMatch(/Uso de tu ubicación[\s\S]*mayor de 18 años/);
    expect((await ctx.servicio.aceptarConsentimientoUbicacion(D1, { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: 'v1' })).ok).toBe(true);
    const vigente = await entorno.prisma.autorizacionDatos.findFirstOrThrow({ where: { tipo: 'UBICACION_DOMICILIARIO', version: 'v1', usuario: { telegramId: D1 } } });
    expect(vigente.textoAceptado).toMatch(/Uso de tu ubicación/);
    expect(vigente.fechaAceptacion).toEqual(new Date('2026-12-01T10:00:00-05:00'));
    expect(await ctx.servicio.iniciarRecorrido(D1, p1.id, true)).toMatchObject({ ok: true });
  });

  it('AC-071 / TC-159: un pedido del negocio cuyo teléfono no es de un cliente solo avisa al personal', async () => {
    const { n1 } = await escenario(entorno.prisma);
    const p4 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { origen: 'REGISTRADO_NEGOCIO', telefono: '+573000000099' });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    expect(await ctx.servicio.iniciarRecorrido(D1, p4.id, true)).toMatchObject({ ok: true });
    await ctx.servicio.recibirUbicacion(D1, { lat: 5.0685, lng: -75.515, enVivo: true });
    expect(ctx.ubicaciones.chats('iniciar')).toEqual([n1.admin, E1].sort());
    expect(ctx.ubicaciones.chats('actualizar')).toEqual([n1.admin, E1].sort());
    for (const cliente of [C1, C2, C3]) expect(ctx.notificador.para(cliente)).toHaveLength(0);
  });

  it('AC-072 / TC-160: un pedido del negocio con el teléfono de un cliente de ese negocio le avisa como en un pedido del bot', async () => {
    const { n1 } = await escenario(entorno.prisma);
    const p5 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { origen: 'REGISTRADO_NEGOCIO', telefono: TEL_C1 });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    expect(await ctx.servicio.iniciarRecorrido(D1, p5.id, true)).toMatchObject({ ok: true });
    expect(ctx.ubicaciones.chats('iniciar')).toEqual([n1.admin, E1, C1].sort());
    expect(ctx.notificador.para(C1).map((m) => m.plantilla)).toEqual(['pedido_en_camino']);
    expect(ctx.notificador.para(C3)).toHaveLength(0);
  });

  it('SPEC-002 AC-024 / TC-166: con «ver estado» desactivado siguen el aviso «en camino» y el mapa del cliente', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    await entorno.prisma.configuracionNegocio.create({ data: { negocioId: n1.negocio.id, consultaEstadoActiva: false } });
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C1, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    await ctx.servicio.iniciarRecorrido(D1, p1.id, true);
    expect(ctx.notificador.para(C1).map((m) => m.plantilla)).toContain('pedido_en_camino');
    expect(ctx.ubicaciones.chats('iniciar')).toContain(C1);
    expect(await ctx.servicio.seguimientoPedido(C1, p1.id)).toMatchObject({ ok: true, valor: { domiciliario: { lat: POS_D1.lat } } });
  });

  it('Reglas críticas / TC-161: los logs no traen coordenadas ni datos del cliente; las alertas al personal tampoco', async () => {
    const { n1, pago } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECOGIDO', D1, { cliente: C1, formaPagoId: pago.id });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.recibirUbicacion(D1, { ...POS_D1, enVivo: true });
    await ctx.servicio.iniciarRecorrido(D1, p1.id, true);
    ctx.reloj.momento = new Date('2026-12-01T10:03:00-05:00');
    await ctx.servicio.revisarSenal();
    await ctx.servicio.recibirUbicacion(D1, { lat: 5.0695, lng: -75.512, enVivo: true });
    const logs = ctx.registro.lineas.join('\n');
    for (const valor of ['5.068', '-75.517', '5.0695', TEL_C1, C1, 'Cliente Uno']) expect(logs).not.toContain(valor);
    const alPersonal = JSON.stringify(ctx.notificador.mensajes.filter((m) => m.telegramId !== C1));
    for (const valor of [TEL_C1, C1, 'Cliente Uno', '5.068', '-75.517']) expect(alPersonal).not.toContain(valor);
  });
});
