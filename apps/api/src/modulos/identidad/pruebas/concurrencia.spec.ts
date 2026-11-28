/**
 * Concurrencia del módulo identidad (SPEC-001 AC-015, TC-015). PostgreSQL real con Testcontainers.
 */
import { Entorno, cmdVinculacion, crearServicio, levantarBase, limpiar, negocioActivo } from './apoyo';
import { ErrorIdentidad } from '../identidad.contrato';

let entorno: Entorno;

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

it('AC-015 / TC-015: dos postulaciones simultáneas de domiciliario a negocios distintos dejan una sola pendiente', async () => {
  const n1 = await negocioActivo(entorno.prisma, 'Negocio Uno', 'Manizales', '900000002');
  const n2 = await negocioActivo(entorno.prisma, 'Negocio Dos', 'Manizales', '900000003');
  const { servicio } = crearServicio(entorno.prisma);
  const resultados = await Promise.all([
    servicio.solicitarVinculacion(cmdVinculacion(n1.codigoPersonal)),
    servicio.solicitarVinculacion(cmdVinculacion(n2.codigoPersonal)),
  ]);
  expect(resultados.filter((r) => r.ok)).toHaveLength(1);
  expect(resultados.filter((r) => !r.ok && r.error === ErrorIdentidad.EXCLUSIVIDAD_DOMICILIARIO)).toHaveLength(1);
  expect(await entorno.prisma.solicitudVinculacion.count({ where: { estado: 'PENDIENTE' } })).toBe(1);
});
