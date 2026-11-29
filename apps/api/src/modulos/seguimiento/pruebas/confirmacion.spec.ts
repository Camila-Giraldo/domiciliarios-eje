/**
 * Pruebas de S3 del incremento 7: confirmación de recibido por el cliente (SPEC-006/REQ-028, TC-237 a TC-242 y TC-244;
 * SPEC-007/REQ-029, TC-243). PostgreSQL real (Testcontainers), datos sintéticos y oráculos aprobados por Camila el 2026-11-29.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { ErrorSeguimiento, PLAZO_CONFIRMACION_MS, SeguimientoServicio } from '../seguimiento.contrato';
import { ReportesServicio } from '../../reportes/reportes.contrato';
import { PedidosNegocioServicio } from '../../pedidos-negocio/pedidos-negocio.contrato';

let entorno: Entorno;
const E1 = '900000021';
const D1 = '900000011';
const C1 = '900000031';
const C2 = '900000032';
const TEL_C2 = '+573000000032';
const ENTREGA = new Date('2026-12-01T10:00:00-05:00');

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

function crear(prisma: PrismaClient, momento = ENTREGA) {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(momento);
  return {
    servicio: new SeguimientoServicio(prisma, notificador, reloj, registro),
    reportes: new ReportesServicio(prisma, reloj, registro),
    negocio: new PedidosNegocioServicio(prisma, notificador, reloj, registro),
    notificador, registro, reloj,
  };
}

async function escenario(p: PrismaClient) {
  const n1 = await negocioActivo(p);
  const negocioId = n1.negocio.id;
  const e = await p.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e.id, rol: 'EMPLEADO' } });
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO' } });
  for (const [tg, tel] of [[C1, '+573000000031'], [C2, TEL_C2]]) {
    const u = await p.usuario.create({ data: { telegramId: tg, nombreCuenta: `Cliente ${tg}`, telefonoVerificado: tel } });
    await p.clienteNegocio.create({ data: { negocioId, usuarioId: u.id, telefonoVerificado: tel } });
  }
  const efectivo = await p.formaPagoNegocio.create({ data: { negocioId, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: true } });
  const nequi = await p.formaPagoNegocio.create({ data: { negocioId, tipo: 'TRANSFERENCIA', nombre: 'Nequi', cobroAlEntregar: false } });
  return { n1, negocioId, efectivo, nequi };
}

type Escenario = Awaited<ReturnType<typeof escenario>>;

async function enCamino(p: PrismaClient, x: Escenario, datos: { cliente?: string | null; telefono?: string; formaPagoId?: string; origen?: string } = {}) {
  const pedido = await p.pedido.create({
    data: {
      negocioId: x.negocioId, estado: 'EN_CAMINO', clienteTelegramId: datos.cliente === undefined ? C1 : datos.cliente, telefonoContacto: datos.telefono ?? null,
      domiciliarioTelegramId: D1, total: 11000, formaPagoId: datos.formaPagoId ?? x.efectivo.id, origen: datos.origen ?? 'BOT_CLIENTE',
      direccionEntrega: 'Calle 1 # 2-3', puntoEntregaLat: 5.07, puntoEntregaLng: -75.51, creadoEn: new Date(ENTREGA.getTime() - 3_600_000),
    },
  });
  await p.asignacion.create({ data: { negocioId: x.negocioId, pedidoId: pedido.id, domiciliarioTelegramId: D1, asignadoPorTelegramId: E1, estado: 'ACEPTADA', expiraEn: new Date() } });
  return pedido;
}

const numero = (id: string) => id.slice(0, 6).toUpperCase();

describe('confirmación de recibido (SPEC-006 REQ-028)', () => {
  it('AC-076 / TC-237: al entregar, el cliente recibe el aviso con lo cobrado (o sin monto) y el pedido queda entregado', async () => {
    const x = await escenario(entorno.prisma);
    const conCobro = await enCamino(entorno.prisma, x);
    const sinCobro = await enCamino(entorno.prisma, x, { formaPagoId: x.nequi.id });
    const ctx = crear(entorno.prisma);
    expect(await ctx.servicio.marcarEntregado(D1, conCobro.id, { confirmado: true, cobrado: true })).toMatchObject({ ok: true });
    expect(await ctx.servicio.marcarEntregado(D1, sinCobro.id, { confirmado: true })).toMatchObject({ ok: true });
    const avisos = ctx.notificador.para(C1);
    expect(avisos.map((m) => m.plantilla)).toEqual(['confirmar_recibido', 'confirmar_recibido']);
    expect(avisos[0].datos).toMatchObject({ pedido: numero(conCobro.id), pedidoId: conCobro.id, cobrado: '$11.000' });
    expect(avisos[1].datos).toMatchObject({ pedido: numero(sinCobro.id), pedidoId: sinCobro.id, cobrado: '' });
    for (const id of [conCobro.id, sinCobro.id]) {
      expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).toMatchObject({
        estado: 'ENTREGADO', confirmacionSolicitadaA: C1, confirmacionSolicitadaEn: ENTREGA, confirmacionCliente: null,
      });
    }
  });

  it('AC-077, CL-013 / TC-238: «Sí, lo recibí» queda en la trazabilidad; una segunda respuesta no cambia nada', async () => {
    const x = await escenario(entorno.prisma);
    const p1 = await enCamino(entorno.prisma, x);
    const ctx = crear(entorno.prisma);
    await ctx.servicio.marcarEntregado(D1, p1.id, { confirmado: true, cobrado: true });
    ctx.reloj.momento = new Date('2026-12-01T10:30:00-05:00');
    expect(await ctx.servicio.responderRecibido(C1, p1.id, true)).toEqual({ ok: true });
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } })).toMatchObject({
      estado: 'ENTREGADO', confirmacionCliente: 'CONFIRMADO', confirmacionClienteEn: new Date('2026-12-01T10:30:00-05:00'),
    });
    expect(await entorno.prisma.trazabilidadEstadoPedido.findFirst({ where: { pedidoId: p1.id, motivo: 'confirmado por el cliente' } }))
      .toMatchObject({ actorTelegramId: C1, estadoNuevo: 'ENTREGADO' });
    const avisosAntes = ctx.notificador.mensajes.length;
    expect(await ctx.servicio.responderRecibido(C1, p1.id, false)).toMatchObject({ ok: false, error: ErrorSeguimiento.YA_RESPONDIDO });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } })).confirmacionCliente).toBe('CONFIRMADO');
    expect(ctx.notificador.mensajes.length).toBe(avisosAntes);
  });

  it('AC-078 / TC-239: «No lo recibí» registra el reclamo y avisa al negocio con pedido, domiciliario y hora', async () => {
    const x = await escenario(entorno.prisma);
    const p1 = await enCamino(entorno.prisma, x);
    const ctx = crear(entorno.prisma);
    await ctx.servicio.marcarEntregado(D1, p1.id, { confirmado: true, cobrado: true });
    ctx.reloj.momento = new Date('2026-12-01T10:30:00-05:00');
    expect(await ctx.servicio.responderRecibido(C1, p1.id, false)).toEqual({ ok: true });
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } })).toMatchObject({ estado: 'ENTREGADO', confirmacionCliente: 'NO_RECIBIDO' });
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p1.id, motivo: 'el cliente dice que no lo recibió' } })).toBe(1);
    for (const staff of [x.n1.admin, E1]) {
      expect(ctx.notificador.para(staff).filter((m) => m.plantilla === 'reclamo_no_recibido')).toEqual([
        expect.objectContaining({ datos: expect.objectContaining({ pedido: numero(p1.id), domiciliario: 'Domiciliario Uno', hora: '10:00' }) }),
      ]);
    }
  });

  it('AC-079 / TC-240: se responde hasta 24 horas exactas; un segundo después ya no', async () => {
    const x = await escenario(entorno.prisma);
    const a = await enCamino(entorno.prisma, x);
    const b = await enCamino(entorno.prisma, x);
    const ctx = crear(entorno.prisma);
    await ctx.servicio.marcarEntregado(D1, a.id, { confirmado: true, cobrado: true });
    await ctx.servicio.marcarEntregado(D1, b.id, { confirmado: true, cobrado: true });
    expect(PLAZO_CONFIRMACION_MS).toBe(24 * 3_600_000);
    ctx.reloj.momento = new Date(ENTREGA.getTime() + PLAZO_CONFIRMACION_MS);
    expect(await ctx.servicio.responderRecibido(C1, a.id, true)).toEqual({ ok: true });
    ctx.reloj.momento = new Date(ENTREGA.getTime() + PLAZO_CONFIRMACION_MS + 1000);
    expect(await ctx.servicio.responderRecibido(C1, b.id, true)).toMatchObject({ ok: false, error: ErrorSeguimiento.PLAZO_VENCIDO });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: b.id } })).confirmacionCliente).toBeNull();
  });

  it('AC-080 / TC-241: se pide al cliente del bot y al del teléfono coincidente; no sin coincidencia ni en el local', async () => {
    const x = await escenario(entorno.prisma);
    const delNegocio = await enCamino(entorno.prisma, x, { cliente: null, telefono: TEL_C2, origen: 'NEGOCIO' });
    const sinCuenta = await enCamino(entorno.prisma, x, { cliente: null, telefono: '+573000000099', origen: 'NEGOCIO' });
    const ctx = crear(entorno.prisma);
    await ctx.servicio.marcarEntregado(D1, delNegocio.id, { confirmado: true, cobrado: true });
    await ctx.servicio.marcarEntregado(D1, sinCuenta.id, { confirmado: true, cobrado: true });
    expect(ctx.notificador.para(C2).map((m) => m.plantilla)).toEqual(['confirmar_recibido']);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: sinCuenta.id } })).confirmacionSolicitadaA).toBeNull();
    expect(ctx.notificador.mensajes.filter((m) => m.plantilla === 'confirmar_recibido')).toHaveLength(1);
    // En el local lo entrega el empleado y no se pide confirmación.
    const local = await entorno.prisma.pedido.create({
      data: { negocioId: x.negocioId, estado: 'EN_PREPARACION', tipo: 'LOCAL', origen: 'NEGOCIO', telefonoContacto: TEL_C2, total: 6000, autorizacionDatosEn: ENTREGA },
    });
    expect(await ctx.negocio.entregarEnLocal(E1, local.id, true)).toEqual({ ok: true });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: local.id } })).confirmacionSolicitadaA).toBeNull();
    expect(ctx.notificador.mensajes.filter((m) => m.plantilla === 'confirmar_recibido')).toHaveLength(1);
  });

  it('TC-242: solo el cliente al que se le pidió puede responder', async () => {
    const x = await escenario(entorno.prisma);
    const p1 = await enCamino(entorno.prisma, x);
    const ctx = crear(entorno.prisma);
    await ctx.servicio.marcarEntregado(D1, p1.id, { confirmado: true, cobrado: true });
    for (const actor of [C2, D1, E1]) {
      expect(await ctx.servicio.responderRecibido(actor, p1.id, false)).toMatchObject({ ok: false, error: ErrorSeguimiento.SIN_PERMISO });
    }
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } })).confirmacionCliente).toBeNull();
  });

  it('TC-244: ni los registros ni el aviso al negocio exponen datos del cliente', async () => {
    const x = await escenario(entorno.prisma);
    const p1 = await enCamino(entorno.prisma, x);
    const ctx = crear(entorno.prisma);
    await ctx.servicio.marcarEntregado(D1, p1.id, { confirmado: true, cobrado: true });
    await ctx.servicio.responderRecibido(C1, p1.id, false);
    const logs = ctx.registro.lineas.join('\n');
    for (const sensible of ['+573000000031', 'Calle 1 # 2-3', C1]) expect(logs).not.toContain(sensible);
    const reclamos = ctx.notificador.mensajes.filter((m) => m.plantilla === 'reclamo_no_recibido').map((m) => JSON.stringify(m.datos)).join('\n');
    for (const sensible of ['+573000000031', 'Calle 1 # 2-3', C1]) expect(reclamos).not.toContain(sensible);
  });
});

describe('confirmación en historial y trazabilidad (SPEC-007 REQ-029)', () => {
  it('AC-018 / TC-243: confirmado, no recibido, sin confirmar y no aplica', async () => {
    const x = await escenario(entorno.prisma);
    const p = entorno.prisma;
    const ctx = crear(p);
    const si = await enCamino(p, x);
    const no = await enCamino(p, x);
    const nada = await enCamino(p, x);
    for (const y of [si, no, nada]) await ctx.servicio.marcarEntregado(D1, y.id, { confirmado: true, cobrado: true });
    ctx.reloj.momento = new Date('2026-12-01T10:30:00-05:00');
    await ctx.servicio.responderRecibido(C1, si.id, true);
    await ctx.servicio.responderRecibido(C1, no.id, false);
    // Entregado antes del cambio (sin solicitud de confirmación).
    const anterior = await p.pedido.create({ data: { negocioId: x.negocioId, estado: 'ENTREGADO', clienteTelegramId: C1, total: 5000, creadoEn: ENTREGA } });
    const h = await ctx.reportes.historial(E1, x.negocioId, { desde: '2026-12-01', hasta: '2026-12-01' });
    const fila = (id: string) => (h.ok ? h.valor.pedidos.find((f) => f.pedidoId === id) : undefined);
    expect(fila(si.id)).toMatchObject({ confirmacion: 'CONFIRMADO', confirmacionEn: new Date('2026-12-01T10:30:00-05:00') });
    expect(fila(no.id)).toMatchObject({ confirmacion: 'NO_RECIBIDO', confirmacionEn: new Date('2026-12-01T10:30:00-05:00') });
    expect(fila(nada.id)).toMatchObject({ confirmacion: 'SIN_CONFIRMAR', confirmacionEn: null });
    expect(fila(anterior.id)).toMatchObject({ confirmacion: 'NO_APLICA' });
    const t = await ctx.reportes.trazabilidad(E1, x.negocioId, no.id);
    expect(t.ok && t.valor).toMatchObject({ confirmacion: 'NO_RECIBIDO' });
    expect(t.ok && t.valor.eventos.at(-1)).toMatchObject({ motivo: 'el cliente dice que no lo recibió', responsable: `Cliente ${C1}` });
  });
});
