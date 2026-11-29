/**
 * Pruebas de S3 del incremento 5: recorrido de pedidos terminados y borrado a los 30 días
 * (SPEC-006/REQ-020, TC-215 y TC-216; SPEC-009 AC-007 parte de 30 días, TC-217). PostgreSQL real y datos sintéticos.
 */
import { EstadoPedido, PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { CONSERVACION_RECORRIDO_MS, ErrorSeguimiento, SeguimientoServicio } from '../seguimiento.contrato';

let entorno: Entorno;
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

const FIN = new Date('2026-11-05T10:40:00-05:00');

function crear(prisma: PrismaClient, momento: Date) {
  const reloj = new RelojFijo(momento);
  return { servicio: new SeguimientoServicio(prisma, new NotificadorEspia(), reloj, new RegistroEspia()), reloj };
}

async function escenario(p: PrismaClient) {
  const n1 = await negocioActivo(p);
  const n2 = await negocioActivo(p, 'Negocio B', 'Manizales', '900000003');
  const negocioId = n1.negocio.id;
  const e = await p.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e.id, rol: 'EMPLEADO' } });
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO' } });
  return { n1, n2, negocioId };
}

async function pedidoConRecorrido(p: PrismaClient, negocioId: string, estado: EstadoPedido, fin: Date, extra: { origen?: string; telefono?: string } = {}) {
  const pedido = await p.pedido.create({
    data: {
      negocioId, estado, domiciliarioTelegramId: D1, total: 11000, puntoEntregaLat: 5.07, puntoEntregaLng: -75.51,
      origen: extra.origen ?? 'BOT_CLIENTE', telefonoContacto: extra.telefono ?? null, direccionEntrega: 'Calle 1 # 2-3', creadoEn: new Date(fin.getTime() - 3_600_000),
    },
  });
  await p.trazabilidadEstadoPedido.create({ data: { pedidoId: pedido.id, estadoAnterior: 'RECOGIDO', estadoNuevo: 'EN_CAMINO', actorTelegramId: D1, fechaHora: new Date(fin.getTime() - 1_800_000) } });
  if (estado !== 'EN_CAMINO') {
    await p.trazabilidadEstadoPedido.create({ data: { pedidoId: pedido.id, estadoAnterior: 'EN_CAMINO', estadoNuevo: estado, actorTelegramId: D1, fechaHora: fin } });
  }
  const puntos = [[5.065, -75.52], [5.067, -75.515], [5.069, -75.511]];
  for (const [i, [lat, lng]] of puntos.entries()) {
    await p.recorridoUbicacion.create({ data: { pedidoId: pedido.id, lat, lng, fechaHora: new Date(fin.getTime() - (3 - i) * 300_000) } });
  }
  return pedido;
}

describe('seguimiento — recorrido de pedidos terminados (SPEC-006 REQ-020)', () => {
  it('AC-064 / TC-215: el administrador ve el recorrido; el empleado, otro negocio y un pedido en camino no', async () => {
    const x = await escenario(entorno.prisma);
    const p1 = await pedidoConRecorrido(entorno.prisma, x.negocioId, 'ENTREGADO', FIN);
    const enCamino = await pedidoConRecorrido(entorno.prisma, x.negocioId, 'EN_CAMINO', FIN);
    const { servicio } = crear(entorno.prisma, new Date(FIN.getTime() + 10 * 24 * 3_600_000));
    const r = await servicio.recorridoPedido(x.n1.admin, p1.id);
    expect(r.ok && r.valor).toMatchObject({
      pedidoId: p1.id, estadoFinal: 'ENTREGADO', finalizadoEn: FIN, responsable: 'Domiciliario Uno', disponible: true, entrega: { lat: 5.07, lng: -75.51 },
    });
    expect(r.ok && r.valor.puntos.map((y) => [y.lat, y.lng])).toEqual([[5.065, -75.52], [5.067, -75.515], [5.069, -75.511]]);
    for (const actor of [E1, x.n2.admin]) {
      expect(await servicio.recorridoPedido(actor, p1.id)).toMatchObject({ ok: false, error: ErrorSeguimiento.SIN_PERMISO });
    }
    expect(await servicio.recorridoPedido(x.n1.admin, enCamino.id)).toMatchObject({ ok: false, error: ErrorSeguimiento.ESTADO_NO_PERMITE });
  });

  it('AC-065, CL-011 / TC-216: a las 720 horas exactas se ve; un segundo después ya no, y la revisión borra los puntos', async () => {
    const x = await escenario(entorno.prisma);
    const p1 = await pedidoConRecorrido(entorno.prisma, x.negocioId, 'ENTREGADO', FIN);
    expect(CONSERVACION_RECORRIDO_MS).toBe(720 * 3_600_000);
    const { servicio, reloj } = crear(entorno.prisma, new Date(FIN.getTime() + CONSERVACION_RECORRIDO_MS));
    expect(await servicio.depurarRecorridos()).toBe(0);
    const justo = await servicio.recorridoPedido(x.n1.admin, p1.id);
    expect(justo.ok && justo.valor).toMatchObject({ disponible: true });
    expect(justo.ok && justo.valor.puntos).toHaveLength(3);

    reloj.momento = new Date(FIN.getTime() + CONSERVACION_RECORRIDO_MS + 1000);
    const despues = await servicio.recorridoPedido(x.n1.admin, p1.id);
    expect(despues.ok && despues.valor).toMatchObject({
      disponible: false, puntos: [], estadoFinal: 'ENTREGADO', finalizadoEn: FIN, responsable: 'Domiciliario Uno',
      aviso: expect.stringMatching(/política de privacidad/i),
    });
    expect(await servicio.depurarRecorridos()).toBe(1);
    expect(await entorno.prisma.recorridoUbicacion.count({ where: { pedidoId: p1.id } })).toBe(0);
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p1.id } })).toBe(2);
  });

  it('SPEC-009 AC-007 / TC-217: al borrar el recorrido de un pedido del negocio se conservan dirección y teléfono', async () => {
    const x = await escenario(entorno.prisma);
    const p = await pedidoConRecorrido(entorno.prisma, x.negocioId, 'ENTREGADO', FIN, { origen: 'NEGOCIO', telefono: '+573000000099' });
    const vivo = await pedidoConRecorrido(entorno.prisma, x.negocioId, 'ENTREGADO', new Date(FIN.getTime() + 20 * 24 * 3_600_000));
    const { servicio } = crear(entorno.prisma, new Date(FIN.getTime() + 31 * 24 * 3_600_000));
    expect(await servicio.depurarRecorridos()).toBe(1);
    expect(await entorno.prisma.recorridoUbicacion.count({ where: { pedidoId: p.id } })).toBe(0);
    expect(await entorno.prisma.recorridoUbicacion.count({ where: { pedidoId: vivo.id } })).toBe(3);
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ direccionEntrega: 'Calle 1 # 2-3', telefonoContacto: '+573000000099' });
  });
});
