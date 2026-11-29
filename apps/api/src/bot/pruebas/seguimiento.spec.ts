/**
 * Pruebas del canal Telegram (B2) del incremento 3: ubicación en vivo en los chats, botones del mapa, consentimiento de
 * ubicación, «ver estado» y su opción. Updates simulados sobre PostgreSQL real; ninguna llamada sale a Telegram.
 */
import { Entorno, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { Simulador } from './simulador';

let entorno: Entorno;
const E1 = '900000021';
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

async function escenario(version = 'v1') {
  const p = entorno.prisma;
  const n1 = await negocioActivo(p);
  const negocioId = n1.negocio.id;
  const e = await p.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e.id, rol: 'EMPLEADO' } });
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO', disponible: true } });
  await p.autorizacionDatos.create({ data: { usuarioId: d.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version, mayorEdadConfirmada: true } });
  const c = await p.usuario.create({ data: { telegramId: C1, nombreCuenta: 'Cliente Uno' } });
  await p.clienteNegocio.create({ data: { negocioId, usuarioId: c.id, telefonoVerificado: '+573000000031' } });
  const pago = await p.formaPagoNegocio.create({ data: { negocioId, tipo: 'TRANSFERENCIA', nombre: 'Nequi', cobroAlEntregar: false } });
  const pedido = await p.pedido.create({
    data: { negocioId, estado: 'RECOGIDO', clienteTelegramId: C1, domiciliarioTelegramId: D1, puntoEntregaLat: 5.07, puntoEntregaLng: -75.51, total: 15000, formaPagoId: pago.id },
  });
  await p.asignacion.create({ data: { negocioId, pedidoId: pedido.id, domiciliarioTelegramId: D1, asignadoPorTelegramId: E1, estado: 'ACEPTADA', expiraEn: new Date() } });
  return { n1, negocioId, pedido };
}

const webApps = (datos: Record<string, any>) => (datos.reply_markup?.inline_keyboard ?? []).flat().map((b: any) => b.web_app?.url).filter(Boolean);

