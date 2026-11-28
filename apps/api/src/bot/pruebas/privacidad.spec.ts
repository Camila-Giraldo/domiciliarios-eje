/**
 * Pruebas del canal Telegram (B2) para /privacidad (SPEC-008, incremento 2) con updates simulados sobre PostgreSQL real.
 * Ninguna llamada sale a Telegram; datos sintéticos.
 */
import { DUENO, Entorno, cmdVinculacion, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { Simulador } from './simulador';

let entorno: Entorno;
const C1 = '900000031';
const E1 = '900000021';
const TEL_C1 = '+573000000031';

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

const aceptacion = { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: 'v1' };

async function escenario(sim: Simulador) {
  const s = sim.deps.servicios;
  await entorno.prisma.festivo.create({ data: { fecha: '2026-12-08', nombre: 'Inmaculada Concepción' } });
  const n1 = await negocioActivo(entorno.prisma);
  await s.pedidos.registrarCliente({
    telegramId: C1, nombreCuenta: 'Cliente Prueba', codigoAcceso: n1.codigoClientes, autorizacion: aceptacion,
    contacto: { viaBotonNativo: true, telegramIdDelContacto: C1, telefono: TEL_C1 },
  });
  const sol = await s.identidad.solicitarVinculacion(cmdVinculacion(n1.codigoPersonal, {
    telegramId: E1, nombreCuenta: 'Empleado Prueba', rol: 'EMPLEADO', contacto: { viaBotonNativo: true, telegramIdDelContacto: E1, telefono: '+573000000021' },
  }));
  if (sol.ok) await s.identidad.aprobarVinculacion(n1.admin, sol.valor.solicitudId, { confirmado: true });
  sim.limpiar();
  return n1;
}

describe('bot — /privacidad del titular (SPEC-008 REQ-021, REQ-022)', () => {
  it('el menú cambia según el papel: cliente, administrador, empleado y dueño', async () => {
    const sim = new Simulador(entorno.prisma, '2026-11-30T10:00:00-05:00');
    const n1 = await escenario(sim);
    await sim.texto(C1, '/privacidad');
    expect(sim.ultimo(C1).acciones).toEqual(['yD', 'yM', 'yQ', 'yR']);
    await sim.texto(n1.admin, '/privacidad');
    expect(sim.ultimo(n1.admin).acciones).toEqual(expect.arrayContaining([`yL:n:${n1.negocio.id}`, `yE:${n1.negocio.id}`]));
    await sim.texto(E1, '/privacidad');
    expect(sim.ultimo(E1).acciones.some((a) => a.startsWith('yL') || a.startsWith('yE'))).toBe(false);
    await sim.texto(DUENO.telegramId, '/privacidad');
    expect(sim.ultimo(DUENO.telegramId).acciones).toContain('yL:p');
  });

  it('el cliente ve sus datos y recibe la copia exacta de su autorización', async () => {
    const sim = new Simulador(entorno.prisma, '2026-11-30T10:00:00-05:00');
    await escenario(sim);
    await sim.texto(C1, '/privacidad');
    await sim.boton(C1, 'yD');
    const datos = sim.ultimo(C1);
    expect(datos.texto).toContain('Cliente Prueba');
    expect(datos.texto).toContain(TEL_C1);
    await sim.boton(C1, datos.acciones[0]);
    expect(sim.ultimo(C1).texto).toMatch(/Copia de la autorización[\s\S]*Arepas de Prueba[\s\S]*mayor de 18 años/);
  });

  it('reclamo de supresión por chat: acuse con código, el administrador lo ve y lo aprueba con confirmación', async () => {
    const sim = new Simulador(entorno.prisma, '2026-11-30T10:00:00-05:00');
    const n1 = await escenario(sim);
    await sim.texto(C1, '/privacidad');
    await sim.boton(C1, 'yR');
    expect(sim.ultimo(C1).acciones).toEqual(['yO:CN', 'yO:CT', 'yO:SU', 'yO:RE']);
    await sim.boton(C1, 'yO:SU');
    await sim.texto(C1, 'Quiero que borren mis datos');
    expect(sim.ultimo(C1).texto).toMatch(/Código de trámite: PRIV-\d{6}[\s\S]*2026-12-22/);

    const aviso = sim.ultimo(n1.admin);
    expect(aviso.texto).toContain('Quiero que borren mis datos');
    await sim.boton(n1.admin, aviso.acciones[0]);
    expect(sim.ultimo(n1.admin).texto).toContain('Cliente Prueba');
    await sim.botonConfirmado(n1.admin, sim.accion(n1.admin, 'yAp:'));
    expect(sim.ultimo(n1.admin).texto).toMatch(/aprobado y aplicado/);
    expect(sim.ultimo(C1).texto).toMatch(/fue aprobado y ya se aplicó la supresión de datos/);
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n1.negocio.id } })).toBe(0);
  });

  it('corrección de teléfono: el número nuevo llega por el botón nativo y no queda en la sesión; escrito a mano no', async () => {
    const sim = new Simulador(entorno.prisma, '2026-11-30T10:00:00-05:00');
    const n1 = await escenario(sim);
    await sim.boton(C1, 'yR');
    await sim.boton(C1, 'yO:CT');
    await sim.texto(C1, 'Cambié de número');
    await sim.texto(C1, '+573000000099');
    expect(sim.ultimo(C1).texto).toMatch(/no se acepta escrito a mano/);
    await sim.contacto(C1, '573000000032');
    expect(sim.enviados(C1).some((m) => /Código de trámite/.test(m.texto))).toBe(true);
    expect(JSON.stringify((await entorno.prisma.sesionBot.findUniqueOrThrow({ where: { telegramId: C1 } })).datos)).not.toContain('573000000032');
    const tramite = await entorno.prisma.tramitePrivacidad.findFirstOrThrow();
    expect(tramite).toMatchObject({ objeto: 'CORRECCION_TELEFONO', valorNuevo: '+573000000032', negocioId: n1.negocio.id });
  });

  it('subsanación: el administrador la pide con motivo y el cliente la completa desde «Mis trámites»', async () => {
    const sim = new Simulador(entorno.prisma, '2026-11-30T10:00:00-05:00');
    const n1 = await escenario(sim);
    await sim.boton(C1, 'yR');
    await sim.boton(C1, 'yO:RE');
    await sim.texto(C1, 'Revoco');
    const tramite = await entorno.prisma.tramitePrivacidad.findFirstOrThrow();
    await sim.boton(n1.admin, `ySu:${tramite.id}`);
    await sim.texto(n1.admin, 'Indica desde cuándo');
    expect(sim.ultimo(C1).texto).toMatch(/está incompleto: Indica desde cuándo[\s\S]*2027-01-30/);
    await sim.boton(C1, 'yM');
    await sim.boton(C1, `yS:${tramite.id}`);
    await sim.texto(C1, 'Desde hoy');
    expect(sim.ultimo(C1).texto).toMatch(/volvió a estar en trámite/);
    expect((await entorno.prisma.tramitePrivacidad.findUniqueOrThrow({ where: { id: tramite.id } })).estado).toBe('EN_TRAMITE');
  });
});

