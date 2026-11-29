/**
 * Pruebas de S3 del incremento 5: historial, trazabilidad y reportes (SPEC-007/REQ-018 y REQ-019, TC-196 a TC-214).
 * PostgreSQL real (Testcontainers), datos sintéticos y oráculos aprobados por Camila el 2026-11-28.
 */
import { EstadoPedido, PrismaClient } from '@prisma/client';
import { DUENO, Entorno, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { CLIENTE_ANONIMIZADO, CLIENTE_SIN_CUENTA, ErrorReportes, ReportesServicio } from '../reportes.contrato';

let entorno: Entorno;
const E1 = '900000021';
const D1 = '900000011';
const C1 = '900000031';
const TEL_C1 = '+573000000031';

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

const HOY = '2026-12-05';
const hora = (fecha: string, hhmm: string) => new Date(`${fecha}T${hhmm}:00-05:00`);

function crear(prisma: PrismaClient, momento = `${HOY}T18:00:00-05:00`) {
  const registro = new RegistroEspia();
  return { servicio: new ReportesServicio(prisma, new RelojFijo(new Date(momento)), registro), registro };
}

async function escenario(p: PrismaClient) {
  const n1 = await negocioActivo(p);
  const n2 = await negocioActivo(p, 'Negocio B', 'Manizales', '900000003');
  const negocioId = n1.negocio.id;
  const e = await p.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e.id, rol: 'EMPLEADO' } });
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO' } });
  const c = await p.usuario.create({ data: { telegramId: C1, nombreCuenta: 'Cliente Uno', telefonoVerificado: TEL_C1 } });
  await p.clienteNegocio.create({ data: { negocioId, usuarioId: c.id, telefonoVerificado: TEL_C1 } });
  const centro = await p.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Centro', nombreNormalizado: 'centro', tarifaDomicilio: 5000 } });
  const norte = await p.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Norte', nombreNormalizado: 'norte', tarifaDomicilio: 7000 } });
  const cat = await p.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  const prod = (nombre: string, precio: number) =>
    p.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: cat.id, nombre, nombreNormalizado: nombre.toLowerCase(), precio } });
  const arepa = await prod('Arepa', 6000);
  const jugo = await prod('Jugo', 4000);
  const pan = await prod('Pan', 2000);
  return { n1, n2, negocioId, centro, norte, arepa, jugo, pan };
}

type Escenario = Awaited<ReturnType<typeof escenario>>;
interface Linea { productoId?: string; nombre: string; precio: number; cantidad: number }

/** Pedido sintético con su trazabilidad (un evento por estado recorrido) y sus líneas. */
async function pedido(
  p: PrismaClient,
  x: Escenario,
  datos: {
    estado: EstadoPedido; creadoEn: Date; origen?: 'BOT_CLIENTE' | 'NEGOCIO'; tipo?: 'DOMICILIO' | 'LOCAL'; zona?: { id: string; tarifaDomicilio: number } | null;
    cliente?: string | null; telefono?: string | null; domiciliario?: string | null; lineas?: Linea[]; negocioId?: string;
    eventos?: { estado: EstadoPedido; actor: string; fechaHora: Date; motivo?: string }[]; cobrado?: boolean;
  },
) {
  const lineas = datos.lineas ?? [{ productoId: x.arepa.id, nombre: 'Arepa', precio: 6000, cantidad: 1 }];
  const subtotal = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const zona = datos.tipo === 'LOCAL' ? null : datos.zona === undefined ? x.centro : datos.zona;
  const tarifa = zona?.tarifaDomicilio ?? 0;
  const ped = await p.pedido.create({
    data: {
      negocioId: datos.negocioId ?? x.negocioId, estado: datos.estado, origen: datos.origen ?? 'BOT_CLIENTE', tipo: datos.tipo ?? 'DOMICILIO',
      zonaId: zona?.id ?? null, tarifaDomicilio: tarifa, subtotalProductos: subtotal, total: subtotal + tarifa,
      clienteTelegramId: datos.cliente === undefined ? (datos.origen === 'NEGOCIO' ? null : C1) : datos.cliente,
      telefonoContacto: datos.telefono ?? null, direccionEntrega: zona ? 'Calle 1 # 2-3' : null, puntoEntregaLat: zona ? 5.07 : null, puntoEntregaLng: zona ? -75.51 : null,
      domiciliarioTelegramId: datos.domiciliario ?? null, creadoEn: datos.creadoEn, cobradoConfirmado: datos.cobrado ?? false,
    },
  });
  for (const l of lineas) {
    await p.detallePedido.create({ data: { pedidoId: ped.id, productoId: l.productoId ?? null, nombreSnapshot: l.nombre, precioSnapshot: l.precio, cantidad: l.cantidad } });
  }
  const eventos = datos.eventos ?? [{ estado: datos.estado, actor: E1, fechaHora: datos.creadoEn }];
  let anterior: EstadoPedido | null = null;
  for (const ev of eventos) {
    await p.trazabilidadEstadoPedido.create({ data: { pedidoId: ped.id, estadoAnterior: anterior, estadoNuevo: ev.estado, actorTelegramId: ev.actor, motivo: ev.motivo ?? null, fechaHora: ev.fechaHora } });
    anterior = ev.estado;
  }
  return ped;
}

