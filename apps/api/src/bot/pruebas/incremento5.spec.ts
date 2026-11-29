/**
 * Pruebas del canal Telegram (B2) del incremento 5: /historial y /reportes abren la Mini App (SPEC-007 REQ-018, REQ-019).
 * Updates simulados sobre PostgreSQL real; datos sintéticos.
 */
import { Entorno, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { Simulador } from './simulador';

let entorno: Entorno;
const ADMIN = '900000002';
const E1 = '900000021';
const D1 = '900000011';
const URL_MINIAPP = 'https://miniapp.prueba';

beforeAll(async () => {
  entorno = await levantarBase();
  process.env.MINIAPP_URL = URL_MINIAPP;
}, 180_000);

afterAll(async () => {
  delete process.env.MINIAPP_URL;
  await entorno?.prisma.$disconnect();
  await entorno?.contenedor.stop();
});

beforeEach(async () => {
  await limpiar(entorno.prisma);
});

const webApps = (datos: Record<string, any>) => (datos.reply_markup?.inline_keyboard ?? []).flat().map((b: any) => b.web_app?.url).filter(Boolean);
const enlaces = (sim: Simulador, id: string) =>
  sim.llamadas.filter((l) => l.metodo === 'sendMessage' && String(l.datos.chat_id) === id).flatMap((l) => webApps(l.datos));

describe('bot — historial y reportes', () => {
  it('/historial lo abren administrador y empleado; /reportes solo el administrador', async () => {
    const n1 = await negocioActivo(entorno.prisma);
    const negocioId = n1.negocio.id;
    for (const [tg, rol] of [[E1, 'EMPLEADO'], [D1, 'DOMICILIARIO']] as const) {
      const u = await entorno.prisma.usuario.create({ data: { telegramId: tg, nombreCuenta: `Persona ${tg}` } });
      await entorno.prisma.vinculacionPersonal.create({ data: { negocioId, usuarioId: u.id, rol } });
    }
    const sim = new Simulador(entorno.prisma);
    await sim.texto(ADMIN, '/historial');
    await sim.texto(ADMIN, '/reportes');
    await sim.texto(E1, '/historial');
    await sim.texto(E1, '/reportes');
    await sim.texto(D1, '/historial');
    expect(enlaces(sim, ADMIN)).toEqual([
      `${URL_MINIAPP}/?negocio=${negocioId}&modo=personal&vista=historial`,
      `${URL_MINIAPP}/?negocio=${negocioId}&modo=personal&vista=reportes`,
    ]);
    expect(enlaces(sim, E1)).toEqual([`${URL_MINIAPP}/?negocio=${negocioId}&modo=personal&vista=historial`]);
    expect(sim.ultimo(E1).texto).toMatch(/administrador/i);
    expect(enlaces(sim, D1)).toEqual([]);
  });
});