describe('bot — /privacidad del Responsable (SPEC-008 REQ-022)', () => {
  it('el dueño niega con motivo el reclamo de un empleado y el empleado recibe la indicación de la SIC', async () => {
    const sim = new Simulador(entorno.prisma, '2026-11-30T10:00:00-05:00');
    await escenario(sim);
    await sim.boton(E1, 'yR');
    expect(sim.ultimo(E1).acciones).toContain('yO:RU');
    await sim.boton(E1, 'yO:CN');
    await sim.texto(E1, 'Empleado Corregido');
    await sim.texto(E1, 'Mi nombre está mal escrito');
    await sim.boton(DUENO.telegramId, 'yL:p');
    await sim.boton(DUENO.telegramId, sim.accion(DUENO.telegramId, 'yV:'));
    const vista = sim.ultimo(DUENO.telegramId);
    expect(vista.texto).toContain('Valor nuevo: Empleado Corregido');
    expect(vista.texto).not.toContain('Cliente Prueba');
    await sim.boton(DUENO.telegramId, sim.accion(DUENO.telegramId, 'yNe:'));
    await sim.texto(DUENO.telegramId, 'El nombre ya coincide con el documento');
    await sim.boton(DUENO.telegramId, '!yNz');
    expect(sim.ultimo(E1).texto).toMatch(/negado[\s\S]*Superintendencia de Industria y Comercio/);
  });

  it('el administrador registra un trámite recibido por correo y recibe el código y la fecha límite', async () => {
    const sim = new Simulador(entorno.prisma, '2026-12-10T10:00:00-05:00');
    const n1 = await escenario(sim);
    await sim.boton(n1.admin, `yE:${n1.negocio.id}`);
    await sim.texto(n1.admin, 'Persona Correo');
    await sim.texto(n1.admin, 'persona@correo.prueba');
    await sim.boton(n1.admin, 'yT:SU');
    await sim.texto(n1.admin, 'Borren mis datos');
    await sim.texto(n1.admin, '2026-12-04');
    expect(sim.ultimo(n1.admin).texto).toMatch(/Trámite PRIV-\d{6} registrado\. Fecha límite de respuesta: 2026-12-28/);
  });

  it('el empleado no puede abrir trámites de clientes aunque conozca el botón', async () => {
    const sim = new Simulador(entorno.prisma, '2026-11-30T10:00:00-05:00');
    const n1 = await escenario(sim);
    await sim.boton(C1, 'yR');
    await sim.boton(C1, 'yO:SU');
    await sim.texto(C1, 'Borren');
    const tramite = await entorno.prisma.tramitePrivacidad.findFirstOrThrow();
    await sim.boton(E1, `yV:${tramite.id}`);
    expect(sim.ultimo(E1).texto).toMatch(/responsabilidad exclusiva del Responsable/);
    await sim.boton(E1, `yL:n:${n1.negocio.id}`);
    expect(sim.ultimo(E1).texto).toMatch(/responsabilidad exclusiva del Responsable/);
  });
});