const SENSIBLES = [TEL_C1, 'Calle 1 # 2-3', '5.07', C1];

describe('reportes — trazabilidad (SPEC-007 REQ-018)', () => {
  it('AC-001, CL-005 / TC-196: cronología completa con «recogido» y el nombre de cada responsable', async () => {
    const x = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, x, {
      estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), domiciliario: D1, eventos: [
        { estado: 'RECIBIDO', actor: C1, fechaHora: hora(HOY, '10:00') },
        { estado: 'EN_PREPARACION', actor: E1, fechaHora: hora(HOY, '10:02') },
        { estado: 'LISTO_PARA_RECOGER', actor: E1, fechaHora: hora(HOY, '10:15') },
        { estado: 'RECOGIDO', actor: D1, fechaHora: hora(HOY, '10:20') },
        { estado: 'EN_CAMINO', actor: D1, fechaHora: hora(HOY, '10:22') },
        { estado: 'ENTREGADO', actor: D1, fechaHora: hora(HOY, '10:40') },
      ],
    });
    const r = await crear(entorno.prisma).servicio.trazabilidad(E1, x.negocioId, p1.id);
    expect(r.ok && r.valor.eventos.map((e) => [e.estado, e.responsable, e.fechaHora.toISOString()])).toEqual([
      ['RECIBIDO', 'Cliente Uno', hora(HOY, '10:00').toISOString()],
      ['EN_PREPARACION', 'Empleado Prueba', hora(HOY, '10:02').toISOString()],
      ['LISTO_PARA_RECOGER', 'Empleado Prueba', hora(HOY, '10:15').toISOString()],
      ['RECOGIDO', 'Domiciliario Uno', hora(HOY, '10:20').toISOString()],
      ['EN_CAMINO', 'Domiciliario Uno', hora(HOY, '10:22').toISOString()],
      ['ENTREGADO', 'Domiciliario Uno', hora(HOY, '10:40').toISOString()],
    ]);
  });

  it('AC-002, RNF-002 / TC-197: muestra la novedad y el cobro sin datos sensibles del cliente', async () => {
    const x = await escenario(entorno.prisma);
    const p2 = await pedido(entorno.prisma, x, {
      estado: 'CON_NOVEDAD', creadoEn: hora(HOY, '11:00'), domiciliario: D1,
      eventos: [{ estado: 'EN_CAMINO', actor: D1, fechaHora: hora(HOY, '11:10') }, { estado: 'CON_NOVEDAD', actor: D1, fechaHora: hora(HOY, '11:30'), motivo: 'Cliente no estaba' }],
    });
    const p1 = await pedido(entorno.prisma, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), telefono: TEL_C1, cobrado: true });
    const { servicio } = crear(entorno.prisma);
    const t2 = await servicio.trazabilidad(E1, x.negocioId, p2.id);
    expect(t2.ok && t2.valor.eventos.at(-1)).toMatchObject({ estado: 'CON_NOVEDAD', motivo: 'Cliente no estaba' });
    const t1 = await servicio.trazabilidad(E1, x.negocioId, p1.id);
    expect(t1.ok && t1.valor.cobradoConfirmado).toBe(true);
    const h = await servicio.historial(E1, x.negocioId, {});
    for (const sensible of SENSIBLES) expect(JSON.stringify([t1, t2, h])).not.toContain(sensible);
  });

  it('AC-003 / TC-198: un pedido de otro negocio no se encuentra ni aparece en el historial', async () => {
    const x = await escenario(entorno.prisma);
    const ajeno = await pedido(entorno.prisma, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), negocioId: x.n2.negocio.id, zona: null, cliente: null });
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.trazabilidad(x.n1.admin, x.negocioId, ajeno.id)).toMatchObject({ ok: false, error: ErrorReportes.NO_ENCONTRADO });
    const h = await servicio.historial(x.n1.admin, x.negocioId, {});
    expect(h.ok && h.valor.pedidos.map((f) => f.pedidoId)).not.toContain(ajeno.id);
  });

  it('AC-004 / TC-199: el dueño de la plataforma no ve nada de los negocios', async () => {
    const x = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00') });
    const { servicio } = crear(entorno.prisma);
    for (const r of [
      await servicio.trazabilidad(DUENO.telegramId, x.negocioId, p1.id),
      await servicio.historial(DUENO.telegramId, x.negocioId, {}),
      await servicio.reportePorEstado(DUENO.telegramId, x.negocioId, {}),
      await servicio.reportePorZona(DUENO.telegramId, x.negocioId, {}),
      await servicio.reporteVentas(DUENO.telegramId, x.negocioId, {}),
    ]) expect(r).toMatchObject({ ok: false, error: ErrorReportes.SIN_PERMISO });
  });

  it('CL-003 / TC-205: cancelado por suscripción vencida muestra al dueño de la plataforma y el motivo', async () => {
    const x = await escenario(entorno.prisma);
    const p7 = await pedido(entorno.prisma, x, {
      estado: 'CANCELADO', creadoEn: hora(HOY, '09:00'),
      eventos: [{ estado: 'RECIBIDO', actor: C1, fechaHora: hora(HOY, '09:00') }, { estado: 'CANCELADO', actor: DUENO.telegramId, fechaHora: hora(HOY, '09:30'), motivo: 'suscripción vencida' }],
    });
    const r = await crear(entorno.prisma).servicio.trazabilidad(x.n1.admin, x.negocioId, p7.id);
    expect(r.ok && r.valor.eventos.at(-1)).toMatchObject({ estado: 'CANCELADO', responsable: 'Dueño de la plataforma', motivo: 'suscripción vencida' });
  });
});

