/**
 * Pruebas del canal Telegram (B2) del incremento 7: el aviso de confirmación de recibido llega con sus botones y el
 * cliente responde desde el chat (SPEC-006 AC-076 a AC-078; TC-237 a TC-239). Updates simulados; datos sintéticos.
 */
import { Entorno, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { Simulador } from './simulador';

let entorno: Entorno;
const D1 = '900000011';
const C1 = '900000031';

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

async function escenario() {
  const p = entorno.prisma;
  const n1 = await negocioActivo(p);
  const negocioId = n1.negocio.id;
  const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO' } });
  const c = await p.usuario.create({ data: { telegramId: C1, nombreCuenta: 'Cliente Uno' } });
  await p.clienteNegocio.create({ data: { negocioId, usuarioId: c.id, telefonoVerificado: '+573000000031' } });
  const efectivo = await p.formaPagoNegocio.create({ data: { negocioId, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: true } });
  const pedido = await p.pedido.create({ data: { negocioId, estado: 'EN_CAMINO', clienteTelegramId: C1, domiciliarioTelegramId: D1, total: 11000, formaPagoId: efectivo.id } });
  await p.asignacion.create({ data: { negocioId, pedidoId: pedido.id, domiciliarioTelegramId: D1, asignadoPorTelegramId: n1.admin, estado: 'ACEPTADA', expiraEn: new Date() } });
  return { n1, pedido };
}

describe('bot — confirmación de recibido', () => {
  it('al entregar y cobrar, el cliente recibe el aviso con lo cobrado y confirma desde el chat', async () => {
    const { pedido } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.botonConfirmado(D1, `dQ:${pedido.id}`);
    const aviso = sim.ultimo(C1);
    expect(aviso.texto).toContain('cobró $11.000');
    expect(aviso.texto).toContain('¿Lo recibiste?');
    expect(aviso.acciones).toEqual([`qR:${pedido.id}`, `qN:${pedido.id}`]);
    await sim.boton(C1, `qR:${pedido.id}`);
    expect(sim.ultimo(C1).texto).toMatch(/gracias/i);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).confirmacionCliente).toBe('CONFIRMADO');
    await sim.boton(C1, `qN:${pedido.id}`);
    expect(sim.ultimo(C1).texto).toMatch(/ya habías respondido/i);
  });

  it('«No lo recibí» avisa al administrador del negocio', async () => {
    const { n1, pedido } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.botonConfirmado(D1, `dQ:${pedido.id}`);
    await sim.boton(C1, `qN:${pedido.id}`);
    expect(sim.ultimo(C1).texto).toMatch(/avisamos al negocio/i);
    expect(sim.ultimo(n1.admin).texto).toContain('dice que no recibió');
    expect(sim.ultimo(n1.admin).texto).toContain('Domiciliario Uno');
  });
});
