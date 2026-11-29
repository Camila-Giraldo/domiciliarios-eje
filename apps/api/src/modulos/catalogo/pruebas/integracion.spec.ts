/**
 * Pruebas rojas del módulo catalogo (SPEC-003 v1.2, incremento 1). Casos: qa/casos/TC-catalogo.md.
 * PostgreSQL real (Testcontainers); oráculos definitivos de la SPEC aprobada.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, SENSIBLES, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { CatalogoServicio, ErrorCatalogo } from '../catalogo.contrato';

let entorno: Entorno;

function crear(prisma: PrismaClient) {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  return { servicio: new CatalogoServicio(prisma, notificador, registro), notificador, registro };
}

async function usuarioCon(prisma: PrismaClient, negocioId: string, telegramId: string, rol: 'EMPLEADO' | 'DOMICILIARIO' | 'CLIENTE') {
  const u = await prisma.usuario.create({ data: { telegramId, nombreCuenta: `${rol} Prueba` } });
  if (rol === 'CLIENTE') {
    await prisma.clienteNegocio.create({ data: { negocioId, usuarioId: u.id, telefonoVerificado: '+573000000031' } });
  } else {
    await prisma.vinculacionPersonal.create({ data: { negocioId, usuarioId: u.id, rol } });
  }
  return telegramId;
}

/** Negocio con categoría y un producto activo creados por la base (precondición). */
async function conProducto(prisma: PrismaClient, nombre = 'Producto Prueba') {
  const n = await negocioActivo(prisma);
  const categoria = await prisma.categoriaProducto.create({ data: { negocioId: n.negocio.id, nombre: 'Categoría Prueba', nombreNormalizado: 'categoría prueba' } });
  const producto = await prisma.producto.create({
    data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId: n.negocio.id, categoriaId: categoria.id, nombre, nombreNormalizado: nombre.toLowerCase(), precio: 5000 },
  });
  return { n, categoria, producto };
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

