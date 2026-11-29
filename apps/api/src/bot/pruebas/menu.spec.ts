/**
 * Comandos por papel y botón de menú del chat (presentación). Updates simulados sobre PostgreSQL real; datos sintéticos.
 */
import { Entorno, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { Simulador } from './simulador';

let entorno: Entorno;
const ADMIN = '900000002';
const D1 = '900000011';
const C1 = '900000031';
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

async function escenario() {
  const p = entorno.prisma;
  const n1 = await negocioActivo(p);
  const negocioId = n1.negocio.id;
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  const vd = await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO' } });
  const c = await p.usuario.create({ data: { telegramId: C1, nombreCuenta: 'Cliente Uno' } });
  await p.clienteNegocio.create({ data: { negocioId, usuarioId: c.id, telefonoVerificado: '+573000000031' } });
  return { negocioId, vd };
}

const comandosPara = (sim: Simulador, id: string) =>
  sim.metodo('setMyCommands').filter((d) => String(d.scope?.chat_id) === id).map((d) => d.commands.map((c: { command: string }) => c.command));
const botonPara = (sim: Simulador, id: string) => sim.metodo('setChatMenuButton').filter((d) => String(d.chat_id) === id).map((d) => d.menu_button);

describe('bot — comandos por papel y botón de menú', () => {
  it('cada papel ve solo sus comandos y el botón abre la Mini App de su negocio', async () => {
    const { negocioId } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(ADMIN, '/menu');
    await sim.texto(D1, '/menu');
    await sim.texto(C1, '/menu');

    const admin = comandosPara(sim, ADMIN)[0];
    expect(admin).toEqual(expect.arrayContaining(['pedidos', 'personal', 'registrar_pedido', 'menu', 'privacidad']));
    expect(admin).not.toContain('servicios');
    const domiciliario = comandosPara(sim, D1)[0];
    expect(domiciliario).toEqual(expect.arrayContaining(['servicios', 'disponible', 'menu']));
    expect(domiciliario).not.toContain('personal');
    expect(domiciliario).not.toContain('pedir');
    const cliente = comandosPara(sim, C1)[0];
    expect(cliente).toEqual(expect.arrayContaining(['pedir', 'ver_estado', 'menu']));
    expect(cliente).not.toContain('pedidos');

    expect(botonPara(sim, ADMIN)[0]).toMatchObject({ type: 'web_app', text: 'Arepas de Prueba', web_app: { url: `${URL_MINIAPP}/?negocio=${negocioId}&modo=personal` } });
    expect(botonPara(sim, C1)[0]).toMatchObject({ type: 'web_app', web_app: { url: `${URL_MINIAPP}/?negocio=${negocioId}&modo=cliente` } });
    expect(botonPara(sim, D1)[0]).toEqual({ type: 'commands' });
  });

  it('solo vuelve a enviar el menú cuando cambian los papeles', async () => {
    const { vd } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(D1, '/menu');
    await sim.texto(D1, '/menu');
    expect(comandosPara(sim, D1)).toHaveLength(1);
    await entorno.prisma.vinculacionPersonal.update({ where: { id: vd.id }, data: { estado: 'SUSPENDIDA' } });
    await sim.texto(D1, '/menu');
    expect(comandosPara(sim, D1)).toHaveLength(2);
    expect(comandosPara(sim, D1)[1]).not.toContain('servicios');
  });
});
