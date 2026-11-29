/**
 * Pruebas rojas del módulo despacho (SPEC-005 v2.2, incremento 1). Casos: qa/casos/TC-despacho.md.
 * PostgreSQL real (Testcontainers); oráculos definitivos de la SPEC aprobada.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { DespachoServicio, ErrorDespacho } from '../despacho.contrato';
import { PedidosServicio } from '../../pedidos/pedidos.contrato';

let entorno: Entorno;
const D1 = '900000011';
const D2 = '900000012';
const EMPLEADO = '900000021';
const CLIENTE = '900000031';

function crear(prisma: PrismaClient, momento = '2026-12-01T10:00:00-05:00') {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date(momento));
  return {
    servicio: new DespachoServicio(prisma, notificador, reloj, registro),
    pedidos: new PedidosServicio(prisma, notificador, reloj, registro),
    notificador, registro, reloj,
  };
}

/** Negocio con tope 3, dos domiciliarios disponibles, un empleado y un cliente. */
async function negocioConEquipo(prisma: PrismaClient) {
  const n = await negocioActivo(prisma);
  const negocioId = n.negocio.id;
  await prisma.configuracionNegocio.create({ data: { negocioId, topePedidosDomiciliario: 3 } });
  for (const [telegramId, rol, nombre] of [[D1, 'DOMICILIARIO', 'Domiciliario Uno'], [D2, 'DOMICILIARIO', 'Domiciliario Dos'], [EMPLEADO, 'EMPLEADO', 'Empleado Prueba']] as const) {
    const u = await prisma.usuario.create({ data: { telegramId, nombreCuenta: nombre } });
    await prisma.vinculacionPersonal.create({ data: { negocioId, usuarioId: u.id, rol, disponible: rol === 'DOMICILIARIO' } });
  }
  const c = await prisma.usuario.create({ data: { telegramId: CLIENTE, nombreCuenta: 'Cliente Prueba', telefonoVerificado: '+573000000031' } });
  await prisma.clienteNegocio.create({ data: { negocioId, usuarioId: c.id, telefonoVerificado: '+573000000031' } });
  const categoria = await prisma.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  const producto = await prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
  return { ...n, negocioId, producto };
}

async function pedido(prisma: PrismaClient, ctx: { negocioId: string; producto: { id: string } }, estado: 'EN_PREPARACION' | 'LISTO_PARA_RECOGER' | 'RECOGIDO' | 'EN_CAMINO', origen = 'BOT_CLIENTE', domiciliario?: string) {
  const p = await prisma.pedido.create({
    data: { negocioId: ctx.negocioId, estado, origen, clienteTelegramId: CLIENTE, direccionEntrega: 'Calle Prueba 12-34', referencias: 'Casa azul', domiciliarioTelegramId: domiciliario, total: 11000 },
  });
  await prisma.detallePedido.create({ data: { pedidoId: p.id, productoId: ctx.producto.id, nombreSnapshot: 'Arepa', precioSnapshot: 6000, cantidad: 1 } });
  return p;
}

/** Asignación sembrada por la base para fijar la carga de un domiciliario. */
async function asignacion(prisma: PrismaClient, negocioId: string, pedidoId: string, domiciliario: string, estado: 'PENDIENTE' | 'ACEPTADA', asignadoEn = new Date('2026-12-01T10:00:00-05:00')) {
  return prisma.asignacion.create({
    data: { negocioId, pedidoId, domiciliarioTelegramId: domiciliario, asignadoPorTelegramId: EMPLEADO, estado, asignadoEn, expiraEn: new Date(asignadoEn.getTime() + 3 * 60_000) },
  });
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

describe('despacho — listo para recoger y consola (REQ-008)', () => {
  it('AC-001 / TC-094: el personal marca «listo para recoger» y queda registrado el responsable', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'EN_PREPARACION');
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.marcarListo(EMPLEADO, p.id)).ok).toBe(true);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('LISTO_PARA_RECOGER');
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p.id, estadoNuevo: 'LISTO_PARA_RECOGER', actorTelegramId: EMPLEADO } })).toBe(1);
  });

  it('AC-002 / TC-095: cliente y domiciliario no pueden marcar «listo para recoger»', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'EN_PREPARACION');
    const { servicio } = crear(entorno.prisma);
    for (const actor of [CLIENTE, D1]) {
      expect(await servicio.marcarListo(actor, p.id)).toMatchObject({ ok: false, error: ErrorDespacho.SIN_PERMISO });
    }
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('EN_PREPARACION');
  });

  it('AC-003 / TC-096: la consola muestra solo pedidos sin repartidor del negocio y sus domiciliarios con la carga', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const otro = await negocioActivo(entorno.prisma, 'Negocio B', 'Manizales', '900000003');
    const delCliente = await pedido(entorno.prisma, ctx, 'EN_PREPARACION');
    const delNegocio = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'REGISTRADO_NEGOCIO');
    const conRepartidor = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, conRepartidor.id, D1, 'ACEPTADA');
    await entorno.prisma.pedido.create({ data: { negocioId: otro.negocio.id, estado: 'EN_PREPARACION' } });
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.consolaDespacho(ctx.admin, ctx.negocioId);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valor.pedidosSinRepartidor.map((x) => x.pedidoId).sort()).toEqual([delCliente.id, delNegocio.id].sort());
    expect(r.valor.domiciliarios.map((d) => d.telegramId).sort()).toEqual([D1, D2]);
    expect(r.valor.domiciliarios.find((d) => d.telegramId === D1)?.carga).toEqual({ pendientes: 0, aceptados: 1, recogidos: 0, enCamino: 0 });
  });
});

