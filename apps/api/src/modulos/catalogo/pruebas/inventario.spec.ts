/**
 * Pruebas de S3 del incremento 6: cantidad de unidades por producto en el catálogo (SPEC-003/REQ-024: TC-220, TC-221,
 * TC-223, TC-225, TC-226). PostgreSQL real (Testcontainers), datos sintéticos y oráculos aprobados por Camila el 2026-11-28.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { CANTIDAD_MAXIMA, CatalogoServicio, ErrorCatalogo } from '../catalogo.contrato';

let entorno: Entorno;
const E1 = '900000021';
const D1 = '900000011';
const C1 = '900000031';
const E2 = '900000022';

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
  return new CatalogoServicio(prisma, new NotificadorEspia(), new RegistroEspia());
}

async function escenario(p: PrismaClient) {
  const n1 = await negocioActivo(p);
  const n2 = await negocioActivo(p, 'Negocio B', 'Manizales', '900000003');
  const negocioId = n1.negocio.id;
  const vincular = async (tg: string, negocio: string, rol: 'EMPLEADO' | 'DOMICILIARIO') => {
    const u = await p.usuario.create({ data: { telegramId: tg, nombreCuenta: `Persona ${tg}` } });
    await p.vinculacionPersonal.create({ data: { negocioId: negocio, usuarioId: u.id, rol } });
  };
  await vincular(E1, negocioId, 'EMPLEADO');
  await vincular(D1, negocioId, 'DOMICILIARIO');
  await vincular(E2, n2.negocio.id, 'EMPLEADO');
  const c = await p.usuario.create({ data: { telegramId: C1, nombreCuenta: 'Cliente Uno' } });
  await p.clienteNegocio.create({ data: { negocioId, usuarioId: c.id, telefonoVerificado: '+573000000031' } });
  const categoria = await p.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  return { n1, negocioId, categoria };
}

const sinCantidad = (x: { categoria: { id: string } }) => ({ categoriaId: x.categoria.id, nombre: 'Arepa', precio: 6000 }) as never;

describe('catálogo — cantidad por producto (SPEC-003 REQ-024)', () => {
  it('AC-016 / TC-220: la cantidad es obligatoria; con 10 queda activo con 10 disponibles y 0 apartadas', async () => {
    const x = await escenario(entorno.prisma);
    const servicio = crear(entorno.prisma);
    for (const canal of ['CHAT', 'MINIAPP'] as const) {
      expect(await servicio.registrarProducto(E1, x.negocioId, sinCantidad(x), canal)).toMatchObject({ ok: false, error: ErrorCatalogo.CANTIDAD_INVALIDA });
    }
    expect(await entorno.prisma.producto.count()).toBe(0);
    const r = await servicio.registrarProducto(E1, x.negocioId, { categoriaId: x.categoria.id, nombre: 'Arepa', precio: 6000, cantidad: 10 }, 'CHAT');
    if (!r.ok) throw new Error(JSON.stringify(r));
    expect(await entorno.prisma.producto.findUniqueOrThrow({ where: { id: r.valor.productoId } })).toMatchObject({
      estado: 'ACTIVO', cantidadDisponible: 10, cantidadApartada: 0, cantidadRegistrada: true,
    });
    const vista = await servicio.catalogoParaPersonal(E1, x.negocioId, 'CHAT');
    expect(vista.ok && vista.valor[0]).toMatchObject({ cantidadDisponible: 10, cantidadApartada: 0, cantidadRegistrada: true });
  });

  it('AC-017 / TC-221: cambiar la cantidad pide confirmación, no toca las apartadas y respeta los límites', async () => {
    const x = await escenario(entorno.prisma);
    const arepa = await entorno.prisma.producto.create({
      data: { negocioId: x.negocioId, categoriaId: x.categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000, cantidadDisponible: 10, cantidadApartada: 2, cantidadRegistrada: true },
    });
    const servicio = crear(entorno.prisma);
    expect(await servicio.cambiarCantidad(E1, x.negocioId, arepa.id, 15, false)).toEqual({
      ok: true, valor: { requiereConfirmacion: true, resumen: { cantidadActual: 10, cantidadNueva: 15, apartadas: 2 } },
    });
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: arepa.id } })).cantidadDisponible).toBe(10);
    for (const [cantidad, disponible] of [[15, 15], [0, 0], [CANTIDAD_MAXIMA, CANTIDAD_MAXIMA]] as const) {
      expect(await servicio.cambiarCantidad(E1, x.negocioId, arepa.id, cantidad, true)).toEqual({ ok: true, valor: { requiereConfirmacion: false, aplicado: true } });
      expect(await entorno.prisma.producto.findUniqueOrThrow({ where: { id: arepa.id } })).toMatchObject({ cantidadDisponible: disponible, cantidadApartada: 2 });
    }
    expect(CANTIDAD_MAXIMA).toBe(100000);
    for (const mala of [CANTIDAD_MAXIMA + 1, -1, 2.5, Number.NaN]) {
      expect(await servicio.cambiarCantidad(E1, x.negocioId, arepa.id, mala, true)).toMatchObject({ ok: false, error: ErrorCatalogo.CANTIDAD_INVALIDA });
      expect(await servicio.registrarProducto(E1, x.negocioId, { categoriaId: x.categoria.id, nombre: `Otro ${mala}`, precio: 1, cantidad: mala }, 'CHAT'))
        .toMatchObject({ ok: false, error: ErrorCatalogo.CANTIDAD_INVALIDA });
    }
  });

  it('AC-019 / TC-223: lo que ve el cliente según el estado y las disponibles', async () => {
    const x = await escenario(entorno.prisma);
    const p = entorno.prisma;
    const producto = (nombre: string, estado: 'ACTIVO' | 'AGOTADO' | 'DESACTIVADO', disponibles: number) =>
      p.producto.create({ data: { negocioId: x.negocioId, categoriaId: x.categoria.id, nombre, nombreNormalizado: nombre.toLowerCase(), precio: 1000, estado, cantidadDisponible: disponibles, cantidadRegistrada: true } });
    await producto('Con unidades', 'ACTIVO', 5);
    await producto('Sin unidades', 'ACTIVO', 0);
    await producto('Agotado a mano', 'AGOTADO', 5);
    await producto('Desactivado', 'DESACTIVADO', 5);
    const r = await crear(p).catalogoParaCliente(C1, x.negocioId, 'CHAT');
    expect(r.ok && r.valor.map((y) => [y.nombre, y.disponible, y.maximo])).toEqual([
      ['Agotado a mano', false, undefined],
      ['Con unidades', true, 5],
      ['Sin unidades', false, undefined],
    ]);
  });

  it('AC-021 / TC-225: los productos sin cantidad registrada quedan en 0 y se señalan al personal', async () => {
    const x = await escenario(entorno.prisma);
    const p = entorno.prisma;
    // Productos como los que existían antes del inventario: sin cantidad registrada.
    const arepa = await p.producto.create({ data: { negocioId: x.negocioId, categoriaId: x.categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
    const jugo = await p.producto.create({ data: { negocioId: x.negocioId, categoriaId: x.categoria.id, nombre: 'Jugo', nombreNormalizado: 'jugo', precio: 4000 } });
    const servicio = crear(p);
    const cliente = await servicio.catalogoParaCliente(C1, x.negocioId, 'CHAT');
    expect(cliente.ok && cliente.valor.map((y) => y.disponible)).toEqual([false, false]);
    const antes = await servicio.catalogoParaPersonal(E1, x.negocioId, 'CHAT');
    expect(antes.ok && antes.valor.map((y) => [y.nombre, y.cantidadDisponible, y.cantidadRegistrada])).toEqual([['Arepa', 0, false], ['Jugo', 0, false]]);
    await servicio.cambiarCantidad(E1, x.negocioId, jugo.id, 0, true);
    const despues = await servicio.catalogoParaPersonal(E1, x.negocioId, 'CHAT');
    expect(despues.ok && despues.valor.filter((y) => !y.cantidadRegistrada).map((y) => y.productoId)).toEqual([arepa.id]);
  });

  it('TC-226: solo el personal del negocio cambia la cantidad; el cliente no ve las cifras', async () => {
    const x = await escenario(entorno.prisma);
    const arepa = await entorno.prisma.producto.create({
      data: { negocioId: x.negocioId, categoriaId: x.categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000, cantidadDisponible: 10, cantidadApartada: 2, cantidadRegistrada: true },
    });
    const servicio = crear(entorno.prisma);
    for (const actor of [C1, D1, E2]) {
      expect(await servicio.cambiarCantidad(actor, x.negocioId, arepa.id, 50, true)).toMatchObject({ ok: false, error: ErrorCatalogo.SIN_PERMISO });
    }
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: arepa.id } })).cantidadDisponible).toBe(10);
    const cliente = await servicio.catalogoParaCliente(C1, x.negocioId, 'CHAT');
    expect(JSON.stringify(cliente)).not.toMatch(/cantidadDisponible|cantidadApartada/);
    expect(await servicio.cambiarCantidad(x.n1.admin, x.negocioId, arepa.id, 50, true)).toMatchObject({ ok: true });
  });
});
