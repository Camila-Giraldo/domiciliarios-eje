/**
 * Pruebas rojas del módulo privacidad (SPEC-008 v1.2, incremento 2). Casos: qa/casos/TC-privacidad.md (TC-121 a TC-147),
 * oráculos aprobados por Camila el 2026-11-28 (qa/oraculos-pendientes.md). PostgreSQL real (Testcontainers); datos sintéticos.
 */
import { PrismaClient } from '@prisma/client';
import {
  DUENO, Entorno, NotificadorEspia, RegistroEspia, RelojFijo, cmdVinculacion, levantarBase, limpiar, negocioActivo,
} from '../../identidad/pruebas/apoyo';
import { IdentidadServicio } from '../../identidad/identidad.contrato';
import { PedidosServicio } from '../../pedidos/pedidos.contrato';
import { SeguimientoServicio } from '../../seguimiento/seguimiento.contrato';
import { ErrorPrivacidad, PrivacidadServicio } from '../privacidad.contrato';

let entorno: Entorno;
const C1 = '900000031';
const TEL_C1 = '+573000000031';
const E1 = '900000021';
const D1 = '900000011';
const DIRECCION = 'Calle Prueba 12-34';
const LUNES = '2026-11-30T10:00:00-05:00';

function crear(prisma: PrismaClient, momento = LUNES) {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date(momento));
  return {
    servicio: new PrivacidadServicio(prisma, notificador, reloj, registro),
    identidad: new IdentidadServicio(prisma, notificador, reloj, registro),
    pedidos: new PedidosServicio(prisma, notificador, reloj, registro),
    seguimiento: new SeguimientoServicio(prisma, notificador, reloj, registro),
    notificador, registro, reloj,
  };
}

const aceptacion = { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: 'v1' };

async function registrarCliente(ctx: ReturnType<typeof crear>, codigoClientes: string, telegramId = C1, telefono = TEL_C1) {
  const r = await ctx.pedidos.registrarCliente({
    telegramId, nombreCuenta: 'Cliente Prueba', codigoAcceso: codigoClientes, autorizacion: aceptacion,
    contacto: { viaBotonNativo: true, telegramIdDelContacto: telegramId, telefono },
  });
  expect(r.ok).toBe(true);
}

async function vincular(ctx: ReturnType<typeof crear>, n: Awaited<ReturnType<typeof negocioActivo>>, telegramId: string, rol: 'EMPLEADO' | 'DOMICILIARIO', nombre: string) {
  const s = await ctx.identidad.solicitarVinculacion(cmdVinculacion(n.codigoPersonal, {
    telegramId, nombreCuenta: nombre, rol,
    contacto: { viaBotonNativo: true, telegramIdDelContacto: telegramId, telefono: `+57300000${telegramId.slice(-4)}` },
  }));
  expect(s.ok).toBe(true);
  if (!s.ok) return;
  expect((await ctx.identidad.aprobarVinculacion(n.admin, s.valor.solicitudId, { confirmado: true })).ok).toBe(true);
}

/** N1 con E1, D1 y C1 registrados por sus flujos; N2 aparte; festivo 2026-12-08. */
async function escenario(ctx: ReturnType<typeof crear>, opciones: { c1EnN2?: boolean } = {}) {
  const p = entorno.prisma;
  await p.festivo.create({ data: { fecha: '2026-12-08', nombre: 'Inmaculada Concepción' } });
  const n1 = await negocioActivo(p);
  const n2 = await negocioActivo(p, 'Negocio B', 'Manizales', '900000003');
  await vincular(ctx, n1, E1, 'EMPLEADO', 'Empleado Prueba');
  await vincular(ctx, n1, D1, 'DOMICILIARIO', 'Domiciliario Prueba');
  await registrarCliente(ctx, n1.codigoClientes);
  if (opciones.c1EnN2) await registrarCliente(ctx, n2.codigoClientes);
  ctx.notificador.mensajes.length = 0;
  return { n1, n2 };
}

async function pedidoDe(negocioId: string, estado: 'EN_CAMINO' | 'ENTREGADO' | 'RECIBIDO', creadoEn = new Date(LUNES)) {
  return entorno.prisma.pedido.create({
    data: {
      negocioId, estado, clienteTelegramId: C1, direccionEntrega: DIRECCION, referencias: 'Casa azul',
      puntoEntregaLat: 5.07, puntoEntregaLng: -75.51, total: 15000, creadoEn,
    },
  });
}

const numeroDe = (codigo: string) => Number(codigo.replace(/\D/g, ''));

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