describe('reportes — historial (SPEC-007 REQ-018)', () => {
  async function datos(x: Escenario) {
    const p = entorno.prisma;
    const p1 = await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), domiciliario: D1 });
    const p3 = await pedido(p, x, { estado: 'CANCELADO', creadoEn: hora(HOY, '11:00'), origen: 'NEGOCIO', zona: x.norte, telefono: '+573000000099', domiciliario: D1 });
    const p4 = await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '12:00'), origen: 'NEGOCIO', tipo: 'LOCAL' });
    const p5 = await pedido(p, x, { estado: 'EN_PREPARACION', creadoEn: hora('2026-12-04', '15:00') });
    return { p1, p3, p4, p5 };
  }

  it('AC-005, CL-001 / TC-200: filtros individuales y combinados; por defecto solo hoy', async () => {
    const x = await escenario(entorno.prisma);
    const { p1, p3, p4, p5 } = await datos(x);
    const { servicio } = crear(entorno.prisma);
    const ids = async (f: Parameters<ReportesServicio['historial']>[2]) => {
      const r = await servicio.historial(E1, x.negocioId, f);
      if (!r.ok) throw new Error(JSON.stringify(r));
      return r.valor.pedidos.map((y) => y.pedidoId).sort();
    };
    const orden = (...l: { id: string }[]) => l.map((y) => y.id).sort();
    expect(await ids({})).toEqual(orden(p1, p3, p4));
    expect(await ids({ desde: '2026-12-04', hasta: HOY })).toEqual(orden(p1, p3, p4, p5));
    expect(await ids({ estado: 'ENTREGADO' })).toEqual(orden(p1, p4));
    expect(await ids({ domiciliarioTelegramId: D1 })).toEqual(orden(p1, p3));
    expect(await ids({ zonaId: x.centro.id, desde: '2026-12-04' })).toEqual(orden(p1, p5));
    expect(await ids({ origen: 'BOT' })).toEqual(orden(p1));
    expect(await ids({ origen: 'NEGOCIO_DOMICILIO' })).toEqual(orden(p3));
    expect(await ids({ origen: 'NEGOCIO_LOCAL' })).toEqual(orden(p4));
    expect(await ids({ estado: 'ENTREGADO', origen: 'NEGOCIO_LOCAL' })).toEqual(orden(p4));
    expect(await ids({ desde: '2026-11-01', hasta: '2026-11-01' })).toEqual([]);
  });

  it('AC-006 / TC-201: sin papel activo de administrador o empleado se rechaza', async () => {
    const x = await escenario(entorno.prisma);
    const suspendido = await entorno.prisma.usuario.create({ data: { telegramId: '900000025', nombreCuenta: 'Suspendido' } });
    await entorno.prisma.vinculacionPersonal.create({ data: { negocioId: x.negocioId, usuarioId: suspendido.id, rol: 'EMPLEADO', estado: 'SUSPENDIDA' } });
    const p1 = await pedido(entorno.prisma, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00') });
    const { servicio } = crear(entorno.prisma);
    for (const actor of ['900000077', C1, D1, '900000025']) {
      expect(await servicio.historial(actor, x.negocioId, {})).toMatchObject({ ok: false, error: ErrorReportes.SIN_PERMISO });
      expect(await servicio.trazabilidad(actor, x.negocioId, p1.id)).toMatchObject({ ok: false, error: ErrorReportes.SIN_PERMISO });
    }
  });

  it('AC-014 / TC-202: nombre del cliente y zona; «Cliente sin cuenta» si no hay cliente del bot', async () => {
    const x = await escenario(entorno.prisma);
    const { p1, p3 } = await datos(x);
    const { servicio } = crear(entorno.prisma);
    const h = await servicio.historial(E1, x.negocioId, {});
    const fila = (id: string) => (h.ok ? h.valor.pedidos.find((f) => f.pedidoId === id) : undefined);
    expect(fila(p1.id)).toMatchObject({ cliente: 'Cliente Uno', zona: 'Centro', origen: 'BOT', domiciliario: 'Domiciliario Uno' });
    expect(fila(p3.id)).toMatchObject({ cliente: CLIENTE_SIN_CUENTA, zona: 'Norte', origen: 'NEGOCIO_DOMICILIO' });
    const t = await servicio.trazabilidad(E1, x.negocioId, p3.id);
    expect(t.ok && t.valor).toMatchObject({ cliente: CLIENTE_SIN_CUENTA, zona: 'Norte' });
    expect(JSON.stringify([h, t])).not.toContain('+573000000099');
    expect(CLIENTE_SIN_CUENTA).toBe('Cliente sin cuenta');
  });

  it('AC-016 / TC-203: un pedido anonimizado aparece sin cliente y sigue sumando', async () => {
    const x = await escenario(entorno.prisma);
    const p6 = await pedido(entorno.prisma, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), cliente: null });
    await entorno.prisma.pedido.update({ where: { id: p6.id }, data: { direccionEntrega: null, puntoEntregaLat: null, puntoEntregaLng: null } });
    const { servicio } = crear(entorno.prisma);
    const h = await servicio.historial(x.n1.admin, x.negocioId, {});
    expect(h.ok && h.valor.pedidos[0]).toMatchObject({ pedidoId: p6.id, cliente: CLIENTE_ANONIMIZADO, total: 11000 });
    expect(CLIENTE_ANONIMIZADO).toBe('Cliente anonimizado');
    const e = await servicio.reportePorEstado(x.n1.admin, x.negocioId, {});
    expect(e.ok && e.valor.porEstado.ENTREGADO).toBe(1);
    const z = await servicio.reportePorZona(x.n1.admin, x.negocioId, {});
    expect(z.ok && z.valor.zonas.find((y) => y.nombre === 'Centro')).toMatchObject({ entregados: 1, valorTarifas: 5000 });
    const v = await servicio.reporteVentas(x.n1.admin, x.negocioId, {});
    expect(v.ok && v.valor.productos).toEqual([expect.objectContaining({ nombre: 'Arepa', unidades: 1, valor: 6000 })]);
  });

  it('AC-017, CL-006 / TC-204: rango invertido, de más de 366 días o con fecha mal escrita se rechaza', async () => {
    const x = await escenario(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const rangos: [string, string, boolean][] = [
      ['2026-12-10', '2026-12-01', false],
      [HOY, HOY, true],
      ['2025-12-05', HOY, true],
      ['2025-12-04', HOY, false],
      ['2026-13-01', HOY, false],
    ];
    for (const [desde, hasta, valido] of rangos) {
      for (const r of [await servicio.historial(x.n1.admin, x.negocioId, { desde, hasta }), await servicio.reportePorEstado(x.n1.admin, x.negocioId, { desde, hasta })]) {
        if (valido) expect(r.ok).toBe(true);
        else expect(r).toMatchObject({ ok: false, error: ErrorReportes.RANGO_INVALIDO });
      }
    }
  });
});