describe('catalogo — gestión (REQ-005)', () => {
  it('AC-001 / TC-052: registra el producto con nombre y precio en su categoría como activo', async () => {
    const { n, categoria } = await conProducto(entorno.prisma);
    const empleado = await usuarioCon(entorno.prisma, n.negocio.id, '900000021', 'EMPLEADO');
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.registrarProducto(empleado, n.negocio.id, { cantidad: 10, categoriaId: categoria.id, nombre: 'Empanada', precio: 2500, descripcion: 'De pipián' }, 'CHAT');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(await entorno.prisma.producto.findUniqueOrThrow({ where: { id: r.valor.productoId } })).toMatchObject({
      nombre: 'Empanada', precio: 2500, categoriaId: categoria.id, estado: 'ACTIVO',
    });
  });

  it('AC-002 / TC-053: al cambiar el precio pide confirmación con el precio actual y el nuevo', async () => {
    const { n, producto } = await conProducto(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.modificarPrecio(n.admin, n.negocio.id, producto.id, 6000, false);
    expect(r).toEqual({ ok: true, valor: { requiereConfirmacion: true, resumen: { precioActual: 5000, precioNuevo: 6000 } } });
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: producto.id } })).precio).toBe(5000);
  });

  it('AC-003 / TC-054: confirmado, el precio se actualiza y se confirma al usuario', async () => {
    const { n, producto } = await conProducto(entorno.prisma);
    const { servicio, notificador } = crear(entorno.prisma);
    const r = await servicio.modificarPrecio(n.admin, n.negocio.id, producto.id, 6000, true);
    expect(r).toEqual({ ok: true, valor: { requiereConfirmacion: false, aplicado: true } });
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: producto.id } })).precio).toBe(6000);
    expect(notificador.para(n.admin).length).toBeGreaterThan(0);
  });

  it('AC-004 / TC-055: desactivado, el cliente no lo ve y el pedido anterior lo conserva', async () => {
    const { n, producto } = await conProducto(entorno.prisma);
    const cliente = await usuarioCon(entorno.prisma, n.negocio.id, '900000031', 'CLIENTE');
    const pedido = await entorno.prisma.pedido.create({ data: { negocioId: n.negocio.id } });
    await entorno.prisma.detallePedido.create({ data: { pedidoId: pedido.id, productoId: producto.id, nombreSnapshot: producto.nombre, precioSnapshot: 5000, cantidad: 2 } });
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.cambiarEstado(n.admin, n.negocio.id, producto.id, 'DESACTIVADO', true)).ok).toBe(true);
    const vista = await servicio.catalogoParaCliente(cliente, n.negocio.id, 'CHAT');
    expect(vista).toEqual({ ok: true, valor: [] });
    expect(await entorno.prisma.detallePedido.count({ where: { pedidoId: pedido.id, productoId: producto.id } })).toBe(1);
  });

  it('AC-005 / TC-056: cliente y domiciliario no pueden gestionar el catálogo', async () => {
    const { n, categoria, producto } = await conProducto(entorno.prisma);
    const cliente = await usuarioCon(entorno.prisma, n.negocio.id, '900000031', 'CLIENTE');
    const domiciliario = await usuarioCon(entorno.prisma, n.negocio.id, '900000011', 'DOMICILIARIO');
    const { servicio } = crear(entorno.prisma);
    for (const actor of [cliente, domiciliario]) {
      expect(await servicio.crearCategoria(actor, n.negocio.id, 'Otra', 'CHAT')).toMatchObject({ ok: false, error: ErrorCatalogo.SIN_PERMISO });
      expect(await servicio.registrarProducto(actor, n.negocio.id, { cantidad: 10, categoriaId: categoria.id, nombre: 'X', precio: 1 }, 'CHAT')).toMatchObject({ ok: false, error: ErrorCatalogo.SIN_PERMISO });
      expect(await servicio.cambiarEstado(actor, n.negocio.id, producto.id, 'AGOTADO', true)).toMatchObject({ ok: false, error: ErrorCatalogo.SIN_PERMISO });
      expect(await servicio.eliminarCategoria(actor, n.negocio.id, categoria.id, true)).toMatchObject({ ok: false, error: ErrorCatalogo.SIN_PERMISO });
    }
  });

  it('AC-006 / TC-057: el personal del negocio A no consulta ni modifica el catálogo de B', async () => {
    const { categoria, producto, n: b } = await conProducto(entorno.prisma);
    const a = await negocioActivo(entorno.prisma, 'Negocio A', 'Manizales', '900000003');
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.catalogoParaPersonal(a.admin, b.negocio.id, 'CHAT')).toMatchObject({ ok: false, error: ErrorCatalogo.SIN_PERMISO });
    expect(await servicio.modificarPrecio(a.admin, b.negocio.id, producto.id, 1, true)).toMatchObject({ ok: false, error: ErrorCatalogo.SIN_PERMISO });
    expect(await servicio.eliminarCategoria(a.admin, b.negocio.id, categoria.id, true)).toMatchObject({ ok: false, error: ErrorCatalogo.SIN_PERMISO });
  });

  it('AC-008 / TC-059: la categoría nueva queda disponible para asociar productos', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const c = await servicio.crearCategoria(n.admin, n.negocio.id, 'Bebidas', 'MINIAPP');
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect((await servicio.registrarProducto(n.admin, n.negocio.id, { cantidad: 10, categoriaId: c.valor.categoriaId, nombre: 'Jugo', precio: 3000 }, 'MINIAPP')).ok).toBe(true);
  });

  it('AC-009 / TC-060: agotado se ve como no disponible y no se puede pedir', async () => {
    const { n, producto } = await conProducto(entorno.prisma);
    const cliente = await usuarioCon(entorno.prisma, n.negocio.id, '900000031', 'CLIENTE');
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.cambiarEstado(n.admin, n.negocio.id, producto.id, 'AGOTADO', true)).ok).toBe(true);
    const vista = await servicio.catalogoParaCliente(cliente, n.negocio.id, 'CHAT');
    expect(vista).toMatchObject({ ok: true, valor: [{ productoId: producto.id, disponible: false }] });
  });

  it('AC-010 / TC-061: reactivar deja el estado elegido y el producto vuelve a verse', async () => {
    const { n, producto } = await conProducto(entorno.prisma);
    const cliente = await usuarioCon(entorno.prisma, n.negocio.id, '900000031', 'CLIENTE');
    await entorno.prisma.producto.update({ where: { id: producto.id }, data: { estado: 'DESACTIVADO' } });
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.cambiarEstado(n.admin, n.negocio.id, producto.id, 'AGOTADO', true)).ok).toBe(true);
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: producto.id } })).estado).toBe('AGOTADO');
    expect(await servicio.catalogoParaCliente(cliente, n.negocio.id, 'CHAT')).toMatchObject({ ok: true, valor: [{ productoId: producto.id }] });
  });

  it('AC-011 / TC-062: chat y Mini App ofrecen la misma consulta y la misma gestión', async () => {
    const { n, categoria } = await conProducto(entorno.prisma);
    const cliente = await usuarioCon(entorno.prisma, n.negocio.id, '900000031', 'CLIENTE');
    const { servicio } = crear(entorno.prisma);
    const chat = await servicio.catalogoParaCliente(cliente, n.negocio.id, 'CHAT');
    const miniapp = await servicio.catalogoParaCliente(cliente, n.negocio.id, 'MINIAPP');
    expect(chat.ok).toBe(true);
    expect(miniapp).toEqual(chat);
    expect((await servicio.registrarProducto(n.admin, n.negocio.id, { cantidad: 10, categoriaId: categoria.id, nombre: 'Desde Mini App', precio: 100 }, 'MINIAPP')).ok).toBe(true);
    expect((await servicio.registrarProducto(n.admin, n.negocio.id, { cantidad: 10, categoriaId: categoria.id, nombre: 'Desde chat', precio: 100 }, 'CHAT')).ok).toBe(true);
  });

  it('AC-012 / TC-063: no registra un nombre que ya existe aunque el producto esté desactivado', async () => {
    const { n, categoria, producto } = await conProducto(entorno.prisma, 'Hamburguesa Clásica');
    await entorno.prisma.producto.update({ where: { id: producto.id }, data: { estado: 'DESACTIVADO' } });
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.registrarProducto(n.admin, n.negocio.id, { cantidad: 10, categoriaId: categoria.id, nombre: 'Hamburguesa Clásica', precio: 9000 }, 'CHAT');
    expect(r).toMatchObject({ ok: false, error: ErrorCatalogo.NOMBRE_DUPLICADO });
    expect(await entorno.prisma.producto.count({ where: { negocioId: n.negocio.id } })).toBe(1);
  });

  it('AC-013 / TC-064: edita nombre, descripción e imagen; rechaza un nombre que ya existe', async () => {
    const { n, categoria, producto } = await conProducto(entorno.prisma, 'Arepa sencilla');
    await entorno.prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId: n.negocio.id, categoriaId: categoria.id, nombre: 'Arepa de chócolo', nombreNormalizado: 'arepa de chócolo', precio: 4000 } });
    const empleado = await usuarioCon(entorno.prisma, n.negocio.id, '900000021', 'EMPLEADO');
    const cliente = await usuarioCon(entorno.prisma, n.negocio.id, '900000031', 'CLIENTE');
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.modificarProducto(empleado, n.negocio.id, producto.id, { nombre: 'Arepa de queso', descripcion: 'Con queso', imagenFileId: 'archivo-prueba-1' }, true);
    expect(r.ok).toBe(true);
    const vista = await servicio.catalogoParaCliente(cliente, n.negocio.id, 'CHAT');
    expect(vista).toMatchObject({ ok: true, valor: expect.arrayContaining([expect.objectContaining({ productoId: producto.id, nombre: 'Arepa de queso', descripcion: 'Con queso' })]) });
    expect(await servicio.modificarProducto(empleado, n.negocio.id, producto.id, { nombre: 'Arepa de chócolo' }, true)).toMatchObject({ ok: false, error: ErrorCatalogo.NOMBRE_DUPLICADO });
  });

  it('AC-014 / TC-065: elimina una categoría vacía y rechaza una con productos', async () => {
    const { n, categoria } = await conProducto(entorno.prisma);
    const vacia = await entorno.prisma.categoriaProducto.create({ data: { negocioId: n.negocio.id, nombre: 'Vacía', nombreNormalizado: 'vacía' } });
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.eliminarCategoria(n.admin, n.negocio.id, vacia.id, true)).ok).toBe(true);
    expect(await entorno.prisma.categoriaProducto.count({ where: { id: vacia.id } })).toBe(0);
    expect(await servicio.eliminarCategoria(n.admin, n.negocio.id, categoria.id, true)).toMatchObject({ ok: false, error: ErrorCatalogo.CATEGORIA_CON_PRODUCTOS });
  });

  it('AC-015 / TC-066: acepta un producto con precio $0', async () => {
    const { n, categoria } = await conProducto(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.registrarProducto(n.admin, n.negocio.id, { cantidad: 10, categoriaId: categoria.id, nombre: 'Salsa', precio: 0 }, 'CHAT')).ok).toBe(true);
    expect(await servicio.registrarProducto(n.admin, n.negocio.id, { cantidad: 10, categoriaId: categoria.id, nombre: 'Negativo', precio: -1 }, 'CHAT')).toMatchObject({ ok: false, error: ErrorCatalogo.PRECIO_INVALIDO });
  });
});

