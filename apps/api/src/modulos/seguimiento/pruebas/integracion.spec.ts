/**
 * Pruebas rojas del módulo seguimiento (SPEC-006 v1.4, incremento 1). Casos: qa/casos/TC-seguimiento.md.
 * PostgreSQL real (Testcontainers); oráculos definitivos de la SPEC aprobada.
 * El enlace al mapa y la ubicación en los chats (AC-051) son del incremento 3 (DEC-E101) y no se verifican aquí.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { ErrorSeguimiento, SeguimientoServicio } from '../seguimiento.contrato';
import { DespachoServicio } from '../../despacho/despacho.contrato';

let entorno: Entorno;
const D1 = '900000011';
const D2 = '900000012';
const EMPLEADO = '900000021';
const CLIENTE = '900000031';

function crear(prisma: PrismaClient) {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date('2026-12-01T10:00:00-05:00'));
  return {
    servicio: new SeguimientoServicio(prisma, notificador, reloj, registro),
    despacho: new DespachoServicio(prisma, notificador, reloj, registro),
    notificador, registro, reloj,
  };
}

async function negocioConEquipo(prisma: PrismaClient) {
  const n = await negocioActivo(prisma);
  const negocioId = n.negocio.id;
  for (const [telegramId, rol] of [[D1, 'DOMICILIARIO'], [D2, 'DOMICILIARIO'], [EMPLEADO, 'EMPLEADO']] as const) {
    const u = await prisma.usuario.create({ data: { telegramId, nombreCuenta: `${rol} ${telegramId}` } });
    await prisma.vinculacionPersonal.create({ data: { negocioId, usuarioId: u.id, rol, disponible: true } });
    if (rol === 'DOMICILIARIO') {
      await prisma.autorizacionDatos.create({ data: { usuarioId: u.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version: 'v2', mayorEdadConfirmada: true } });
    }
  }
  const transferencia = await prisma.formaPagoNegocio.create({ data: { negocioId, tipo: 'TRANSFERENCIA', nombre: 'Nequi', cobroAlEntregar: false } });
  const efectivo = await prisma.formaPagoNegocio.create({ data: { negocioId, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: true } });
  return { ...n, negocioId, transferencia, efectivo };
}

async function pedidoDe(prisma: PrismaClient, negocioId: string, estado: 'RECOGIDO' | 'EN_CAMINO' | 'ENTREGADO' | 'CON_NOVEDAD' | 'RECHAZADO' | 'CANCELADO', formaPagoId?: string, domiciliario = D1) {
  const p = await prisma.pedido.create({ data: { negocioId, estado, clienteTelegramId: CLIENTE, domiciliarioTelegramId: domiciliario, formaPagoId, total: 15000 } });
  await prisma.asignacion.create({
    data: { negocioId, pedidoId: p.id, domiciliarioTelegramId: domiciliario, asignadoPorTelegramId: EMPLEADO, estado: 'ACEPTADA', expiraEn: new Date('2026-12-01T10:03:00-05:00') },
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

describe('seguimiento — salida a «en camino» (REQ-010)', () => {
  it('AC-050 / TC-111: con ubicación en vivo, consentimiento y sin otro pedido en camino, pide confirmación', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedidoDe(entorno.prisma, ctx.negocioId, 'RECOGIDO', ctx.transferencia.id);
    const { servicio } = crear(entorno.prisma);
    await servicio.recibirUbicacion(D1, { lat: 5.068, lng: -75.517, enVivo: true });
    expect(await servicio.iniciarRecorrido(D1, p.id, false)).toEqual({ ok: true, valor: { requiereConfirmacion: true } });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('RECOGIDO');
  });

  it('AC-051 / TC-112: confirmado, pasa a «en camino», registra responsable y avisa al cliente', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedidoDe(entorno.prisma, ctx.negocioId, 'RECOGIDO', ctx.transferencia.id);
    const { servicio, notificador } = crear(entorno.prisma);
    await servicio.recibirUbicacion(D1, { lat: 5.068, lng: -75.517, enVivo: true });
    expect(await servicio.iniciarRecorrido(D1, p.id, true)).toEqual({ ok: true, valor: { requiereConfirmacion: false, aplicado: true } });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('EN_CAMINO');
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p.id, estadoNuevo: 'EN_CAMINO', actorTelegramId: D1 } })).toBe(1);
    expect(notificador.para(CLIENTE).length).toBeGreaterThan(0);
  });

  it('AC-052 / TC-113: sin ubicación en vivo rechaza la salida y el pedido sigue «recogido»', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedidoDe(entorno.prisma, ctx.negocioId, 'RECOGIDO', ctx.transferencia.id);
    const { servicio } = crear(entorno.prisma);
    await servicio.recibirUbicacion(D1, { lat: 5.068, lng: -75.517, enVivo: false });
    expect(await servicio.iniciarRecorrido(D1, p.id, true)).toMatchObject({ ok: false, error: ErrorSeguimiento.UBICACION_REQUERIDA });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('RECOGIDO');
  });

  it('AC-053 / TC-114: el cliente u otro domiciliario no pueden pasarlo a «en camino»', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedidoDe(entorno.prisma, ctx.negocioId, 'RECOGIDO', ctx.transferencia.id);
    const { servicio } = crear(entorno.prisma);
    await servicio.recibirUbicacion(D2, { lat: 5.068, lng: -75.517, enVivo: true });
    for (const actor of [CLIENTE, D2]) {
      expect(await servicio.iniciarRecorrido(actor, p.id, true)).toMatchObject({ ok: false, error: ErrorSeguimiento.SIN_PERMISO });
    }
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('RECOGIDO');
  });

  it('AC-067 / TC-119: con otro pedido «en camino» no inicia un segundo recorrido', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    await pedidoDe(entorno.prisma, ctx.negocioId, 'EN_CAMINO', ctx.transferencia.id);
    const p2 = await pedidoDe(entorno.prisma, ctx.negocioId, 'RECOGIDO', ctx.transferencia.id);
    const { servicio } = crear(entorno.prisma);
    await servicio.recibirUbicacion(D1, { lat: 5.068, lng: -75.517, enVivo: true });
    expect(await servicio.iniciarRecorrido(D1, p2.id, true)).toMatchObject({ ok: false, error: ErrorSeguimiento.OTRO_PEDIDO_EN_CAMINO });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p2.id } })).estado).toBe('RECOGIDO');
  });
});

describe('seguimiento — entrega y novedad (REQ-010)', () => {
  it('AC-054 / TC-115: con transferencia, «entregado» finaliza, registra responsable, libera un cupo y avisa al cliente', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedidoDe(entorno.prisma, ctx.negocioId, 'EN_CAMINO', ctx.transferencia.id);
    const { servicio, despacho, notificador } = crear(entorno.prisma);
    expect(await servicio.marcarEntregado(D1, p.id, { confirmado: true })).toEqual({ ok: true, valor: { requiereConfirmacion: false, aplicado: true } });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('ENTREGADO');
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p.id, estadoNuevo: 'ENTREGADO', actorTelegramId: D1 } })).toBe(1);
    expect((await despacho.cargaActual(D1, ctx.negocioId)).enCamino).toBe(0);
    expect(notificador.para(CLIENTE).length).toBeGreaterThan(0);
  });

  it('AC-055 / TC-116: la novedad deja el pedido «con novedad», libera la carga y avisa al administrador y al empleado', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedidoDe(entorno.prisma, ctx.negocioId, 'EN_CAMINO', ctx.transferencia.id);
    const { servicio, despacho, notificador } = crear(entorno.prisma);
    expect((await servicio.registrarNovedad(D1, p.id, { tipo: 'CLIENTE_AUSENTE' }, true)).ok).toBe(true);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('CON_NOVEDAD');
    expect((await despacho.cargaActual(D1, ctx.negocioId)).enCamino).toBe(0);
    expect(notificador.para(ctx.admin).length).toBeGreaterThan(0);
    expect(notificador.para(EMPLEADO).length).toBeGreaterThan(0);
    const otro = await pedidoDe(entorno.prisma, ctx.negocioId, 'EN_CAMINO', ctx.transferencia.id);
    expect(await servicio.registrarNovedad(D1, otro.id, { tipo: 'OTRO' }, true)).toMatchObject({ ok: false, error: ErrorSeguimiento.TEXTO_REQUERIDO });
  });

  it('AC-056 / TC-117: en un estado final no se cambia el estado ni se registra novedad', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    for (const estado of ['ENTREGADO', 'CON_NOVEDAD', 'RECHAZADO', 'CANCELADO'] as const) {
      const p = await pedidoDe(entorno.prisma, ctx.negocioId, estado, ctx.transferencia.id);
      expect(await servicio.marcarEntregado(D1, p.id, { confirmado: true })).toMatchObject({ ok: false, error: ErrorSeguimiento.SERVICIO_FINALIZADO });
      expect(await servicio.registrarNovedad(D1, p.id, { tipo: 'CLIENTE_AUSENTE' }, true)).toMatchObject({ ok: false, error: ErrorSeguimiento.SERVICIO_FINALIZADO });
      expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe(estado);
    }
  });

  it('AC-066 / TC-118: con efectivo exige confirmar «cobrado» y al confirmarlo entrega con la marca de cobro', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedidoDe(entorno.prisma, ctx.negocioId, 'EN_CAMINO', ctx.efectivo.id);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.marcarEntregado(D1, p.id, { confirmado: true })).toMatchObject({ ok: false, error: ErrorSeguimiento.COBRO_REQUERIDO });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('EN_CAMINO');
    expect((await servicio.marcarEntregado(D1, p.id, { confirmado: true, cobrado: true })).ok).toBe(true);
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ estado: 'ENTREGADO', cobradoConfirmado: true });
  });
});

describe('seguimiento — reglas críticas', () => {
  it('Reglas críticas / TC-120: los avisos a terceros y los logs no exponen coordenadas ni datos del cliente', async () => {
    const ctx = await negocioConEquipo(entorno.prisma);
    const p = await pedidoDe(entorno.prisma, ctx.negocioId, 'RECOGIDO', ctx.transferencia.id);
    const { servicio, notificador, registro } = crear(entorno.prisma);
    await servicio.recibirUbicacion(D1, { lat: 5.0681, lng: -75.5172, enVivo: true });
    await servicio.iniciarRecorrido(D1, p.id, true);
    await servicio.registrarNovedad(D1, p.id, { tipo: 'DIRECCION_NO_ENCONTRADA' }, true);
    const texto = JSON.stringify(notificador.mensajes.filter((m) => m.telegramId !== CLIENTE)) + registro.lineas.join('\n');
    for (const valor of ['5.0681', '-75.5172', '+573000000031', CLIENTE]) {
      expect(texto).not.toContain(valor);
    }
    expect(notificador.mensajes.length).toBeGreaterThan(0);
  });
});