describe('reportes — reportes del administrador (SPEC-007 REQ-019)', () => {
  it('AC-007 / TC-206: por estado con total y desglose diario; el pedido cuenta el día en que se creó', async () => {
    const x = await escenario(entorno.prisma);
    const p = entorno.prisma;
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora('2026-12-03', '20:00') });
    await pedido(p, x, { estado: 'CANCELADO', creadoEn: hora('2026-12-04', '09:00') });
    await pedido(p, x, { estado: 'RECHAZADO', creadoEn: hora('2026-12-04', '23:50') });
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '00:10') });
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), origen: 'NEGOCIO', tipo: 'LOCAL' });
    await pedido(p, x, { estado: 'CON_NOVEDAD', creadoEn: hora(HOY, '11:00') });
    await pedido(p, x, { estado: 'EN_PREPARACION', creadoEn: hora(HOY, '12:00'), origen: 'NEGOCIO', telefono: '+573000000099' });
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.reportePorEstado(x.n1.admin, x.negocioId, {})).toEqual({
      ok: true, valor: { desde: HOY, hasta: HOY, total: 4, porEstado: { ENTREGADO: 2, CON_NOVEDAD: 1, EN_PREPARACION: 1 } },
    });
    expect(await servicio.reportePorEstado(x.n1.admin, x.negocioId, { desde: '2026-12-03', hasta: HOY })).toEqual({
      ok: true, valor: {
        desde: '2026-12-03', hasta: HOY, total: 7, porEstado: { ENTREGADO: 3, CANCELADO: 1, RECHAZADO: 1, CON_NOVEDAD: 1, EN_PREPARACION: 1 },
        porDia: [
          { fecha: '2026-12-03', total: 1, porEstado: { ENTREGADO: 1 } },
          { fecha: '2026-12-04', total: 2, porEstado: { CANCELADO: 1, RECHAZADO: 1 } },
          { fecha: HOY, total: 4, porEstado: { ENTREGADO: 2, CON_NOVEDAD: 1, EN_PREPARACION: 1 } },
        ],
      },
    });
  });

  it('AC-008 / TC-207: por zona solo pedidos a domicilio; las tarifas suman solo los entregados', async () => {
    const x = await escenario(entorno.prisma);
    const p = entorno.prisma;
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00') });
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '11:00'), origen: 'NEGOCIO', telefono: '+573000000099' });
    await pedido(p, x, { estado: 'CANCELADO', creadoEn: hora(HOY, '12:00') });
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '13:00'), zona: x.norte });
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '14:00'), origen: 'NEGOCIO', tipo: 'LOCAL' });
    const r = await crear(entorno.prisma).servicio.reportePorZona(x.n1.admin, x.negocioId, {});
    expect(r.ok && r.valor.zonas).toEqual([
      { zonaId: x.centro.id, nombre: 'Centro', entregados: 2, valorTarifas: 10000, otrosEstados: { CANCELADO: 1 } },
      { zonaId: x.norte.id, nombre: 'Norte', entregados: 1, valorTarifas: 7000, otrosEstados: {} },
    ]);
  });

  it('AC-009 / TC-208: cancelados, rechazados y con novedad no suman valor y se cuentan aparte', async () => {
    const x = await escenario(entorno.prisma);
    const p = entorno.prisma;
    for (const estado of ['ENTREGADO', 'CANCELADO', 'RECHAZADO', 'CON_NOVEDAD'] as EstadoPedido[]) await pedido(p, x, { estado, creadoEn: hora(HOY, '10:00') });
    const { servicio } = crear(entorno.prisma);
    const z = await servicio.reportePorZona(x.n1.admin, x.negocioId, {});
    expect(z.ok && z.valor.zonas).toEqual([
      { zonaId: x.centro.id, nombre: 'Centro', entregados: 1, valorTarifas: 5000, otrosEstados: { CANCELADO: 1, RECHAZADO: 1, CON_NOVEDAD: 1 } },
    ]);
    const v = await servicio.reporteVentas(x.n1.admin, x.negocioId, {});
    expect(v.ok && v.valor).toMatchObject({
      productos: [{ productoId: x.arepa.id, nombre: 'Arepa', unidades: 1, valor: 6000, desactivado: false }],
      totalUnidades: 1, noEntregados: { CANCELADO: 1, RECHAZADO: 1, CON_NOVEDAD: 1 },
    });
  });

  it('AC-010, AC-013 / TC-209: solo el administrador del negocio ve los reportes', async () => {
    const x = await escenario(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    for (const actor of [E1, D1, C1, DUENO.telegramId, x.n2.admin]) {
      for (const r of [
        await servicio.reportePorEstado(actor, x.negocioId, {}),
        await servicio.reportePorZona(actor, x.negocioId, {}),
        await servicio.reporteVentas(actor, x.negocioId, {}),
      ]) expect(r).toMatchObject({ ok: false, error: ErrorReportes.SIN_PERMISO });
    }
    expect((await servicio.reporteVentas(x.n1.admin, x.negocioId, {})).ok).toBe(true);
  });

  it('AC-011 / TC-210: ventas del catálogo del bot y del negocio; los valores libres no cuentan', async () => {
    const x = await escenario(entorno.prisma);
    const p = entorno.prisma;
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), lineas: [{ productoId: x.arepa.id, nombre: 'Arepa', precio: 6000, cantidad: 3 }] });
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '11:00'), origen: 'NEGOCIO', tipo: 'LOCAL', lineas: [{ productoId: x.jugo.id, nombre: 'Jugo', precio: 4000, cantidad: 2 }] });
    await pedido(p, x, {
      estado: 'ENTREGADO', creadoEn: hora(HOY, '12:00'), origen: 'NEGOCIO', telefono: '+573000000099',
      lineas: [{ productoId: x.arepa.id, nombre: 'Arepa', precio: 6000, cantidad: 1 }, { nombre: 'Empaque especial', precio: 3000, cantidad: 1 }],
    });
    await pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '13:00'), origen: 'NEGOCIO', tipo: 'LOCAL', lineas: [{ nombre: 'Mercado', precio: 10000, cantidad: 1 }] });
    const r = await crear(entorno.prisma).servicio.reporteVentas(x.n1.admin, x.negocioId, {});
    expect(r.ok && r.valor.productos).toEqual([
      { productoId: x.arepa.id, nombre: 'Arepa', unidades: 4, valor: 24000, desactivado: false },
      { productoId: x.jugo.id, nombre: 'Jugo', unidades: 2, valor: 8000, desactivado: false },
    ]);
    expect(r.ok && r.valor.totalUnidades).toBe(6);
  });

  it('AC-015, CL-002 / TC-211: a igual cantidad manda el valor y luego el nombre', async () => {
    const x = await escenario(entorno.prisma);
    const p = entorno.prisma;
    const cat = await p.categoriaProducto.findFirstOrThrow({ where: { negocioId: x.negocioId } });
    const nuevo = (nombre: string, precio: number) => p.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId: x.negocioId, categoriaId: cat.id, nombre, nombreNormalizado: nombre.toLowerCase(), precio } });
    const bandeja = await nuevo('Bandeja', 5000);
    const almuerzo = await nuevo('Almuerzo', 5000);
    const te = await nuevo('Té', 1000);
    const vender = (prod: { id: string; nombre: string; precio: number }, cantidad: number) =>
      pedido(p, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), lineas: [{ productoId: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad }] });
    await vender(x.arepa, 10);
    await vender(x.jugo, 10);
    await vender(bandeja, 10);
    await vender(almuerzo, 10);
    await vender(te, 12);
    const r = await crear(entorno.prisma).servicio.reporteVentas(x.n1.admin, x.negocioId, {});
    expect(r.ok && r.valor.productos.map((y) => y.nombre)).toEqual(['Té', 'Arepa', 'Almuerzo', 'Bandeja', 'Jugo']);
  });

  it('AC-012 / TC-212: un producto desactivado aparece con sus ventas y marcado', async () => {
    const x = await escenario(entorno.prisma);
    await pedido(entorno.prisma, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), lineas: [{ productoId: x.pan.id, nombre: 'Pan', precio: 2000, cantidad: 2 }] });
    await entorno.prisma.producto.update({ where: { id: x.pan.id }, data: { estado: 'DESACTIVADO' } });
    const r = await crear(entorno.prisma).servicio.reporteVentas(x.n1.admin, x.negocioId, {});
    expect(r.ok && r.valor.productos).toEqual([{ productoId: x.pan.id, nombre: 'Pan', unidades: 2, valor: 4000, desactivado: true }]);
  });

  it('CL-004 / TC-213: solo valores libres deja la lista vacía con el aviso', async () => {
    const x = await escenario(entorno.prisma);
    await pedido(entorno.prisma, x, { estado: 'ENTREGADO', creadoEn: hora(HOY, '10:00'), origen: 'NEGOCIO', tipo: 'LOCAL', lineas: [{ nombre: 'Mercado', precio: 10000, cantidad: 1 }] });
    const r = await crear(entorno.prisma).servicio.reporteVentas(x.n1.admin, x.negocioId, {});
    expect(r.ok && r.valor).toMatchObject({ productos: [], totalUnidades: 0, aviso: expect.stringMatching(/no hubo ventas de productos del catálogo/i) });
  });

  it('CL-001 / TC-214: sin pedidos los tres reportes responden en cero', async () => {
    const x = await escenario(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.reportePorEstado(x.n1.admin, x.negocioId, {})).toEqual({ ok: true, valor: { desde: HOY, hasta: HOY, total: 0, porEstado: {} } });
    expect(await servicio.reportePorZona(x.n1.admin, x.negocioId, {})).toEqual({ ok: true, valor: { desde: HOY, hasta: HOY, zonas: [] } });
    const v = await servicio.reporteVentas(x.n1.admin, x.negocioId, {});
    expect(v.ok && v.valor).toMatchObject({ productos: [], totalUnidades: 0, noEntregados: {} });
  });

  it('opciones de los filtros: zonas del negocio y domiciliarios que tuvo', async () => {
    const x = await escenario(entorno.prisma);
    const r = await crear(entorno.prisma).servicio.opcionesFiltro(E1, x.negocioId);
    expect(r.ok && r.valor.zonas.map((z) => z.nombre)).toEqual(['Centro', 'Norte']);
    expect(r.ok && r.valor.domiciliarios).toEqual([{ telegramId: D1, nombre: 'Domiciliario Uno' }]);
    expect(await crear(entorno.prisma).servicio.opcionesFiltro(D1, x.negocioId)).toMatchObject({ ok: false, error: ErrorReportes.SIN_PERMISO });
  });
});
