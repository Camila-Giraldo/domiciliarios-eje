/**
 * Pruebas de S3 del incremento 4: pedidos de un domiciliario suspendido o eliminado
 * (SPEC-005/REQ-017 y SPEC-001 AC-023, AC-024, CL-007; TC-193 a TC-195). PostgreSQL real y datos sintéticos.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { ErrorIdentidad, IdentidadServicio } from '../../identidad/identidad.contrato';
import { DespachoServicio } from '../despacho.contrato';

let entorno: Entorno;
const D1 = '900000011';
const E1 = '900000021';
const E2 = '900000022';
const MOTIVO = 'Ausencias sin aviso';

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
    identidad: new IdentidadServicio(prisma, notificador, reloj, registro),
    despacho: new DespachoServicio(prisma, notificador, reloj, registro),
    notificador,
  };
}

async function escenario(p: PrismaClient) {
  const n1 = await negocioActivo(p);
  const negocioId = n1.negocio.id;
  for (const [tg, nombre] of [[E1, 'Empleado Uno'], [E2, 'Empleado Dos']]) {
    const u = await p.usuario.create({ data: { telegramId: tg, nombreCuenta: nombre } });
    await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: u.id, rol: 'EMPLEADO' } });
  }
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  const vinculo = await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO', disponible: true } });
  return { n1, negocioId, vinculo };
}

type Estado = 'EN_PREPARACION' | 'LISTO_PARA_RECOGER' | 'RECOGIDO' | 'EN_CAMINO' | 'ENTREGADO';
async function pedidoAsignado(p: PrismaClient, negocioId: string, estado: Estado, por: string, asignacion: 'PENDIENTE' | 'ACEPTADA' = 'ACEPTADA') {
  const pedido = await p.pedido.create({ data: { negocioId, estado, domiciliarioTelegramId: asignacion === 'ACEPTADA' ? D1 : null, total: 10000 } });
  const a = await p.asignacion.create({
    data: { negocioId, pedidoId: pedido.id, domiciliarioTelegramId: D1, asignadoPorTelegramId: por, estado: asignacion, expiraEn: new Date('2026-12-01T10:03:00-05:00') },
  });
  return { pedido, asignacion: a };
}

describe('despacho — domiciliario suspendido o eliminado (SPEC-005 REQ-017)', () => {
  for (const accion of ['suspender', 'eliminar'] as const) {
    it(`AC-016, AC-023 / TC-193: al ${accion} se liberan sus pedidos no recogidos y se avisa a quien los asignó`, async () => {
      const x = await escenario(entorno.prisma);
      const p1 = await pedidoAsignado(entorno.prisma, x.negocioId, 'EN_PREPARACION', E1);
      const p2 = await pedidoAsignado(entorno.prisma, x.negocioId, 'LISTO_PARA_RECOGER', E2);
      const p3 = await pedidoAsignado(entorno.prisma, x.negocioId, 'LISTO_PARA_RECOGER', E1, 'PENDIENTE');
      const ctx = crear(entorno.prisma);
      const r = accion === 'suspender'
        ? await ctx.identidad.suspenderPersonal(x.n1.admin, x.vinculo.id, MOTIVO, { confirmado: true })
        : await ctx.identidad.eliminarPersonal(x.n1.admin, x.vinculo.id, MOTIVO, { confirmado: true });
      expect(r).toEqual({ ok: true });
      for (const { pedido, asignacion } of [p1, p2, p3]) {
        expect((await entorno.prisma.asignacion.findUniqueOrThrow({ where: { id: asignacion.id } })).estado).toBe('LIBERADA');
        expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).toMatchObject({ estado: pedido.estado, domiciliarioTelegramId: null });
      }
      const liberados = (tg: string) => ctx.notificador.para(tg).filter((m) => m.plantilla === 'pedido_liberado').map((m) => m.datos!.pedido).sort();
      expect(liberados(E1)).toEqual([p1.pedido.id, p3.pedido.id].map((id) => id.slice(0, 6).toUpperCase()).sort());
      expect(liberados(E2)).toEqual([p2.pedido.id.slice(0, 6).toUpperCase()]);
      expect(ctx.notificador.para(D1).map((m) => m.plantilla)).toEqual([accion === 'suspender' ? 'personal_suspendido' : 'personal_eliminado']);
      const consola = await ctx.despacho.consolaDespacho(E1, x.negocioId);
      expect(consola.ok && consola.valor.pedidosSinRepartidor.map((p) => p.pedidoId).sort()).toEqual([p1.pedido.id, p2.pedido.id, p3.pedido.id].sort());
    });
  }

  it('AC-015, AC-024 / TC-194: con un pedido «recogido» o «en camino» se rechaza y nada cambia', async () => {
    const casos: { en: Estado; otro?: Estado; accion: 'suspender' | 'eliminar' }[] = [
      { en: 'RECOGIDO', accion: 'suspender' },
      { en: 'EN_CAMINO', accion: 'eliminar' },
      { en: 'RECOGIDO', otro: 'LISTO_PARA_RECOGER', accion: 'suspender' },
    ];
    for (const caso of casos) {
      await limpiar(entorno.prisma);
      const x = await escenario(entorno.prisma);
      await pedidoAsignado(entorno.prisma, x.negocioId, caso.en, E1);
      const otro = caso.otro ? await pedidoAsignado(entorno.prisma, x.negocioId, caso.otro, E1) : null;
      const ctx = crear(entorno.prisma);
      const r = caso.accion === 'suspender'
        ? await ctx.identidad.suspenderPersonal(x.n1.admin, x.vinculo.id, MOTIVO, { confirmado: true })
        : await ctx.identidad.eliminarPersonal(x.n1.admin, x.vinculo.id, MOTIVO, { confirmado: true });
      expect(r).toMatchObject({ ok: false, error: ErrorIdentidad.PEDIDO_EN_CURSO });
      expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: x.vinculo.id } })).estado).toBe('ACTIVA');
      if (otro) expect((await entorno.prisma.asignacion.findUniqueOrThrow({ where: { id: otro.asignacion.id } })).estado).toBe('ACEPTADA');
      expect(ctx.notificador.mensajes).toEqual([]);
    }
    await limpiar(entorno.prisma);
    const x = await escenario(entorno.prisma);
    await pedidoAsignado(entorno.prisma, x.negocioId, 'ENTREGADO', E1);
    expect(await crear(entorno.prisma).identidad.suspenderPersonal(x.n1.admin, x.vinculo.id, MOTIVO, { confirmado: true })).toEqual({ ok: true });
  });

  it('CL-007 / TC-195: suspender y marcar «recogido» a la vez: gana solo una de las dos', async () => {
    for (let i = 0; i < 20; i++) {
      await limpiar(entorno.prisma);
      const x = await escenario(entorno.prisma);
      const p2 = await pedidoAsignado(entorno.prisma, x.negocioId, 'LISTO_PARA_RECOGER', E1);
      const ctx = crear(entorno.prisma);
      const [suspension, recogido] = await Promise.all([
        ctx.identidad.suspenderPersonal(x.n1.admin, x.vinculo.id, MOTIVO, { confirmado: true }),
        ctx.despacho.marcarRecogido(D1, p2.pedido.id, true),
      ]);
      expect(suspension.ok !== recogido.ok).toBe(true);
      const v = await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: x.vinculo.id } });
      const p = await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p2.pedido.id } });
      if (suspension.ok) {
        expect(v.estado).toBe('SUSPENDIDA');
        expect(p).toMatchObject({ estado: 'LISTO_PARA_RECOGER', domiciliarioTelegramId: null });
      } else {
        expect(suspension).toMatchObject({ error: ErrorIdentidad.PEDIDO_EN_CURSO });
        expect(v.estado).toBe('ACTIVA');
        expect(p.estado).toBe('RECOGIDO');
      }
    }
  }, 120_000);
});
