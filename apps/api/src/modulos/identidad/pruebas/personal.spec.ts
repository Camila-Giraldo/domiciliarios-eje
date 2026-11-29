/**
 * Pruebas de S3 del incremento 4: suspensión, eliminación y reactivación de personal (SPEC-001/REQ-016, TC-186 a TC-192).
 * PostgreSQL real (Testcontainers), datos sintéticos y oráculos aprobados por Camila el 2026-11-28.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, crearServicio, levantarBase, limpiar, negocioActivo, cmdVinculacion } from './apoyo';
import { ErrorIdentidad, LARGO_MAXIMO_MOTIVO } from '../identidad.contrato';
import { DespachoServicio } from '../../despacho/despacho.contrato';
import { PrivacidadServicio } from '../../privacidad/privacidad.contrato';

let entorno: Entorno;
const E1 = '900000021';
const D1 = '900000011';
const X = '900000041';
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

async function vincular(p: PrismaClient, negocioId: string, telegramId: string, nombre: string, rol: 'EMPLEADO' | 'DOMICILIARIO' | 'ADMIN') {
  const u = (await p.usuario.findUnique({ where: { telegramId } })) ?? (await p.usuario.create({ data: { telegramId, nombreCuenta: nombre } }));
  const v = await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: u.id, rol, disponible: rol === 'DOMICILIARIO' } });
  if (rol === 'DOMICILIARIO') {
    await p.autorizacionDatos.create({ data: { usuarioId: u.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version: 'v1', mayorEdadConfirmada: true } });
  }
  return v;
}

async function escenario(p: PrismaClient) {
  const n1 = await negocioActivo(p);
  const n2 = await negocioActivo(p, 'Negocio B', 'Manizales', '900000003');
  const e1 = await vincular(p, n1.negocio.id, E1, 'Empleado Prueba', 'EMPLEADO');
  const d1 = await vincular(p, n1.negocio.id, D1, 'Domiciliario Uno', 'DOMICILIARIO');
  const admin = await p.vinculacionPersonal.findFirstOrThrow({ where: { negocioId: n1.negocio.id, rol: 'ADMIN' } });
  return { n1, n2, e1, d1, admin, negocioId: n1.negocio.id };
}

describe('identidad — suspender, eliminar y reactivar personal (SPEC-001 REQ-016)', () => {
  it('AC-021 / TC-186: suspender con motivo deja la vinculación suspendida, audita, avisa y quita el acceso', async () => {
    const x = await escenario(entorno.prisma);
    const { servicio, notificador } = crearServicio(entorno.prisma);
    expect(await servicio.suspenderPersonal(x.n1.admin, x.e1.id, MOTIVO, { confirmado: true })).toEqual({ ok: true });
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: x.e1.id } })).estado).toBe('SUSPENDIDA');
    expect(await entorno.prisma.eventoAuditoria.findFirst({ where: { entidadId: x.e1.id, accion: 'SUSPENDER' } })).toMatchObject({
      negocioId: x.negocioId, entidad: 'VinculacionPersonal', motivo: MOTIVO, fechaHora: new Date('2026-12-01T10:00:00-05:00'),
    });
    expect(notificador.para(E1)).toEqual([expect.objectContaining({ plantilla: 'personal_suspendido', datos: expect.objectContaining({ motivo: MOTIVO }) })]);
    const despacho = new DespachoServicio(entorno.prisma, notificador, { ahora: () => new Date('2026-12-01T10:00:00-05:00') }, { info() {}, error() {} });
    expect(await despacho.consolaDespacho(E1, x.negocioId)).toMatchObject({ ok: false, error: 'SIN_PERMISO' });
    const lista = await servicio.listarPersonal(x.n1.admin, x.negocioId);
    expect(lista.ok && lista.valor.find((v) => v.vinculacionId === x.e1.id)).toMatchObject({ estado: 'SUSPENDIDA', rol: 'EMPLEADO', nombreCuenta: 'Empleado Prueba' });
  });

  it('BR-007 / TC-187: motivo obligatorio de 1 a 300 caracteres y confirmación previa', async () => {
    const x = await escenario(entorno.prisma);
    const { servicio } = crearServicio(entorno.prisma);
    expect(await servicio.suspenderPersonal(x.n1.admin, x.e1.id, '   ', { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.MOTIVO_REQUERIDO });
    expect(await servicio.eliminarPersonal(x.n1.admin, x.e1.id, '', { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.MOTIVO_REQUERIDO });
    expect(await servicio.suspenderPersonal(x.n1.admin, x.e1.id, MOTIVO, { confirmado: false })).toMatchObject({ ok: false, error: ErrorIdentidad.CONFIRMACION_REQUERIDA });
    expect(await servicio.suspenderPersonal(x.n1.admin, x.e1.id, 'm'.repeat(LARGO_MAXIMO_MOTIVO + 1), { confirmado: true }))
      .toMatchObject({ ok: false, error: ErrorIdentidad.MOTIVO_MUY_LARGO });
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: x.e1.id } })).estado).toBe('ACTIVA');
    expect(LARGO_MAXIMO_MOTIVO).toBe(300);
    expect(await servicio.suspenderPersonal(x.n1.admin, x.e1.id, 'm'.repeat(300), { confirmado: true })).toEqual({ ok: true });
  });

  it('AC-022 / TC-188: eliminar desvincula, conserva el nombre en la trazabilidad y deja libre para postularse', async () => {
    const x = await escenario(entorno.prisma);
    const p0 = await entorno.prisma.pedido.create({ data: { negocioId: x.negocioId, estado: 'ENTREGADO', domiciliarioTelegramId: D1, total: 1000 } });
    await entorno.prisma.trazabilidadEstadoPedido.create({ data: { pedidoId: p0.id, estadoAnterior: 'EN_CAMINO', estadoNuevo: 'ENTREGADO', actorTelegramId: D1, fechaHora: new Date() } });
    const { servicio, notificador } = crearServicio(entorno.prisma);
    expect(await servicio.eliminarPersonal(x.n1.admin, x.d1.id, MOTIVO, { confirmado: true })).toEqual({ ok: true });
    expect(await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: x.d1.id } })).toMatchObject({
      estado: 'ELIMINADA', terminadaEn: new Date('2026-12-01T10:00:00-05:00'), disponible: false,
    });
    expect(await entorno.prisma.eventoAuditoria.findFirst({ where: { entidadId: x.d1.id, accion: 'ELIMINAR' } })).toMatchObject({ motivo: MOTIVO });
    expect(notificador.para(D1).map((m) => m.plantilla)).toEqual(['personal_eliminado']);
    const lista = await servicio.listarPersonal(x.n1.admin, x.negocioId);
    expect(lista.ok && lista.valor.map((v) => v.vinculacionId)).not.toContain(x.d1.id);
    // El nombre se conserva: la cuenta sigue existiendo y la trazabilidad apunta a ella.
    const traza = await entorno.prisma.trazabilidadEstadoPedido.findFirstOrThrow({ where: { pedidoId: p0.id } });
    expect((await entorno.prisma.usuario.findUniqueOrThrow({ where: { telegramId: traza.actorTelegramId! } })).nombreCuenta).toBe('Domiciliario Uno');
    expect(await servicio.reactivarPersonal(x.n1.admin, x.d1.id, { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.ESTADO_NO_PERMITE });
    expect(await servicio.solicitarVinculacion(cmdVinculacion(x.n2.codigoPersonal))).toMatchObject({ ok: true });
  });

  it('AC-026 / TC-189: reactivar con confirmación devuelve el acceso, audita y avisa; solo a un suspendido', async () => {
    const x = await escenario(entorno.prisma);
    const { servicio, notificador } = crearServicio(entorno.prisma);
    await servicio.suspenderPersonal(x.n1.admin, x.e1.id, MOTIVO, { confirmado: true });
    expect(await servicio.reactivarPersonal(x.n1.admin, x.e1.id, { confirmado: false })).toMatchObject({ ok: false, error: ErrorIdentidad.CONFIRMACION_REQUERIDA });
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: x.e1.id } })).estado).toBe('SUSPENDIDA');
    expect(await servicio.reactivarPersonal(x.n1.admin, x.e1.id, { confirmado: true })).toEqual({ ok: true });
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: x.e1.id } })).estado).toBe('ACTIVA');
    expect(await entorno.prisma.eventoAuditoria.findFirst({ where: { entidadId: x.e1.id, accion: 'REACTIVAR' } })).toMatchObject({ actorId: expect.any(String) });
    expect(notificador.para(E1).map((m) => m.plantilla)).toEqual(['personal_suspendido', 'personal_reactivado']);
    const despacho = new DespachoServicio(entorno.prisma, notificador, { ahora: () => new Date('2026-12-01T10:00:00-05:00') }, { info() {}, error() {} });
    expect(await despacho.consolaDespacho(E1, x.negocioId)).toMatchObject({ ok: true });
    expect(await servicio.reactivarPersonal(x.n1.admin, x.e1.id, { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.ESTADO_NO_PERMITE });
  });

  it('AC-027 / TC-190: el domiciliario suspendido no aparece para asignar ni puede ponerse disponible; sí consulta sus datos', async () => {
    const x = await escenario(entorno.prisma);
    const { servicio, notificador, reloj, registro } = crearServicio(entorno.prisma);
    await servicio.suspenderPersonal(x.n1.admin, x.d1.id, MOTIVO, { confirmado: true });
    const despacho = new DespachoServicio(entorno.prisma, notificador, reloj, registro);
    const consola = await despacho.consolaDespacho(E1, x.negocioId);
    expect(consola.ok && consola.valor.domiciliarios.map((d) => d.telegramId)).not.toContain(D1);
    expect((await despacho.cambiarDisponibilidad(D1, true, true)).ok).toBe(false);
    const privacidad = new PrivacidadServicio(entorno.prisma, notificador, reloj, registro);
    expect(await privacidad.consultarMisDatos(D1)).toMatchObject({ ok: true });
  });

  it('TC-191: solo el administrador del negocio, y solo sobre empleados y domiciliarios', async () => {
    const x = await escenario(entorno.prisma);
    const { servicio } = crearServicio(entorno.prisma);
    for (const actor of [E1, D1, x.n2.admin]) {
      expect(await servicio.suspenderPersonal(actor, x.e1.id, MOTIVO, { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.SIN_PERMISO });
      expect(await servicio.eliminarPersonal(actor, x.e1.id, MOTIVO, { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.SIN_PERMISO });
    }
    expect(await servicio.listarPersonal(x.n2.admin, x.negocioId)).toMatchObject({ ok: false, error: ErrorIdentidad.SIN_PERMISO });
    expect(await servicio.suspenderPersonal(x.n1.admin, x.admin.id, MOTIVO, { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.ROL_NO_PERMITIDO });
    expect(await servicio.eliminarPersonal(x.n1.admin, x.admin.id, MOTIVO, { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.ROL_NO_PERMITIDO });
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: x.e1.id } })).estado).toBe('ACTIVA');
  });

  it('TC-192: con varios papeles en el negocio se suspende solo uno', async () => {
    const x = await escenario(entorno.prisma);
    const comoEmpleado = await vincular(entorno.prisma, x.negocioId, X, 'Persona Doble', 'EMPLEADO');
    const comoDomiciliario = await vincular(entorno.prisma, x.negocioId, X, 'Persona Doble', 'DOMICILIARIO');
    const { servicio, notificador, reloj, registro } = crearServicio(entorno.prisma);
    expect(await servicio.suspenderPersonal(x.n1.admin, comoDomiciliario.id, MOTIVO, { confirmado: true })).toEqual({ ok: true });
    expect((await entorno.prisma.vinculacionPersonal.findUniqueOrThrow({ where: { id: comoEmpleado.id } })).estado).toBe('ACTIVA');
    const despacho = new DespachoServicio(entorno.prisma, notificador, reloj, registro);
    const consola = await despacho.consolaDespacho(X, x.negocioId);
    expect(consola.ok && consola.valor.domiciliarios.map((d) => d.telegramId)).not.toContain(X);
  });
});