describe('despacho — asignación (REQ-008)', () => {
  it('AC-004 / TC-097: con 1 aceptado, 1 recogido y 1 pendiente (carga 3 = tope) no asigna más', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const aceptado = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, aceptado.id, D1, 'ACEPTADA');
    const recogido = await pedido(entorno.prisma, ctx, 'RECOGIDO', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, recogido.id, D1, 'ACEPTADA');
    const pendiente = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, pendiente.id, D1, 'PENDIENTE');
    const nuevo = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER');
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.asignar(EMPLEADO, nuevo.id, D1, true)).toMatchObject({ ok: false, error: ErrorDespacho.TOPE_ALCANZADO });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: nuevo.id } })).domiciliarioTelegramId).toBeNull();
  });

  it('AC-005 / TC-098: asigna en estado pendiente, sube la carga y avisa al domiciliario con aceptar y rechazar', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'REGISTRADO_NEGOCIO');
    const { servicio, notificador } = crear(entorno.prisma);
    const r = await servicio.asignar(EMPLEADO, p.id, D1, true);
    expect(r.ok).toBe(true);
    expect(await entorno.prisma.asignacion.count({ where: { pedidoId: p.id, domiciliarioTelegramId: D1, estado: 'PENDIENTE' } })).toBe(1);
    expect((await servicio.cargaActual(D1, ctx.negocioId)).pendientes).toBe(1);
    expect(JSON.stringify(notificador.para(D1))).toMatch(/aceptar/i);
    expect(JSON.stringify(notificador.para(D1))).toMatch(/rechazar/i);
  });

  it('AC-007 / TC-100: aceptar dentro de los 3 minutos deja la asignación aceptada', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER');
    const a = await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'PENDIENTE');
    const { servicio, reloj, notificador } = crear(entorno.prisma);
    reloj.avanzarMinutos(1);
    expect((await servicio.responderAsignacion(D1, a.id, true)).ok).toBe(true);
    expect((await entorno.prisma.asignacion.findUniqueOrThrow({ where: { id: a.id } })).estado).toBe('ACEPTADA');
    expect(notificador.para(D1).length).toBeGreaterThan(0);
  });

  it('AC-008 / TC-101: rechazar libera el pedido, baja la carga y avisa a quien asignó', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    const a = await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'PENDIENTE');
    const { servicio, notificador } = crear(entorno.prisma);
    expect((await servicio.responderAsignacion(D1, a.id, false)).ok).toBe(true);
    expect((await entorno.prisma.asignacion.findUniqueOrThrow({ where: { id: a.id } })).estado).toBe('RECHAZADA');
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).domiciliarioTelegramId).toBeNull();
    expect((await servicio.cargaActual(D1, ctx.negocioId)).pendientes).toBe(0);
    expect(notificador.para(EMPLEADO).length).toBeGreaterThan(0);
  });

  it('AC-009 / TC-102: sin respuesta a los 3 minutos, la asignación expira a más tardar a las 10:04:00 y se avisa', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    const a = await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'PENDIENTE');
    const { servicio, reloj, notificador } = crear(entorno.prisma);
    reloj.momento = new Date('2026-12-01T10:04:00-05:00');
    expect(await servicio.expirarAsignacionesVencidas()).toBe(1);
    expect((await entorno.prisma.asignacion.findUniqueOrThrow({ where: { id: a.id } })).estado).toBe('EXPIRADA');
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).domiciliarioTelegramId).toBeNull();
    expect(notificador.para(EMPLEADO).length).toBeGreaterThan(0);
  });

  it('AC-018 / TC-109: aceptar a las 10:02:59 se registra', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    const a = await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'PENDIENTE');
    const { servicio, reloj } = crear(entorno.prisma);
    reloj.momento = new Date('2026-12-01T10:02:59-05:00');
    expect((await servicio.responderAsignacion(D1, a.id, true)).ok).toBe(true);
    expect((await entorno.prisma.asignacion.findUniqueOrThrow({ where: { id: a.id } })).estado).toBe('ACEPTADA');
  });
});

