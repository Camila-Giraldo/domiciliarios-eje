/**
 * Pruebas del canal Telegram (B2) del incremento 4: /personal (suspender, eliminar, reactivar con motivo),
 * aviso de acceso suspendido, /registrar_pedido (Mini App) y cierre de pedidos en el local desde /pedidos.
 * Updates simulados sobre PostgreSQL real; ninguna llamada sale a Telegram. Datos sintéticos.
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

async function escenario() {
  const p = entorno.prisma;
  const n1 = await negocioActivo(p);
  const negocioId = n1.negocio.id;
  const e = await p.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  const ve = await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e.id, rol: 'EMPLEADO' } });
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  const vd = await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO', disponible: true } });
  return { negocioId, ve, vd };
}

const webApps = (datos: Record<string, any>) => (datos.reply_markup?.inline_keyboard ?? []).flat().map((b: any) => b.web_app?.url).filter(Boolean);

describe('bot — gestión de personal (SPEC-001 REQ-016)', () => {
  it('/personal lista a empleados y domiciliarios; suspender pide motivo y confirmación y avisa al afectado', async () => {
    const { ve, vd } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(ADMIN, '/personal');
    const acciones = sim.enviados(ADMIN).flatMap((m) => m.acciones);
    expect(acciones).toEqual(expect.arrayContaining([`gS:${ve.id}`, `gE:${ve.id}`, `gS:${vd.id}`, `gE:${vd.id}`]));
    await sim.boton(ADMIN, `gS:${ve.id}`);
    expect(sim.ultimo(ADMIN).texto).toMatch(/motivo/i);
    await sim.texto(ADMIN, 'Ausencias sin aviso');
    expect(sim.ultimo(ADMIN).acciones).toContain('!gZ');
    await sim.boton(ADMIN, '!gZ');
    expect(sim.ultimo(ADMIN).texto).toMatch(/suspendi/i);
    expect(sim.ultimo(E1).texto).toContain('Ausencias sin aviso');
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: ve.id } })).estado).toBe('SUSPENDIDA');

    // El suspendido recibe el aviso de acceso suspendido al usar una función de su papel.
    await sim.texto(E1, '/despacho');
    expect(sim.ultimo(E1).texto).toMatch(/suspendid/i);

    // Reactivar desde /personal con confirmación.
    await sim.texto(ADMIN, '/personal');
    await sim.botonConfirmado(ADMIN, `gR:${ve.id}`);
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: ve.id } })).estado).toBe('ACTIVA');
    expect(sim.ultimo(E1).texto).toMatch(/reactiv/i);
  });

  it('eliminar con un pedido en sus manos muestra el rechazo y no cambia nada', async () => {
    const { negocioId, vd } = await escenario();
    const pedido = await entorno.prisma.pedido.create({ data: { negocioId, estado: 'RECOGIDO', domiciliarioTelegramId: D1, total: 1000 } });
    await entorno.prisma.asignacion.create({ data: { negocioId, pedidoId: pedido.id, domiciliarioTelegramId: D1, asignadoPorTelegramId: E1, estado: 'ACEPTADA', expiraEn: new Date() } });
    const sim = new Simulador(entorno.prisma);
    await sim.texto(ADMIN, '/personal');
    await sim.boton(ADMIN, `gE:${vd.id}`);
    await sim.texto(ADMIN, 'Ya no trabaja aquí');
    await sim.boton(ADMIN, '!gZ');
    expect(sim.ultimo(ADMIN).texto).toMatch(/pedido en curso/i);
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: vd.id } })).estado).toBe('ACTIVA');
  });

  it('un empleado no tiene /personal', async () => {
    await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(E1, '/personal');
    expect(sim.enviados(E1).flatMap((m) => m.acciones).filter((a) => a.startsWith('g'))).toEqual([]);
  });
});

describe('bot — pedidos registrados por el negocio (SPEC-009 REQ-015)', () => {
  it('/registrar_pedido abre el formulario de la Mini App como personal', async () => {
    const { negocioId } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(E1, '/registrar_pedido');
    const mensaje = sim.llamadas.find((l) => l.metodo === 'sendMessage' && String(l.datos.chat_id) === E1 && webApps(l.datos).length);
    expect(webApps(mensaje!.datos)).toEqual([`${URL_MINIAPP}/?negocio=${negocioId}&modo=personal&vista=registrar`]);
    await sim.texto(D1, '/registrar_pedido');
    expect(sim.enviados(D1).length).toBeGreaterThan(0);
    expect(sim.llamadas.filter((l) => String(l.datos.chat_id) === D1).flatMap((l) => webApps(l.datos))).toEqual([]);
  });

  it('en /pedidos un pedido en el local se marca «entregado» con confirmación y no ofrece «Listo» ni «Asignar»', async () => {
    const { negocioId } = await escenario();
    const pedido = await entorno.prisma.pedido.create({
      data: { negocioId, estado: 'EN_PREPARACION', tipo: 'LOCAL', origen: 'NEGOCIO', registradoPorTelegramId: E1, total: 6000 },
    });
    const sim = new Simulador(entorno.prisma);
    await sim.texto(E1, '/pedidos');
    const acciones = sim.enviados(E1).flatMap((m) => m.acciones);
    expect(acciones).toContain(`lE:${pedido.id}`);
    expect(acciones).not.toContain(`pL:${pedido.id}`);
    expect(acciones).not.toContain(`pA:${pedido.id}`);
    await sim.botonConfirmado(E1, `lE:${pedido.id}`);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('ENTREGADO');
  });
});
