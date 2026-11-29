/**
 * Pruebas de S3 del incremento 6: unidades apartadas y descontadas por los pedidos (SPEC-003 AC-018 y AC-020, TC-222 y
 * TC-224; SPEC-004/REQ-025, TC-227 a TC-230; SPEC-006/REQ-026, TC-231 y TC-232; SPEC-009/REQ-027, TC-233 y TC-234).
 * PostgreSQL real (Testcontainers), datos sintéticos y oráculos aprobados por Camila el 2026-11-28.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { BorradorPedido, ErrorPedidos, PedidosServicio } from '../pedidos.contrato';
import { CatalogoServicio } from '../../catalogo/catalogo.contrato';
import { DespachoServicio } from '../../despacho/despacho.contrato';
import { SeguimientoServicio } from '../../seguimiento/seguimiento.contrato';
import { ConfiguracionServicio } from '../../configuracion/configuracion.contrato';
import { ErrorPedidosNegocio, PedidosNegocioServicio } from '../../pedidos-negocio/pedidos-negocio.contrato';
import { DUENO } from '../../identidad/pruebas/apoyo';

let entorno: Entorno;
const C1 = '900000031';
const C2 = '900000032';
const E1 = '900000021';
const D1 = '900000011';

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

function crear(prisma: PrismaClient) {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date('2026-12-01T10:00:00-05:00'));
  return {
    pedidos: new PedidosServicio(prisma, notificador, reloj, registro),
    catalogo: new CatalogoServicio(prisma, notificador, registro),
    despacho: new DespachoServicio(prisma, notificador, reloj, registro),
    seguimiento: new SeguimientoServicio(prisma, notificador, reloj, registro),
    configuracion: new ConfiguracionServicio(prisma, notificador, reloj, registro),
    negocio: new PedidosNegocioServicio(prisma, notificador, reloj, registro),
    reloj,
  };
}

async function escenario(p: PrismaClient, disponibles = { arepa: 3, jugo: 5 }) {
  const n = await negocioActivo(p);
  const negocioId = n.negocio.id;
  for (let dia = 0; dia < 7; dia++) await p.horarioAtencion.create({ data: { negocioId, diaSemana: dia, apertura: '08:00', cierre: '20:00' } });
  const zona = await p.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Centro', nombreNormalizado: 'centro', tarifaDomicilio: 5000 } });
  const efectivo = await p.formaPagoNegocio.create({ data: { negocioId, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: false } });
  const categoria = await p.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  const arepa = await p.producto.create({ data: { negocioId, categoriaId: categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000, cantidadDisponible: disponibles.arepa, cantidadRegistrada: true } });
  const jugo = await p.producto.create({ data: { negocioId, categoriaId: categoria.id, nombre: 'Jugo', nombreNormalizado: 'jugo', precio: 4000, cantidadDisponible: disponibles.jugo, cantidadRegistrada: true } });
  for (const [tg, tel] of [[C1, '+573000000031'], [C2, '+573000000032']]) {
    const u = await p.usuario.create({ data: { telegramId: tg, nombreCuenta: `Cliente ${tg}`, telefonoVerificado: tel } });
    await p.clienteNegocio.create({ data: { negocioId, usuarioId: u.id, telefonoVerificado: tel } });
  }
  const e = await p.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e.id, rol: 'EMPLEADO' } });
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO', disponible: true } });
  await p.autorizacionDatos.create({ data: { usuarioId: d.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version: 'v1', mayorEdadConfirmada: true } });
  return { n, negocioId, zona, efectivo, arepa, jugo };
}

type Escenario = Awaited<ReturnType<typeof escenario>>;

const borrador = (x: Escenario, items: { productoId: string; cantidad: number }[]): BorradorPedido => ({
  items, zonaId: x.zona.id, direccion: 'Calle 1 # 2-3', pin: { lat: 5.07, lng: -75.51 }, formaPagoId: x.efectivo.id,
});

const inventario = async (id: string) => {
  const p = await entorno.prisma.producto.findUniqueOrThrow({ where: { id } });
  return [p.cantidadDisponible, p.cantidadApartada];
};

async function enviar(ctx: ReturnType<typeof crear>, cliente: string, x: Escenario, items: { productoId: string; cantidad: number }[]) {
  return ctx.pedidos.enviarPedido(cliente, x.negocioId, borrador(x, items), { confirmado: true, confirmaDuplicado: true });
}

async function creado(ctx: ReturnType<typeof crear>, cliente: string, x: Escenario, items: { productoId: string; cantidad: number }[]) {
  const r = await enviar(ctx, cliente, x, items);
  if (!r.ok || r.valor.tipo !== 'CREADO') throw new Error(JSON.stringify(r));
  return r.valor.pedidoId;
}

describe('inventario — pedidos del cliente (SPEC-004 REQ-025)', () => {
  it('AC-029 / TC-227: el carrito no aparta; al enviar se apartan las unidades', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    expect(await ctx.pedidos.cotizar(C1, x.negocioId, [{ productoId: x.arepa.id, cantidad: 2 }], x.zona.id)).toMatchObject({ ok: true });
    expect(await inventario(x.arepa.id)).toEqual([3, 0]);
    expect(await ctx.pedidos.enviarPedido(C1, x.negocioId, borrador(x, [{ productoId: x.arepa.id, cantidad: 2 }]), { confirmado: false })).toMatchObject({ ok: true, valor: { tipo: 'REQUIERE_CONFIRMACION' } });
    expect(await inventario(x.arepa.id)).toEqual([3, 0]);
    await creado(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 2 }]);
    expect(await inventario(x.arepa.id)).toEqual([1, 2]);
    // Posible duplicado descartado (el mismo pedido otra vez, dentro de los 5 minutos): no se aparta nada.
    await creado(ctx, C1, x, [{ productoId: x.jugo.id, cantidad: 1 }]);
    expect(await inventario(x.jugo.id)).toEqual([4, 1]);
    expect(await ctx.pedidos.enviarPedido(C1, x.negocioId, borrador(x, [{ productoId: x.jugo.id, cantidad: 1 }]), { confirmado: true, confirmaDuplicado: false }))
      .toMatchObject({ ok: true, valor: { tipo: 'DESCARTADO' } });
    expect(await inventario(x.jugo.id)).toEqual([4, 1]);
  });

  it('AC-030 / TC-228: si no alcanzan no se crea el pedido, se informa cuántas quedan y no se aparta nada', async () => {
    const x = await escenario(entorno.prisma, { arepa: 1, jugo: 0 });
    const ctx = crear(entorno.prisma);
    const r = await enviar(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 2 }]);
    expect(r).toMatchObject({ ok: false, error: ErrorPedidos.INVENTARIO_INSUFICIENTE, mensaje: expect.stringContaining('queda 1') });
    expect(await enviar(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 1 }, { productoId: x.jugo.id, cantidad: 1 }]))
      .toMatchObject({ ok: false });
    expect(await inventario(x.arepa.id)).toEqual([1, 0]);
    expect(await entorno.prisma.pedido.count()).toBe(0);
    await creado(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 1 }]);
    expect(await inventario(x.arepa.id)).toEqual([0, 1]);
  });

  it('AC-018, AC-020 / TC-222, TC-224: en 0 se ve agotado y vuelve al subir la cantidad; no se cotiza más de lo que hay', async () => {
    const x = await escenario(entorno.prisma, { arepa: 1, jugo: 5 });
    const ctx = crear(entorno.prisma);
    expect(await ctx.pedidos.cotizar(C1, x.negocioId, [{ productoId: x.arepa.id, cantidad: 2 }], x.zona.id))
      .toMatchObject({ ok: false, error: ErrorPedidos.INVENTARIO_INSUFICIENTE });
    await creado(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 1 }]);
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: x.arepa.id } })).estado).toBe('ACTIVO');
    const vista = await ctx.catalogo.catalogoParaCliente(C2, x.negocioId, 'CHAT');
    expect(vista.ok && vista.valor.find((y) => y.productoId === x.arepa.id)?.disponible).toBe(false);
    expect(await enviar(ctx, C2, x, [{ productoId: x.arepa.id, cantidad: 1 }])).toMatchObject({ ok: false, error: ErrorPedidos.INVENTARIO_INSUFICIENTE });
    await ctx.catalogo.cambiarCantidad(E1, x.negocioId, x.arepa.id, 5, true);
    const otra = await ctx.catalogo.catalogoParaCliente(C2, x.negocioId, 'CHAT');
    expect(otra.ok && otra.valor.find((y) => y.productoId === x.arepa.id)).toMatchObject({ disponible: true, maximo: 5 });
  });

  it('AC-031 / TC-229: rechazo, cancelación del cliente o del negocio y cancelación por suscripción devuelven las unidades', async () => {
    const x = await escenario(entorno.prisma, { arepa: 10, jugo: 5 });
    const ctx = crear(entorno.prisma);
    const rechazado = await creado(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 2 }]);
    expect(await ctx.pedidos.rechazarPedido(E1, rechazado, true)).toMatchObject({ ok: true });
    expect(await inventario(x.arepa.id)).toEqual([10, 0]);
    for (const actor of [C1, E1]) {
      const id = await creado(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 2 }]);
      expect(await ctx.pedidos.cancelarPedido(actor, id, true)).toMatchObject({ ok: true });
      expect(await inventario(x.arepa.id)).toEqual([10, 0]);
    }
    const recogido = await creado(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 2 }]);
    await entorno.prisma.pedido.update({ where: { id: recogido }, data: { estado: 'RECOGIDO' } });
    expect(await ctx.pedidos.cancelarPedido(C1, recogido, true)).toMatchObject({ ok: false });
    expect(await inventario(x.arepa.id)).toEqual([8, 2]);
    await entorno.prisma.pedido.update({ where: { id: recogido }, data: { estado: 'ENTREGADO', inventario: 'DESCONTADO' } });
    await entorno.prisma.producto.update({ where: { id: x.arepa.id }, data: { cantidadApartada: 0 } });
    // Suscripción vencida: el dueño la marca y el pedido abierto se cancela solo.
    const abierto = await creado(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 2 }]);
    expect(await inventario(x.arepa.id)).toEqual([6, 2]);
    expect((await ctx.configuracion.confirmarVencimiento(DUENO.telegramId, x.negocioId, { confirmado: true })).ok).toBe(true);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: abierto } })).estado).toBe('CANCELADO');
    expect(await inventario(x.arepa.id)).toEqual([8, 0]);
  });

  it('CL-008 / TC-230: dos clientes por la última unidad: solo uno la consigue', async () => {
    for (let i = 0; i < 20; i++) {
      await limpiar(entorno.prisma);
      const x = await escenario(entorno.prisma, { arepa: 1, jugo: 0 });
      const ctx = crear(entorno.prisma);
      const [a, b] = await Promise.all([enviar(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 1 }]), enviar(ctx, C2, x, [{ productoId: x.arepa.id, cantidad: 1 }])]);
      const creados = [a, b].filter((r) => r.ok && r.valor.tipo === 'CREADO');
      expect(creados).toHaveLength(1);
      expect([a, b].filter((r) => !r.ok && r.error === ErrorPedidos.INVENTARIO_INSUFICIENTE)).toHaveLength(1);
      expect(await inventario(x.arepa.id)).toEqual([0, 1]);
      expect(await entorno.prisma.pedido.count()).toBe(1);
    }
  }, 120_000);
});

describe('inventario — entrega (SPEC-006 REQ-026)', () => {
  async function enCamino(ctx: ReturnType<typeof crear>, x: Escenario) {
    const id = await creado(ctx, C1, x, [{ productoId: x.arepa.id, cantidad: 2 }]);
    await ctx.pedidos.confirmarPedido(E1, id, true);
    await ctx.despacho.marcarListo(E1, id);
    const a = await ctx.despacho.asignar(E1, id, D1, true);
    if (!a.ok) throw new Error(JSON.stringify(a));
    await ctx.despacho.responderAsignacion(D1, a.valor.asignacionId, true);
    await ctx.despacho.marcarRecogido(D1, id, true);
    await ctx.seguimiento.recibirUbicacion(D1, { lat: 5.068, lng: -75.517, enVivo: true, vivoHasta: new Date('2026-12-01T11:00:00-05:00') });
    expect(await ctx.seguimiento.iniciarRecorrido(D1, id, true)).toMatchObject({ ok: true });
    return id;
  }

  it('AC-074 / TC-231: al entregar se descuentan las apartadas y las disponibles no cambian', async () => {
    const x = await escenario(entorno.prisma, { arepa: 7, jugo: 5 });
    const ctx = crear(entorno.prisma);
    const id = await enCamino(ctx, x);
    expect(await inventario(x.arepa.id)).toEqual([5, 2]);
    expect(await ctx.seguimiento.marcarEntregado(D1, id, { confirmado: true })).toMatchObject({ ok: true });
    expect(await inventario(x.arepa.id)).toEqual([5, 0]);
  });

  it('AC-075 / TC-232: con novedad también se descuentan y no vuelven a disponibles', async () => {
    const x = await escenario(entorno.prisma, { arepa: 7, jugo: 5 });
    const ctx = crear(entorno.prisma);
    const id = await enCamino(ctx, x);
    expect(await ctx.seguimiento.registrarNovedad(D1, id, { tipo: 'CLIENTE_AUSENTE' }, true)).toMatchObject({ ok: true });
    expect(await inventario(x.arepa.id)).toEqual([5, 0]);
  });
});

describe('inventario — pedidos del negocio (SPEC-009 REQ-027)', () => {
  it('AC-013 / TC-233: un pedido del negocio aparta; el valor libre no toca el inventario; si no alcanza se rechaza', async () => {
    const x = await escenario(entorno.prisma, { arepa: 2, jugo: 5 });
    const ctx = crear(entorno.prisma);
    const local = (cantidad: number) => ({
      tipo: 'LOCAL' as const, items: [{ productoId: x.arepa.id, cantidad }, { descripcion: 'Bolsa', valor: 500 }], formaPagoId: x.efectivo.id, autorizacionDatos: false,
    });
    expect(await ctx.negocio.registrar(E1, x.negocioId, local(2), { confirmado: true })).toMatchObject({ ok: true, valor: { tipo: 'CREADO' } });
    expect(await inventario(x.arepa.id)).toEqual([0, 2]);
    expect(await ctx.negocio.registrar(E1, x.negocioId, local(1), { confirmado: true })).toMatchObject({ ok: false, error: ErrorPedidosNegocio.INVENTARIO_INSUFICIENTE });
    expect(await entorno.prisma.pedido.count()).toBe(1);
  });

  it('AC-014 / TC-234: en el local se descuenta al entregar y vuelve al cancelar', async () => {
    const x = await escenario(entorno.prisma, { arepa: 5, jugo: 5 });
    const ctx = crear(entorno.prisma);
    const registrar = async () => {
      const r = await ctx.negocio.registrar(E1, x.negocioId, { tipo: 'LOCAL', items: [{ productoId: x.arepa.id, cantidad: 2 }], formaPagoId: x.efectivo.id, autorizacionDatos: false }, { confirmado: true });
      if (!r.ok || r.valor.tipo !== 'CREADO') throw new Error(JSON.stringify(r));
      return r.valor.pedidoId;
    };
    const entregado = await registrar();
    expect(await inventario(x.arepa.id)).toEqual([3, 2]);
    expect(await ctx.negocio.entregarEnLocal(E1, entregado, true)).toEqual({ ok: true });
    expect(await inventario(x.arepa.id)).toEqual([3, 0]);
    const cancelado = await registrar();
    expect(await ctx.pedidos.cancelarPedido(E1, cancelado, true)).toMatchObject({ ok: true });
    expect(await inventario(x.arepa.id)).toEqual([3, 0]);
  });
});