describe('despacho — disponibilidad, datos del cliente y recogida (REQ-009)', () => {
  it('AC-010 / TC-103: al pasar a no disponible libera lo no recogido y conserva lo recogido', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p1 = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, p1.id, D1, 'ACEPTADA');
    const p2 = await pedido(entorno.prisma, ctx, 'RECOGIDO', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, p2.id, D1, 'ACEPTADA');
    const { servicio, notificador } = crear(entorno.prisma);
    expect((await servicio.cambiarDisponibilidad(D1, false, true)).ok).toBe(true);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } })).domiciliarioTelegramId).toBeNull();
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p2.id } })).domiciliarioTelegramId).toBe(D1);
    expect((await entorno.prisma.vinculacionPersonal.findFirstOrThrow({ where: { usuario: { telegramId: D1 } } })).disponible).toBe(false);
    expect(notificador.para(EMPLEADO).length).toBeGreaterThan(0);
  });

  it('AC-011 / TC-104: el domiciliario ve los datos del cliente mientras el pedido está activo y deja de verlos al terminar', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'ACEPTADA');
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.detalleParaDomiciliario(D1, p.id)).toMatchObject({
      ok: true, valor: { nombreCliente: 'Cliente Prueba', direccion: 'Calle Prueba 12-34', referencias: 'Casa azul', telefono: '+573000000031', productos: [{ nombre: 'Arepa', cantidad: 1 }] },
    });
    for (const estado of ['ENTREGADO', 'CANCELADO'] as const) {
      await entorno.prisma.pedido.update({ where: { id: p.id }, data: { estado } });
      expect(await servicio.detalleParaDomiciliario(D1, p.id)).toMatchObject({ ok: false, error: ErrorDespacho.SIN_PERMISO });
    }
  });

  it('AC-012 / TC-105: si cancelan un pedido asignado, sale de sus servicios, baja la carga y se le avisa', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'ACEPTADA');
    const { servicio, pedidos, notificador } = crear(entorno.prisma);
    expect((await pedidos.cancelarPedido(CLIENTE, p.id, true)).ok).toBe(true);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('CANCELADO');
    expect((await servicio.cargaActual(D1, ctx.negocioId)).aceptados).toBe(0);
    expect(notificador.para(D1).length).toBeGreaterThan(0);
  });

  it('AC-013 / TC-106: el domiciliario marca «recogido» sin compartir ubicación y queda registrado', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'ACEPTADA');
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.marcarRecogido(D1, p.id, true)).ok).toBe(true);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('RECOGIDO');
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p.id, estadoNuevo: 'RECOGIDO', actorTelegramId: D1 } })).toBe(1);
  });

  it('AC-014 / TC-107: un pedido «recogido» no se puede cancelar', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'RECOGIDO', 'BOT_CLIENTE', D1);
    const { pedidos } = crear(entorno.prisma);
    for (const actor of [CLIENTE, ctx.admin]) {
      expect((await pedidos.cancelarPedido(actor, p.id, true)).ok).toBe(false);
    }
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('RECOGIDO');
  });

  it('AC-017 / TC-108: con la asignación pendiente no puede marcar «recogido»', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'PENDIENTE');
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.marcarRecogido(D1, p.id, true)).toMatchObject({ ok: false, error: ErrorDespacho.ASIGNACION_NO_ACEPTADA });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('LISTO_PARA_RECOGER');
  });
});

describe('despacho — concurrencia (REQ-008)', () => {
  it('AC-006 / TC-099: dos asignaciones simultáneas del mismo pedido dejan una sola', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER');
    const { servicio } = crear(entorno.prisma);
    const resultados = await Promise.all([servicio.asignar(EMPLEADO, p.id, D1, true), servicio.asignar(ctx.admin, p.id, D2, true)]);
    expect(resultados.filter((r) => r.ok)).toHaveLength(1);
    expect(resultados.filter((r) => !r.ok && r.error === ErrorDespacho.YA_ASIGNADO)).toHaveLength(1);
    expect(await entorno.prisma.asignacion.count({ where: { pedidoId: p.id } })).toBe(1);
  });
});

describe('despacho — reglas críticas', () => {
  it('Reglas críticas / TC-110: los avisos al personal y los logs no exponen datos del cliente', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedido(entorno.prisma, ctx, 'LISTO_PARA_RECOGER', 'BOT_CLIENTE', D1);
    const a = await asignacion(entorno.prisma, ctx.negocioId, p.id, D1, 'PENDIENTE');
    const { servicio, notificador, registro } = crear(entorno.prisma);
    await servicio.responderAsignacion(D1, a.id, false);
    const texto = JSON.stringify(notificador.mensajes.filter((m) => m.telegramId !== D1)) + registro.lineas.join('\n');
    for (const valor of ['+573000000031', 'Calle Prueba 12-34', CLIENTE]) {
      expect(texto).not.toContain(valor);
    }
    expect(notificador.mensajes.length).toBeGreaterThan(0);
  });
});