describe('privacidad — autorizaciones y consulta de datos (REQ-021)', () => {
  it('AC-001 / TC-121: los textos se leen completos con la declaración de mayoría de edad y la aceptación queda con su versión', async () => {
    const ctx = crear(entorno.prisma);
    const n1 = await negocioActivo(entorno.prisma);
    expect((await ctx.identidad.textoAutorizacion('GENERAL_PLATAFORMA')).texto).toMatch(/mayor de 18 años/);
    expect((await ctx.pedidos.textoAutorizacionCliente(n1.negocio.id)).texto).toMatch(/mayor de 18 años/);
    await registrarCliente(ctx, n1.codigoClientes);
    const r = await ctx.servicio.consultarMisDatos(C1);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valor.autorizaciones).toEqual([expect.objectContaining({ tipo: 'CLIENTE_NEGOCIO', version: 'v1', negocio: 'Arepas de Prueba', revocada: false })]);
  });

  it('AC-002 / TC-122: sin mayoría de edad o sin aceptar no se guarda ningún dato', async () => {
    const ctx = crear(entorno.prisma);
    const n1 = await negocioActivo(entorno.prisma);
    for (const autorizacion of [{ ...aceptacion, mayorDeEdad: false }, { ...aceptacion, aceptaTratamiento: false }]) {
      const r = await ctx.pedidos.registrarCliente({
        telegramId: C1, nombreCuenta: 'Cliente Prueba', codigoAcceso: n1.codigoClientes, autorizacion,
        contacto: { viaBotonNativo: true, telegramIdDelContacto: C1, telefono: TEL_C1 },
      });
      expect(r.ok).toBe(false);
    }
    expect(await ctx.servicio.consultarMisDatos(C1)).toMatchObject({ ok: false, error: ErrorPrivacidad.NO_ENCONTRADO });
    expect(await entorno.prisma.usuario.count({ where: { telegramId: C1 } })).toBe(0);
  });

  it('AC-003 / TC-123: el titular ve todos sus datos, autorizaciones con fecha y versión, y sus pedidos', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx, { c1EnN2: true });
    await pedidoDe(n1.negocio.id, 'ENTREGADO');
    const c = await ctx.servicio.consultarMisDatos(C1);
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(c.valor).toMatchObject({ nombreCuenta: 'Cliente Prueba', telefono: TEL_C1 });
    expect(c.valor.negociosCliente.map((x) => x.nombreComercial).sort()).toEqual(['Arepas de Prueba', 'Negocio B']);
    expect(c.valor.autorizaciones).toHaveLength(2);
    for (const a of c.valor.autorizaciones) {
      expect(a).toMatchObject({ tipo: 'CLIENTE_NEGOCIO', version: 'v1' });
      expect(a.fechaAceptacion).toBeInstanceOf(Date);
    }
    expect(c.valor.pedidos).toEqual([expect.objectContaining({ negocio: 'Arepas de Prueba', direccion: DIRECCION })]);
    const e = await ctx.servicio.consultarMisDatos(E1);
    expect(e.ok).toBe(true);
    if (!e.ok) return;
    expect(e.valor.vinculos).toEqual([expect.objectContaining({ nombreComercial: 'Arepas de Prueba', rol: 'EMPLEADO' })]);
    expect(e.valor.autorizaciones.map((a) => a.tipo)).toContain('GENERAL_PLATAFORMA');
  });

  it('AC-004 / TC-124: la copia es el texto exacto aceptado aunque el texto vigente haya cambiado', async () => {
    const ctx = crear(entorno.prisma);
    const n1 = await negocioActivo(entorno.prisma);
    await registrarCliente(ctx, n1.codigoClientes);
    await entorno.prisma.negocio.update({ where: { id: n1.negocio.id }, data: { correoHabeasData: 'nuevo@negocio.prueba' } });
    const datos = await ctx.servicio.consultarMisDatos(C1);
    if (!datos.ok) throw new Error('sin datos');
    const copia = await ctx.servicio.copiaAutorizacion(C1, datos.valor.autorizaciones[0].autorizacionId);
    expect(copia).toMatchObject({ ok: true, valor: { tipo: 'CLIENTE_NEGOCIO', version: 'v1' } });
    if (!copia.ok) return;
    expect(copia.valor.texto).toContain('datos@negocio.prueba');
    expect(copia.valor.texto).not.toContain('nuevo@negocio.prueba');
    expect(copia.valor.texto).toMatch(/mayor de 18 años/);
  });

  it('AC-005 / TC-125: nadie ve los datos ni la copia de la autorización de otro titular', async () => {
    const ctx = crear(entorno.prisma);
    await escenario(ctx);
    const datos = await ctx.servicio.consultarMisDatos(C1);
    if (!datos.ok) throw new Error('sin datos');
    const r = await ctx.servicio.copiaAutorizacion(E1, datos.valor.autorizaciones[0].autorizacionId);
    expect(r).toMatchObject({ ok: false, error: ErrorPrivacidad.SIN_PERMISO });
    expect(JSON.stringify(r)).not.toContain('Cliente Prueba');
    expect(ctx.registro.lineas.some((l) => /alerta/i.test(l))).toBe(true);
    expect(ctx.registro.lineas.join('\n')).not.toMatch(/900000031|\+573000000031/);
  });
});

