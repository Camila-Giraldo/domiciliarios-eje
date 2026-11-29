/**
 * Pruebas del canal Telegram (B2) del incremento 6: cantidad en /catalogo, aviso de productos sin cantidad y tope del
 * carrito en el chat (SPEC-003 AC-017, AC-020, AC-021; TC-221, TC-224, TC-225). Updates simulados; datos sintéticos.
 */
import { Entorno, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { Simulador } from './simulador';

let entorno: Entorno;
const E1 = '900000021';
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
  for (let dia = 0; dia < 7; dia++) await p.horarioAtencion.create({ data: { negocioId, diaSemana: dia, apertura: '06:00', cierre: '23:00' } });
  const e = await p.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e.id, rol: 'EMPLEADO' } });
  const c = await p.usuario.create({ data: { telegramId: C1, nombreCuenta: 'Cliente Uno' } });
  await p.clienteNegocio.create({ data: { negocioId, usuarioId: c.id, telefonoVerificado: '+573000000031' } });
  const categoria = await p.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  const arepa = await p.producto.create({
    data: { negocioId, categoriaId: categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000, cantidadDisponible: 3, cantidadApartada: 2, cantidadRegistrada: true },
  });
  const jugo = await p.producto.create({ data: { negocioId, categoriaId: categoria.id, nombre: 'Jugo', nombreNormalizado: 'jugo', precio: 4000 } });
  return { negocioId, arepa, jugo };
}

describe('bot — inventario', () => {
  it('/catalogo muestra disponibles y apartadas, avisa los productos sin cantidad y permite cambiarla con confirmación', async () => {
    const { arepa, jugo } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(E1, '/catalogo');
    const textos = sim.enviados(E1).map((m) => m.texto).join('\n');
    expect(textos).toContain('Productos sin cantidad registrada: Jugo');
    expect(textos).toContain('3 disponibles · 2 apartadas');
    expect(textos).toMatch(/Jugo.*sin cantidad/);
    expect(sim.enviados(E1).flatMap((m) => m.acciones)).toContain(`kQ:${arepa.id}`);
    await sim.boton(E1, `kQ:${jugo.id}`);
    await sim.texto(E1, '8');
    expect(sim.ultimo(E1).texto).toMatch(/0 a 8/);
    await sim.boton(E1, sim.ultimo(E1).acciones.find((a) => a.startsWith('!'))!);
    expect(await entorno.prisma.producto.findUniqueOrThrow({ where: { id: jugo.id } })).toMatchObject({ cantidadDisponible: 8, cantidadRegistrada: true });
  });

  it('en el chat el cliente no puede agregar más unidades de las disponibles', async () => {
    const { arepa } = await escenario();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(C1, '/pedir');
    for (let i = 0; i < 3; i++) await sim.boton(C1, `c+:${arepa.id}`);
    await sim.boton(C1, `c+:${arepa.id}`);
    expect(sim.ultimo(C1).texto).toContain('Solo quedan 3 de Arepa');
    const sesion = await entorno.prisma.sesionBot.findUniqueOrThrow({ where: { telegramId: C1 } });
    expect((sesion.datos as { carrito: Record<string, number> }).carrito[arepa.id]).toBe(3);
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: arepa.id } })).cantidadApartada).toBe(2);
  });
});