describe('catalogo — consulta del cliente (REQ-005)', () => {
  it('AC-007 / TC-058: el cliente ve activos y agotados de su negocio, nunca desactivados', async () => {
    const { n, categoria, producto } = await conProducto(entorno.prisma);
    const agotado = await entorno.prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId: n.negocio.id, categoriaId: categoria.id, nombre: 'Agotado', nombreNormalizado: 'agotado', precio: 1000, estado: 'AGOTADO' } });
    await entorno.prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId: n.negocio.id, categoriaId: categoria.id, nombre: 'Oculto', nombreNormalizado: 'oculto', precio: 1000, estado: 'DESACTIVADO' } });
    const cliente = await usuarioCon(entorno.prisma, n.negocio.id, '900000031', 'CLIENTE');
    const { servicio } = crear(entorno.prisma);
    for (const canal of ['CHAT', 'MINIAPP'] as const) {
      const r = await servicio.catalogoParaCliente(cliente, n.negocio.id, canal);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.valor.map((p) => [p.productoId, p.disponible]).sort()).toEqual([[producto.id, true], [agotado.id, false]].sort());
    }
  });
});

describe('catalogo — reglas críticas', () => {
  it('Reglas críticas / TC-067: ningún mensaje a terceros ni log expone teléfonos ni Telegram ID', async () => {
    const { n, producto } = await conProducto(entorno.prisma);
    await usuarioCon(entorno.prisma, n.negocio.id, '900000031', 'CLIENTE');
    const { servicio, notificador, registro } = crear(entorno.prisma);
    await servicio.modificarPrecio(n.admin, n.negocio.id, producto.id, 7000, true);
    await servicio.catalogoParaCliente('900000031', n.negocio.id, 'CHAT');
    const texto = JSON.stringify(notificador.mensajes) + registro.lineas.join('\n');
    for (const valor of [...SENSIBLES.telefonos, '900000031', '+573000000031']) {
      expect(texto).not.toContain(valor);
    }
    expect(notificador.mensajes.length).toBeGreaterThan(0);
  });
});