describe('privacidad — consultas y reclamos (REQ-022)', () => {
  it('AC-006 / TC-126: la consulta recibe código, responsable y plazo de 10 días hábiles sin el festivo', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'CONSULTA', descripcion: '¿Para qué usan mis datos?' });
    expect(r).toMatchObject({ ok: true, valor: { fechaLimite: '2026-12-15', diferida: false } });
    if (!r.ok) return;
    expect(r.valor.codigo).toMatch(/^PRIV-\d{6}$/);
    const lista = await ctx.servicio.listarTramites(n1.admin, { negocioId: n1.negocio.id });
    expect(lista).toMatchObject({ ok: true, valor: [expect.objectContaining({ codigo: r.valor.codigo, tipo: 'CONSULTA', estado: 'REGISTRADO', marcaActiva: false })] });
    expect(ctx.notificador.para(C1)).toEqual([expect.objectContaining({ plantilla: 'tramite_recibido', datos: expect.objectContaining({ codigo: r.valor.codigo, fechaLimite: '2026-12-15', dias: '10', prorroga: '5' }) })]);
    expect(ctx.notificador.para(n1.admin)).toEqual([expect.objectContaining({ plantilla: 'tramite_nuevo', datos: expect.objectContaining({ codigo: r.valor.codigo }) })]);
  });

  it('AC-007 / TC-127: los reclamos reciben códigos consecutivos, 15 días hábiles y van a su Responsable', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const a = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren mis datos' });
    const b = await ctx.servicio.radicar({ titularTelegramId: E1, ambito: { plataforma: true }, tipo: 'RECLAMO', objeto: 'CORRECCION_NOMBRE', descripcion: 'Mi nombre está mal', valorNuevo: 'Empleado Corregido' });
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(numeroDe(b.valor.codigo)).toBe(numeroDe(a.valor.codigo) + 1);
    expect(a.valor.fechaLimite).toBe('2026-12-22');
    expect(b.valor.fechaLimite).toBe('2026-12-22');
    expect(ctx.notificador.para(n1.admin).map((m) => m.datos?.codigo)).toEqual([a.valor.codigo]);
    expect(ctx.notificador.para(DUENO.telegramId).map((m) => m.datos?.codigo)).toEqual([b.valor.codigo]);
    expect(ctx.notificador.para(C1)[0]).toMatchObject({ plantilla: 'tramite_recibido', datos: expect.objectContaining({ dias: '15', prorroga: '8' }) });
    const lista = await ctx.servicio.listarTramites(n1.admin, { negocioId: n1.negocio.id });
    expect(lista).toMatchObject({ ok: true, valor: [expect.objectContaining({ estado: 'EN_TRAMITE' })] });
  });

  it('AC-008 / TC-128: con un pedido en camino la supresión se avisa, se aprueba diferida y se aplica sola al terminar', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const pedido = await pedidoDe(n1.negocio.id, 'EN_CAMINO');
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren mis datos' });
    expect(r).toMatchObject({ ok: true, valor: { diferida: true } });
    if (!r.ok) return;
    expect(ctx.notificador.para(C1)[0]).toMatchObject({ plantilla: 'tramite_recibido', datos: expect.objectContaining({ diferida: 'sí' }) });
    expect(await ctx.servicio.aprobar(n1.admin, r.valor.tramiteId, { confirmado: true })).toEqual({ ok: true, valor: { estado: 'APROBADO_DIFERIDO' } });
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n1.negocio.id } })).toBe(1);
    expect(await ctx.servicio.aplicarDiferidas()).toBe(0);
    await entorno.prisma.pedido.update({ where: { id: pedido.id }, data: { estado: 'ENTREGADO' } });
    expect(await ctx.servicio.aplicarDiferidas()).toBe(1);
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n1.negocio.id } })).toBe(0);
    expect(await ctx.servicio.listarTramites(n1.admin, { negocioId: n1.negocio.id })).toMatchObject({ ok: true, valor: [expect.objectContaining({ estado: 'RESUELTO', marcaActiva: false })] });
    expect(ctx.notificador.para(C1).map((m) => m.plantilla)).toContain('tramite_resuelto');
  });

  it('AC-009 / TC-129: un reclamo pone la marca «reclamo en trámite»; una consulta no', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'CONSULTA', descripcion: 'Pregunta' });
    const sinMarca = await ctx.servicio.consultarMisDatos(C1);
    expect(sinMarca.ok && sinMarca.valor.marcas).toEqual([]);
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'CORRECCION_NOMBRE', descripcion: 'Corregir', valorNuevo: 'Cliente Corregido' });
    if (!r.ok) throw new Error('no radicó');
    const datos = await ctx.servicio.consultarMisDatos(C1);
    expect(datos).toMatchObject({ ok: true, valor: { marcas: [{ codigo: r.valor.codigo, negocio: 'Arepas de Prueba' }] } });
    expect(await ctx.servicio.verTramite(n1.admin, r.valor.tramiteId)).toMatchObject({ ok: true, valor: { tramite: { marcaActiva: true, limiteMarca: '2026-12-02' } } });
  });

  it('AC-010 / TC-130: «Requerir subsanación» con motivo avisa al titular con el plazo de 2 meses; sin motivo se rechaza', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'CORRECCION_NOMBRE', descripcion: 'Corregir', valorNuevo: 'X' });
    if (!r.ok) throw new Error('no radicó');
    ctx.reloj.momento = new Date('2026-12-01T10:00:00-05:00');
    expect(await ctx.servicio.requerirSubsanacion(n1.admin, r.valor.tramiteId, '  ')).toMatchObject({ ok: false, error: ErrorPrivacidad.MOTIVO_REQUERIDO });
    expect((await ctx.servicio.requerirSubsanacion(n1.admin, r.valor.tramiteId, 'Indica qué dato quieres corregir')).ok).toBe(true);
    expect(await ctx.servicio.verTramite(n1.admin, r.valor.tramiteId)).toMatchObject({ ok: true, valor: { tramite: { estado: 'REQUIERE_SUBSANACION' } } });
    const aviso = ctx.notificador.para(C1).find((m) => m.plantilla === 'tramite_subsanacion');
    expect(aviso?.datos).toMatchObject({ codigo: r.valor.codigo, motivo: 'Indica qué dato quieres corregir', desistimiento: '2027-02-01' });
  });

  it('AC-010 / TC-131: la subsanación se pide hasta el quinto día hábil; el sexto se rechaza', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const radicar = () => ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'CORRECCION_NOMBRE', descripcion: 'Corregir', valorNuevo: 'X' });
    const a = await radicar();
    const b = await radicar();
    if (!a.ok || !b.ok) throw new Error('no radicó');
    ctx.reloj.momento = new Date('2026-12-07T17:00:00-05:00');
    expect((await ctx.servicio.requerirSubsanacion(n1.admin, a.valor.tramiteId, 'Falta información')).ok).toBe(true);
    ctx.reloj.momento = new Date('2026-12-09T09:00:00-05:00');
    const tarde = await ctx.servicio.requerirSubsanacion(n1.admin, b.valor.tramiteId, 'Falta información');
    expect(tarde).toMatchObject({ ok: false, error: ErrorPrivacidad.FUERA_DE_PLAZO });
    if (!tarde.ok) expect(tarde.mensaje).toContain('2026-12-07');
  });

  it('AC-010 / TC-132: sin subsanar en 2 meses desiste; si el titular responde vuelve a «en trámite»', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const radicar = () => ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren' });
    const r1 = await radicar();
    const r2 = await radicar();
    if (!r1.ok || !r2.ok) throw new Error('no radicó');
    ctx.reloj.momento = new Date('2026-12-01T10:00:00-05:00');
    await ctx.servicio.requerirSubsanacion(n1.admin, r1.valor.tramiteId, 'Falta información');
    await ctx.servicio.requerirSubsanacion(n1.admin, r2.valor.tramiteId, 'Falta información');
    ctx.reloj.momento = new Date('2026-12-15T10:00:00-05:00');
    expect(await ctx.servicio.responderSubsanacion(E1, r2.valor.tramiteId, 'No es mío')).toMatchObject({ ok: false, error: ErrorPrivacidad.SIN_PERMISO });
    expect((await ctx.servicio.responderSubsanacion(C1, r2.valor.tramiteId, 'Quiero borrar todo lo de N1')).ok).toBe(true);
    ctx.reloj.momento = new Date('2027-01-31T03:00:00-05:00');
    expect(await ctx.servicio.tareaDiaria()).toMatchObject({ desistidos: 0 });
    ctx.reloj.momento = new Date('2027-02-01T03:00:00-05:00');
    expect(await ctx.servicio.tareaDiaria()).toMatchObject({ desistidos: 1 });
    const v1 = await ctx.servicio.verTramite(n1.admin, r1.valor.tramiteId);
    const v2 = await ctx.servicio.verTramite(n1.admin, r2.valor.tramiteId);
    expect(v1).toMatchObject({ ok: true, valor: { tramite: { estado: 'DESISTIDO', marcaActiva: false } } });
    expect(v2).toMatchObject({ ok: true, valor: { tramite: { estado: 'EN_TRAMITE', marcaActiva: true } } });
    expect(ctx.notificador.para(C1).map((m) => m.plantilla)).toContain('tramite_desistido');
  });

  it('AC-011 / TC-133: la supresión aprobada borra la cuenta de cliente en ese negocio y anonimiza sus pedidos; otro negocio no cambia', async () => {
    const ctx = crear(entorno.prisma);
    const { n1, n2 } = await escenario(ctx, { c1EnN2: true });
    const p1 = await pedidoDe(n1.negocio.id, 'ENTREGADO');
    const p2 = await pedidoDe(n1.negocio.id, 'ENTREGADO');
    await entorno.prisma.trazabilidadEstadoPedido.create({ data: { pedidoId: p1.id, estadoNuevo: 'RECIBIDO', actorTelegramId: C1 } });
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren mis datos' });
    if (!r.ok) throw new Error('no radicó');
    expect(await ctx.servicio.aprobar(n1.admin, r.valor.tramiteId, { confirmado: false })).toMatchObject({ ok: false, error: ErrorPrivacidad.CONFIRMACION_REQUERIDA });
    expect(await ctx.servicio.aprobar(n1.admin, r.valor.tramiteId, { confirmado: true })).toEqual({ ok: true, valor: { estado: 'RESUELTO' } });
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n1.negocio.id } })).toBe(0);
    expect(await entorno.prisma.autorizacionDatos.count({ where: { negocioId: n1.negocio.id, tipo: 'CLIENTE_NEGOCIO' } })).toBe(0);
    for (const id of [p1.id, p2.id]) {
      expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).toMatchObject({
        clienteTelegramId: null, direccionEntrega: null, referencias: null, puntoEntregaLat: null, puntoEntregaLng: null, total: 15000, estado: 'ENTREGADO',
      });
    }
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { actorTelegramId: C1 } })).toBe(0);
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n2.negocio.id } })).toBe(1);
    expect(await entorno.prisma.autorizacionDatos.count({ where: { negocioId: n2.negocio.id, tipo: 'CLIENTE_NEGOCIO' } })).toBe(1);
    expect(await ctx.servicio.verTramite(n1.admin, r.valor.tramiteId)).toMatchObject({ ok: true, valor: { tramite: { estado: 'RESUELTO', marcaActiva: false } } });
    expect(ctx.notificador.para(C1).map((m) => m.plantilla)).toContain('tramite_resuelto');
    expect(await ctx.pedidos.ingresarComoCliente(C1, n1.codigoClientes)).toMatchObject({ ok: true, valor: { requiereRegistro: true } });
  });

  it('AC-011 / TC-134: la revocación aprobada tiene el mismo efecto que la supresión en ese negocio', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const p1 = await pedidoDe(n1.negocio.id, 'ENTREGADO');
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'REVOCACION', descripcion: 'Revoco mi autorización' });
    if (!r.ok) throw new Error('no radicó');
    expect(await ctx.servicio.aprobar(n1.admin, r.valor.tramiteId, { confirmado: true })).toEqual({ ok: true, valor: { estado: 'RESUELTO' } });
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n1.negocio.id } })).toBe(0);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1.id } })).direccionEntrega).toBeNull();
  });

  it('AC-011 / TC-135: corrige el nombre escrito y el teléfono compartido con el botón nativo; a mano no', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const nombre = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'CORRECCION_NOMBRE', descripcion: 'Mi nombre', valorNuevo: 'Cliente Corregido' });
    if (!nombre.ok) throw new Error('no radicó');
    expect((await entorno.prisma.usuario.findUniqueOrThrow({ where: { telegramId: C1 } })).nombreCuenta).toBe('Cliente Prueba');
    await ctx.servicio.aprobar(n1.admin, nombre.valor.tramiteId, { confirmado: true });
    expect((await entorno.prisma.usuario.findUniqueOrThrow({ where: { telegramId: C1 } })).nombreCuenta).toBe('Cliente Corregido');

    const telefono = await ctx.servicio.radicar({
      titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'CORRECCION_TELEFONO', descripcion: 'Cambié de número',
      contacto: { viaBotonNativo: true, telegramIdDelContacto: C1, telefono: '+573000000032' },
    });
    if (!telefono.ok) throw new Error('no radicó');
    expect((await entorno.prisma.clienteNegocio.findFirstOrThrow({ where: { negocioId: n1.negocio.id } })).telefonoVerificado).toBe(TEL_C1);
    await ctx.servicio.aprobar(n1.admin, telefono.valor.tramiteId, { confirmado: true });
    expect((await entorno.prisma.clienteNegocio.findFirstOrThrow({ where: { negocioId: n1.negocio.id } })).telefonoVerificado).toBe('+573000000032');
    expect((await entorno.prisma.usuario.findUniqueOrThrow({ where: { telegramId: C1 } })).telefonoVerificado).toBe('+573000000032');

    const aMano = await ctx.servicio.radicar({
      titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'CORRECCION_TELEFONO', descripcion: 'Otro número',
      contacto: { viaBotonNativo: false, telegramIdDelContacto: C1, telefono: '+573000000033' },
    });
    expect(aMano).toMatchObject({ ok: false, error: ErrorPrivacidad.CONTACTO_NO_NATIVO });
  });

  it('AC-011 / TC-136: la supresión del personal termina su vínculo y borra sus datos; no si es el único administrador', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const p = await pedidoDe(n1.negocio.id, 'ENTREGADO');
    await entorno.prisma.trazabilidadEstadoPedido.create({ data: { pedidoId: p.id, estadoNuevo: 'EN_PREPARACION', actorTelegramId: E1 } });
    const r = await ctx.servicio.radicar({ titularTelegramId: E1, ambito: { plataforma: true }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren mis datos' });
    if (!r.ok) throw new Error('no radicó');
    expect(await ctx.servicio.aprobar(DUENO.telegramId, r.valor.tramiteId, { confirmado: true })).toEqual({ ok: true, valor: { estado: 'RESUELTO' } });
    expect(ctx.notificador.para(E1).map((m) => m.plantilla)).toContain('tramite_resuelto');
    const vinculo = await entorno.prisma.vinculacionPersonal.findFirstOrThrow({ where: { negocioId: n1.negocio.id, rol: 'EMPLEADO' }, include: { usuario: true } });
    expect(vinculo.estado).toBe('ELIMINADA');
    expect(vinculo.terminadaEn).toBeInstanceOf(Date);
    expect(vinculo.usuario.nombreCuenta).not.toBe('Empleado Prueba');
    expect(vinculo.usuario.telefonoVerificado).toBeNull();
    expect(vinculo.usuario.telegramId).not.toBe(E1);
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { actorTelegramId: E1 } })).toBe(0);
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p.id } })).toBe(1);

    const admin = await ctx.servicio.radicar({ titularTelegramId: n1.admin, ambito: { plataforma: true }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren mis datos' });
    if (!admin.ok) throw new Error('no radicó');
    expect(await ctx.servicio.aprobar(DUENO.telegramId, admin.valor.tramiteId, { confirmado: true })).toMatchObject({ ok: false, error: ErrorPrivacidad.UNICO_ADMINISTRADOR });
    expect(await entorno.prisma.vinculacionPersonal.count({ where: { negocioId: n1.negocio.id, rol: 'ADMIN', estado: 'ACTIVA' } })).toBe(1);
  });

  it('AC-012 / TC-137: el dueño ve solo los trámites del personal y los datos del titular, nunca pedidos ni clientes', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    await pedidoDe(n1.negocio.id, 'ENTREGADO');
    const deCliente = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren' });
    const deDomiciliario = await ctx.servicio.radicar({ titularTelegramId: D1, ambito: { plataforma: true }, tipo: 'RECLAMO', objeto: 'CORRECCION_NOMBRE', descripcion: 'Mi nombre', valorNuevo: 'D. Corregido' });
    if (!deCliente.ok || !deDomiciliario.ok) throw new Error('no radicó');
    const lista = await ctx.servicio.listarTramites(DUENO.telegramId, { plataforma: true });
    expect(lista.ok && lista.valor.map((t) => t.codigo)).toEqual([deDomiciliario.valor.codigo]);
    const vista = await ctx.servicio.verTramite(DUENO.telegramId, deDomiciliario.valor.tramiteId);
    expect(vista).toMatchObject({ ok: true, valor: { titular: { nombreCuenta: 'Domiciliario Prueba', vinculos: [expect.objectContaining({ rol: 'DOMICILIARIO' })] } } });
    if (!vista.ok) return;
    expect(vista.valor.titular).not.toHaveProperty('pedidos');
    expect(vista.valor.titular).not.toHaveProperty('negociosCliente');
    expect(JSON.stringify(vista)).not.toMatch(/\+573000000031|Calle Prueba 12-34|Cliente Prueba/);
    expect(await ctx.servicio.verTramite(DUENO.telegramId, deCliente.valor.tramiteId)).toMatchObject({ ok: false, error: ErrorPrivacidad.SIN_PERMISO });
    expect(await ctx.servicio.listarTramites(DUENO.telegramId, { negocioId: n1.negocio.id })).toMatchObject({ ok: false, error: ErrorPrivacidad.SIN_PERMISO });
  });

  it('AC-013 / TC-138: empleados, domiciliarios y administradores de otro negocio no gestionan reclamos', async () => {
    const ctx = crear(entorno.prisma);
    const { n1, n2 } = await escenario(ctx);
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren' });
    if (!r.ok) throw new Error('no radicó');
    const id = r.valor.tramiteId;
    for (const actor of [E1, D1, n2.admin]) {
      for (const intento of [
        ctx.servicio.listarTramites(actor, { negocioId: n1.negocio.id }),
        ctx.servicio.verTramite(actor, id),
        ctx.servicio.aprobar(actor, id, { confirmado: true }),
        ctx.servicio.negar(actor, id, 'motivo', { confirmado: true }),
        ctx.servicio.solicitarProrroga(actor, id, 'motivo'),
        ctx.servicio.requerirSubsanacion(actor, id, 'motivo'),
      ]) {
        expect(await intento).toMatchObject({ ok: false, error: ErrorPrivacidad.SIN_PERMISO });
      }
    }
    expect(await ctx.servicio.verTramite(n1.admin, id)).toMatchObject({ ok: true, valor: { tramite: { estado: 'EN_TRAMITE', prorrogado: false } } });
  });

  it('AC-015 / TC-140: una prórroga con motivo amplía 5 o 8 días hábiles y se avisa; la segunda y la sin motivo se rechazan', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const q = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'CONSULTA', descripcion: 'Pregunta' });
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren' });
    const otro = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'CONSULTA', descripcion: 'Otra' });
    if (!q.ok || !r.ok || !otro.ok) throw new Error('no radicó');
    expect(await ctx.servicio.solicitarProrroga(n1.admin, q.valor.tramiteId, 'Revisión del historial')).toEqual({ ok: true, valor: { fechaLimite: '2026-12-22' } });
    expect(await ctx.servicio.solicitarProrroga(n1.admin, r.valor.tramiteId, 'Revisión del historial')).toEqual({ ok: true, valor: { fechaLimite: '2027-01-01' } });
    const avisos = ctx.notificador.para(C1).filter((m) => m.plantilla === 'tramite_prorroga');
    expect(avisos.map((m) => m.datos)).toEqual([
      expect.objectContaining({ codigo: q.valor.codigo, motivo: 'Revisión del historial', fechaLimite: '2026-12-22' }),
      expect.objectContaining({ codigo: r.valor.codigo, fechaLimite: '2027-01-01' }),
    ]);
    expect(await ctx.servicio.solicitarProrroga(n1.admin, q.valor.tramiteId, 'Otra vez')).toMatchObject({ ok: false, error: ErrorPrivacidad.PRORROGA_USADA });
    expect(await ctx.servicio.solicitarProrroga(n1.admin, otro.valor.tramiteId, '')).toMatchObject({ ok: false, error: ErrorPrivacidad.MOTIVO_REQUERIDO });
  });

  it('AC-016 / TC-141: negar exige motivo; negado se cierra, se retira la marca y se avisa con la indicación de la SIC', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'CORRECCION_NOMBRE', descripcion: 'Mi nombre', valorNuevo: 'Otro' });
    if (!r.ok) throw new Error('no radicó');
    expect(await ctx.servicio.negar(n1.admin, r.valor.tramiteId, ' ', { confirmado: true })).toMatchObject({ ok: false, error: ErrorPrivacidad.MOTIVO_REQUERIDO });
    expect((await ctx.servicio.negar(n1.admin, r.valor.tramiteId, 'El dato ya es correcto', { confirmado: true })).ok).toBe(true);
    expect(await ctx.servicio.verTramite(n1.admin, r.valor.tramiteId)).toMatchObject({ ok: true, valor: { tramite: { estado: 'NEGADO', marcaActiva: false } } });
    const aviso = ctx.notificador.para(C1).find((m) => m.plantilla === 'tramite_negado');
    expect(aviso?.datos).toMatchObject({ codigo: r.valor.codigo, motivo: 'El dato ya es correcto' });
    expect(JSON.stringify(aviso)).toMatch(/Superintendencia de Industria y Comercio/);
    expect((await entorno.prisma.usuario.findUniqueOrThrow({ where: { telegramId: C1 } })).nombreCuenta).toBe('Cliente Prueba');
  });

  it('AC-017 / TC-142: un reclamo del viernes 2026-12-04 tiene la marca y su plazo de 2 días hábiles vence el miércoles 2026-12-09', async () => {
    const ctx = crear(entorno.prisma, '2026-12-04T10:00:00-05:00');
    const { n1 } = await escenario(ctx);
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren' });
    if (!r.ok) throw new Error('no radicó');
    expect(await ctx.servicio.verTramite(n1.admin, r.valor.tramiteId)).toMatchObject({ ok: true, valor: { tramite: { limiteMarca: '2026-12-09', marcaActiva: true } } });
  });

  it('AC-019 / TC-144: el administrador registra el trámite recibido por correo con su fecha de recibo; sin avisos por bot', async () => {
    const ctx = crear(entorno.prisma, '2026-12-10T10:00:00-05:00');
    const { n1 } = await escenario(ctx);
    const cmd = { nombre: 'Persona Correo', correo: 'persona@correo.prueba', tipo: 'RECLAMO' as const, objeto: 'SUPRESION' as const, descripcion: 'Borren mis datos', fechaRecibo: '2026-12-04' };
    expect(await ctx.servicio.registrarPorCorreo(E1, n1.negocio.id, cmd)).toMatchObject({ ok: false, error: ErrorPrivacidad.SIN_PERMISO });
    const r = await ctx.servicio.registrarPorCorreo(n1.admin, n1.negocio.id, cmd);
    expect(r).toMatchObject({ ok: true, valor: { fechaLimite: '2026-12-28' } });
    if (!r.ok) return;
    expect(r.valor.codigo).toMatch(/^PRIV-\d{6}$/);
    expect(await ctx.servicio.verTramite(n1.admin, r.valor.tramiteId)).toMatchObject({ ok: true, valor: { tramite: { canal: 'CORREO', estado: 'EN_TRAMITE' } } });
    expect(ctx.notificador.mensajes).toHaveLength(0);
  });

  it('AC-011 / TC-145: revocar solo la ubicación deja al domiciliario vinculado, pero no puede salir «en camino»', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const r = await ctx.servicio.radicar({ titularTelegramId: D1, ambito: { plataforma: true }, tipo: 'RECLAMO', objeto: 'REVOCACION_UBICACION', descripcion: 'No quiero compartir mi ubicación' });
    if (!r.ok) throw new Error('no radicó');
    expect(await ctx.servicio.aprobar(DUENO.telegramId, r.valor.tramiteId, { confirmado: true })).toEqual({ ok: true, valor: { estado: 'RESUELTO' } });
    expect(await entorno.prisma.vinculacionPersonal.count({ where: { negocioId: n1.negocio.id, rol: 'DOMICILIARIO', estado: 'ACTIVA' } })).toBe(1);
    const u = await entorno.prisma.autorizacionDatos.findFirstOrThrow({ where: { tipo: 'UBICACION_DOMICILIARIO' } });
    expect(u.revocadaEn).toBeInstanceOf(Date);
    const p = await entorno.prisma.pedido.create({ data: { negocioId: n1.negocio.id, estado: 'RECOGIDO', clienteTelegramId: C1, domiciliarioTelegramId: D1 } });
    await entorno.prisma.asignacion.create({ data: { negocioId: n1.negocio.id, pedidoId: p.id, domiciliarioTelegramId: D1, asignadoPorTelegramId: n1.admin, estado: 'ACEPTADA', expiraEn: new Date(LUNES) } });
    await ctx.seguimiento.recibirUbicacion(D1, { lat: 5.068, lng: -75.517, enVivo: true });
    expect(await ctx.seguimiento.iniciarRecorrido(D1, p.id, true)).toMatchObject({ ok: false, error: 'CONSENTIMIENTO_REQUERIDO' });
  });
});