describe('bot — seguimiento en vivo (SPEC-006 REQ-011, REQ-012)', () => {
  it('al salir en camino envía el pin en vivo a cliente y personal, con botones al mapa; lo mueve y lo detiene al entregar', async () => {
    const { n1, negocioId, pedido } = await escenario();
    const sim = new Simulador(entorno.prisma, '2026-12-01T10:00:00-05:00');
    await sim.ubicacion(D1, 5.068, -75.517, true);
    await sim.botonConfirmado(D1, `dC:${pedido.id}`);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('EN_CAMINO');

    const pines = sim.metodo('sendLocation');
    expect(pines.map((d) => String(d.chat_id)).sort()).toEqual([n1.admin, E1, C1].sort());
    expect(pines.every((d) => d.live_period === 86400 && d.latitude === 5.068)).toBe(true);

    const avisoCliente = sim.llamadas.filter((l) => l.metodo === 'sendMessage' && String(l.datos.chat_id) === C1).pop()!;
    expect(avisoCliente.datos.text).toMatch(/va en camino/);
    expect(webApps(avisoCliente.datos)).toEqual([`${URL_MINIAPP}/?negocio=${negocioId}&modo=cliente&pedido=${pedido.id}`]);
    const alDomiciliario = sim.llamadas.filter((l) => l.metodo === 'sendMessage' && String(l.datos.chat_id) === D1).pop()!;
    expect(alDomiciliario.datos.text).toMatch(/normas de tránsito/);
    expect(webApps(alDomiciliario.datos)).toEqual([`${URL_MINIAPP}/?negocio=${negocioId}&modo=domiciliario&pedido=${pedido.id}`]);

    await sim.ubicacionEditada(D1, 5.0685, -75.515);
    expect(sim.metodo('editMessageLiveLocation').map((d) => String(d.chat_id)).sort()).toEqual([n1.admin, E1, C1].sort());
    expect(sim.metodo('editMessageLiveLocation').every((d) => d.latitude === 5.0685)).toBe(true);

    await sim.botonConfirmado(D1, `dE:${pedido.id}`);
    expect(sim.metodo('stopMessageLiveLocation').map((d) => String(d.chat_id)).sort()).toEqual([n1.admin, E1, C1].sort());
  });

  it('con un consentimiento de ubicación anterior muestra el texto, lo acepta y luego sale en camino', async () => {
    const { pedido } = await escenario('v0');
    const sim = new Simulador(entorno.prisma, '2026-12-01T10:00:00-05:00');
    await sim.ubicacion(D1, 5.068, -75.517, true);
    await sim.boton(D1, `!dC:${pedido.id}`);
    const texto = sim.ultimo(D1);
    expect(texto.texto).toMatch(/Uso de tu ubicación[\s\S]*mayor de 18 años/);
    expect(texto.acciones).toContain(`dU:${pedido.id}`);
    await sim.boton(D1, `dU:${pedido.id}`);
    expect(sim.ultimo(D1).acciones).toContain(`!dC:${pedido.id}`);
    await sim.boton(D1, `!dC:${pedido.id}`);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('EN_CAMINO');
    expect(await entorno.prisma.autorizacionDatos.count({ where: { tipo: 'UBICACION_DOMICILIARIO', version: 'v1' } })).toBe(1);
  });

  it('/despacho ofrece el mapa de domiciliarios al personal', async () => {
    const { negocioId } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(E1, '/despacho');
    const mapa = sim.llamadas.find((l) => l.metodo === 'sendMessage' && String(l.datos.chat_id) === E1 && webApps(l.datos).length);
    expect(webApps(mapa!.datos)).toEqual([`${URL_MINIAPP}/?negocio=${negocioId}&modo=personal&vista=monitoreo`]);
  });

  it('al recibir la ubicación en vivo con un pedido «recogido», ofrece «En camino» de una vez; una ubicación fija explica cómo compartirla en vivo', async () => {
    const { pedido } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.ubicacion(D1, 5.068, -75.517, false);
    expect(sim.metodo('sendMessage').at(-1)!.text).toContain('Compartir mi ubicación en tiempo real');
    await sim.ubicacion(D1, 5.068, -75.517, true);
    const ultimo = sim.metodo('sendMessage').at(-1)!;
    expect(ultimo.reply_markup.inline_keyboard.flat().map((b: any) => b.callback_data)).toEqual([`dC:${pedido.id}`]);
  });

  // Quien también es personal del negocio debe poder abrir la Mini App como cliente desde el catálogo del chat.
  it('/pedir ofrece abrir el catálogo con fotos en la Mini App como cliente', async () => {
    const { negocioId } = await escenario();
    const p = entorno.prisma;
    for (let dia = 0; dia < 7; dia++) await p.horarioAtencion.create({ data: { negocioId, diaSemana: dia, apertura: '06:00', cierre: '23:00' } });
    const categoria = await p.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
    await p.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
    const sim = new Simulador(entorno.prisma);
    await sim.texto(C1, '/pedir');
    const catalogo = sim.llamadas.find((l) => l.metodo === 'sendMessage' && String(l.datos.chat_id) === C1 && webApps(l.datos).length);
    expect(webApps(catalogo!.datos)).toEqual([`${URL_MINIAPP}/?negocio=${negocioId}&modo=cliente`]);
  });
});

describe('bot — «ver estado» y su opción (SPEC-004 REQ-013, SPEC-002 REQ-014)', () => {
  it('el cliente consulta con /ver_estado o escribiendo «ver estado»; el administrador la desactiva con confirmación', async () => {
    const { n1 } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(C1, '/ver_estado');
    expect(sim.ultimo(C1).texto).toMatch(/Arepas de Prueba:\nPedido [0-9A-F]{6}: recogido · \$15\.000/);
    await sim.texto(n1.admin, '/consulta_estado desactivar');
    expect(sim.ultimo(n1.admin).acciones).toEqual(['!cs0', 'x']);
    await sim.boton(n1.admin, '!cs0');
    expect(sim.ultimo(n1.admin).texto).toMatch(/desactivada/);
    await sim.texto(C1, 'Ver estado');
    expect(sim.ultimo(C1).texto).toMatch(/no está activa en este negocio/);
    await sim.texto(E1, '/consulta_estado activar');
    expect(sim.ultimo(E1).texto).toMatch(/No tienes un negocio a cargo/);
  });
});
