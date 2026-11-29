/**
 * Pruebas rojas de «ver estado» (SPEC-004 REQ-013, incremento 3) y de su parámetro (SPEC-002 REQ-014).
 * Casos: qa/casos/TC-pedidos.md (TC-162 a TC-165), aprobados por Camila el 2026-11-28. PostgreSQL real; datos sintéticos.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { PedidosServicio } from '../pedidos.contrato';
import { ConfiguracionServicio, ErrorConfiguracion } from '../../configuracion/configuracion.contrato';

let entorno: Entorno;
const C1 = '900000031';
const E1 = '900000021';

function crear(prisma: PrismaClient) {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date('2026-12-01T10:00:00-05:00'));
  return {
    pedidos: new PedidosServicio(prisma, notificador, reloj, registro),
    configuracion: new ConfiguracionServicio(prisma, notificador, reloj, registro),
  };
}

async function escenario(prisma: PrismaClient, opciones: { activaN1?: boolean; activaN2?: boolean } = {}) {
  const n1 = await negocioActivo(prisma);
  const n2 = await negocioActivo(prisma, 'Negocio B', 'Manizales', '900000003');
  await prisma.configuracionNegocio.create({ data: { negocioId: n1.negocio.id, consultaEstadoActiva: opciones.activaN1 ?? true } });
  await prisma.configuracionNegocio.create({ data: { negocioId: n2.negocio.id, consultaEstadoActiva: opciones.activaN2 ?? false } });
  const u = await prisma.usuario.create({ data: { telegramId: C1, nombreCuenta: 'Cliente Uno' } });
  for (const n of [n1, n2]) await prisma.clienteNegocio.create({ data: { negocioId: n.negocio.id, usuarioId: u.id, telefonoVerificado: '+573000000031' } });
  const e = await prisma.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  await prisma.vinculacionPersonal.create({ data: { negocioId: n1.negocio.id, usuarioId: e.id, rol: 'EMPLEADO' } });
  const cat = await prisma.categoriaProducto.create({ data: { negocioId: n1.negocio.id, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  const arepa = await prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId: n1.negocio.id, categoriaId: cat.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
  return { n1, n2, arepa };
}

async function pedido(prisma: PrismaClient, negocioId: string, estado: 'RECIBIDO' | 'EN_PREPARACION' | 'EN_CAMINO' | 'ENTREGADO', productoId?: string, creadoEn = new Date('2026-12-01T09:00:00-05:00')) {
  const p = await prisma.pedido.create({ data: { negocioId, estado, clienteTelegramId: C1, total: 17000, creadoEn } });
  if (productoId) await prisma.detallePedido.create({ data: { pedidoId: p.id, productoId, nombreSnapshot: 'Arepa', precioSnapshot: 6000, cantidad: 2 } });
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

describe('pedidos — «ver estado» (SPEC-004 REQ-013)', () => {
  it('AC-022 / TC-162: con la consulta activa muestra el estado y el resumen del pedido', async () => {
    const { n1, arepa } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'EN_PREPARACION', arepa.id);
    const ctx = crear(entorno.prisma);
    expect(await ctx.pedidos.verEstado(C1)).toEqual({
      ok: true,
      valor: [{
        negocioId: n1.negocio.id, nombreComercial: 'Arepas de Prueba', consultaActiva: true,
        pedidos: [{ pedidoId: p1.id, numero: p1.id.slice(0, 6).toUpperCase(), estado: 'EN_PREPARACION', total: 17000, productos: [{ nombre: 'Arepa', cantidad: 2 }] }],
      }],
    });
  });

  it('AC-023 / TC-163: con la consulta inactiva informa que no está activa y no muestra el pedido', async () => {
    const { n1, arepa } = await escenario(entorno.prisma, { activaN1: false });
    await pedido(entorno.prisma, n1.negocio.id, 'RECIBIDO', arepa.id);
    const ctx = crear(entorno.prisma);
    expect(await ctx.pedidos.verEstado(C1)).toEqual({
      ok: true, valor: [{ negocioId: n1.negocio.id, nombreComercial: 'Arepas de Prueba', consultaActiva: false, pedidos: [] }],
    });
  });

  it('AC-025 / TC-164: lista todos los pedidos activos por negocio, sin los terminados; cada negocio aplica su opción', async () => {
    const { n1, n2, arepa } = await escenario(entorno.prisma);
    const p1 = await pedido(entorno.prisma, n1.negocio.id, 'RECIBIDO', arepa.id, new Date('2026-12-01T08:00:00-05:00'));
    const p2 = await pedido(entorno.prisma, n1.negocio.id, 'EN_CAMINO', arepa.id, new Date('2026-12-01T09:00:00-05:00'));
    await pedido(entorno.prisma, n1.negocio.id, 'ENTREGADO', arepa.id);
    await pedido(entorno.prisma, n2.negocio.id, 'RECIBIDO');
    const ctx = crear(entorno.prisma);
    const r = await ctx.pedidos.verEstado(C1);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valor.map((n) => [n.nombreComercial, n.consultaActiva])).toEqual([['Arepas de Prueba', true], ['Negocio B', false]]);
    expect(r.valor[0].pedidos.map((p) => [p.pedidoId, p.estado])).toEqual([[p1.id, 'RECIBIDO'], [p2.id, 'EN_CAMINO']]);
    expect(r.valor[1].pedidos).toEqual([]);
  });

  it('sin pedidos activos la respuesta viene vacía', async () => {
    await escenario(entorno.prisma);
    expect(await crear(entorno.prisma).pedidos.verEstado(C1)).toEqual({ ok: true, valor: [] });
  });
});

describe('configuracion — parámetro de «ver estado» (SPEC-002 REQ-014)', () => {
  it('AC-023 / TC-165: el administrador lo cambia con confirmación; el empleado no puede', async () => {
    const { n1, arepa } = await escenario(entorno.prisma);
    await pedido(entorno.prisma, n1.negocio.id, 'RECIBIDO', arepa.id);
    const ctx = crear(entorno.prisma);
    expect(await ctx.configuracion.configurarConsultaEstado(n1.admin, n1.negocio.id, false, { confirmado: false })).toMatchObject({ ok: false, error: ErrorConfiguracion.CONFIRMACION_REQUERIDA });
    expect((await entorno.prisma.configuracionNegocio.findUniqueOrThrow({ where: { negocioId: n1.negocio.id } })).consultaEstadoActiva).toBe(true);
    expect((await ctx.configuracion.configurarConsultaEstado(n1.admin, n1.negocio.id, false, { confirmado: true })).ok).toBe(true);
    expect((await entorno.prisma.configuracionNegocio.findUniqueOrThrow({ where: { negocioId: n1.negocio.id } })).consultaEstadoActiva).toBe(false);
    expect(await ctx.pedidos.verEstado(C1)).toMatchObject({ ok: true, valor: [{ negocioId: n1.negocio.id, consultaActiva: false, pedidos: [] }] });
    expect(await ctx.configuracion.configurarConsultaEstado(E1, n1.negocio.id, true, { confirmado: true })).toMatchObject({ ok: false, error: ErrorConfiguracion.SIN_PERMISO });
  });
});