describe('privacidad — conservación de 1 año (REQ-023)', () => {
  it('AC-014 / TC-139: cumplido 1 año del fin de la relación se suprimen los datos y se anonimizan los pedidos', async () => {
    const ctx = crear(entorno.prisma);
    const { n1, n2 } = await escenario(ctx, { c1EnN2: true });
    const viejo = await pedidoDe(n1.negocio.id, 'ENTREGADO', new Date('2025-11-01T10:00:00-05:00'));
    const reciente = await pedidoDe(n2.negocio.id, 'ENTREGADO', new Date('2026-11-20T10:00:00-05:00'));
    await entorno.prisma.vinculacionPersonal.updateMany({ where: { usuario: { telegramId: E1 } }, data: { estado: 'ELIMINADA', terminadaEn: new Date('2025-10-01T10:00:00-05:00') } });
    const r = await ctx.servicio.tareaDiaria();
    expect(r.suprimidos).toBe(2);
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n1.negocio.id } })).toBe(0);
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: viejo.id } })).toMatchObject({ clienteTelegramId: null, direccionEntrega: null, puntoEntregaLat: null });
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n2.negocio.id } })).toBe(1);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: reciente.id } })).direccionEntrega).toBe(DIRECCION);
    const e = await entorno.prisma.vinculacionPersonal.findFirstOrThrow({ where: { negocioId: n1.negocio.id, rol: 'EMPLEADO' }, include: { usuario: true } });
    expect(e.usuario).toMatchObject({ telefonoVerificado: null });
    expect(e.usuario.nombreCuenta).not.toBe('Empleado Prueba');
  });

  it('AC-018 / TC-143: el último pedido fue el 2026-12-01: el 2027-11-30 sigue; el 2027-12-01 se suprime', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    await pedidoDe(n1.negocio.id, 'ENTREGADO', new Date('2026-12-01T10:00:00-05:00'));
    ctx.reloj.momento = new Date('2027-11-30T03:00:00-05:00');
    await ctx.servicio.tareaDiaria();
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n1.negocio.id } })).toBe(1);
    ctx.reloj.momento = new Date('2027-12-01T03:00:00-05:00');
    await ctx.servicio.tareaDiaria();
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: n1.negocio.id } })).toBe(0);
    expect(await entorno.prisma.pedido.count({ where: { negocioId: n1.negocio.id, direccionEntrega: { not: null } } })).toBe(0);
  });
});

