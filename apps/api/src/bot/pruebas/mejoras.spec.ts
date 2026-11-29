/**
 * Mejoras pedidas por Camila tras las pruebas (2026-11-28): el bot dice a qué negocio se une la persona y, al salir
 * «en camino», muestra al domiciliario los datos de la entrega. Updates simulados sobre PostgreSQL real; datos sintéticos.
 */
import { Entorno, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { Simulador } from './simulador';

let entorno: Entorno;
const D1 = '900000011';
const NUEVO = '900000055';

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

describe('bot — nombre del negocio al unirse', () => {
  it('con el código de personal o de clientes dice el nombre y la ciudad del negocio', async () => {
    const n1 = await negocioActivo(entorno.prisma, 'Arepas de Prueba', 'Manizales');
    const sim = new Simulador(entorno.prisma);
    await sim.texto(NUEVO, `/start ${n1.codigoPersonal}`);
    expect(sim.ultimo(NUEVO).texto).toContain('«Arepas de Prueba» (Manizales)');
    await sim.texto(NUEVO, '/cancelar');
    await sim.texto(NUEVO, `/start ${n1.codigoClientes}`);
    expect(sim.enviados(NUEVO).map((m) => m.texto).join('\n')).toContain('Vas a registrarte como cliente de «Arepas de Prueba» (Manizales)');
  });
});

describe('bot — datos de la entrega al salir «en camino»', () => {
  it('el mensaje de «en camino» trae productos, cliente, dirección y teléfono', async () => {
    const p = entorno.prisma;
    const n1 = await negocioActivo(p);
    const negocioId = n1.negocio.id;
    const d = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
    await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO' } });
    await p.autorizacionDatos.create({ data: { usuarioId: d.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version: 'v1', mayorEdadConfirmada: true } });
    const pedido = await p.pedido.create({
      data: {
        negocioId, estado: 'RECOGIDO', origen: 'NEGOCIO', domiciliarioTelegramId: D1, telefonoContacto: '+573000000099',
        direccionEntrega: 'Calle 1 # 2-3', referencias: 'Casa azul', puntoEntregaLat: 5.07, puntoEntregaLng: -75.51, total: 11000,
      },
    });
    await p.detallePedido.create({ data: { pedidoId: pedido.id, nombreSnapshot: 'Arepa', precioSnapshot: 6000, cantidad: 1 } });
    await p.asignacion.create({ data: { negocioId, pedidoId: pedido.id, domiciliarioTelegramId: D1, asignadoPorTelegramId: n1.admin, estado: 'ACEPTADA', expiraEn: new Date() } });
    const sim = new Simulador(p);
    await sim.ubicacion(D1, 5.068, -75.517, true);
    await sim.botonConfirmado(D1, `dC:${pedido.id}`);
    const texto = sim.ultimo(D1).texto;
    expect(texto).toContain('Vas «en camino»');
    expect(texto).toContain('1 × Arepa');
    expect(texto).toContain('Cliente: Cliente sin cuenta');
    expect(texto).toContain('Dirección: Calle 1 # 2-3 (Casa azul)');
    expect(texto).toContain('Teléfono: +573000000099');
  });
});