describe('privacidad — concurrencia y reglas críticas', () => {
  it('CL-001 / TC-146: supresión y pedido simultáneos nunca dejan un pedido activo de un cliente suprimido', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    const negocioId = n1.negocio.id;
    for (let dia = 0; dia < 7; dia++) await entorno.prisma.horarioAtencion.create({ data: { negocioId, diaSemana: dia, apertura: '06:00', cierre: '23:00' } });
    const zona = await entorno.prisma.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Centro', nombreNormalizado: 'centro', tarifaDomicilio: 5000 } });
    const pago = await entorno.prisma.formaPagoNegocio.create({ data: { negocioId, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: true } });
    const cat = await entorno.prisma.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
    const prod = await entorno.prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: cat.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren' });
    if (!r.ok) throw new Error('no radicó');
    const borrador = { items: [{ productoId: prod.id, cantidad: 2 }], zonaId: zona.id, direccion: DIRECCION, pin: { lat: 5.07, lng: -75.51 }, formaPagoId: pago.id };
    const [aprobacion, envio] = await Promise.all([
      ctx.servicio.aprobar(n1.admin, r.valor.tramiteId, { confirmado: true }),
      ctx.pedidos.enviarPedido(C1, negocioId, borrador, { confirmado: true }),
    ]);
    const activos = await entorno.prisma.pedido.count({ where: { negocioId, clienteTelegramId: C1, estado: 'RECIBIDO' } });
    const cliente = await entorno.prisma.clienteNegocio.count({ where: { negocioId } });
    if (activos > 0) {
      expect(cliente).toBe(1);
      expect(aprobacion).toEqual({ ok: true, valor: { estado: 'APROBADO_DIFERIDO' } });
    } else {
      expect(cliente).toBe(0);
      expect(envio).toMatchObject({ ok: false, error: 'NO_ES_CLIENTE' });
      expect(aprobacion).toEqual({ ok: true, valor: { estado: 'RESUELTO' } });
    }
  });

  it('Reglas críticas / TC-147: los logs no exponen datos del cliente; al dueño no llegan datos de clientes', async () => {
    const ctx = crear(entorno.prisma);
    const { n1 } = await escenario(ctx);
    await pedidoDe(n1.negocio.id, 'ENTREGADO');
    const r = await ctx.servicio.radicar({ titularTelegramId: C1, ambito: { negocioId: n1.negocio.id }, tipo: 'RECLAMO', objeto: 'SUPRESION', descripcion: 'Borren' });
    if (!r.ok) throw new Error('no radicó');
    await ctx.servicio.aprobar(n1.admin, r.valor.tramiteId, { confirmado: true });
    await ctx.servicio.radicar({ titularTelegramId: E1, ambito: { plataforma: true }, tipo: 'CONSULTA', descripcion: 'Pregunta' });
    const logs = ctx.registro.lineas.join('\n');
    for (const valor of [TEL_C1, DIRECCION, C1, 'Cliente Prueba']) expect(logs).not.toContain(valor);
    const alDueno = JSON.stringify(ctx.notificador.para(DUENO.telegramId));
    for (const valor of [TEL_C1, DIRECCION, 'Cliente Prueba']) expect(alDueno).not.toContain(valor);
    expect(ctx.notificador.para('900000003')).toHaveLength(0);
  });
});
