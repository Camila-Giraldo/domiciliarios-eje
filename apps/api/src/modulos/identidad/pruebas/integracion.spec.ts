/**
 * Pruebas rojas del módulo identidad (SPEC-001 v1.3, incremento 1). Casos: qa/casos/TC-identidad.md.
 * Corren contra PostgreSQL real (Testcontainers). Oráculos definitivos: salen de la SPEC aprobada.
 */
import {
  DUENO, Entorno, SENSIBLES, cmdRegistroNegocio, cmdVinculacion, crearServicio, levantarBase, limpiar, negocioActivo,
} from './apoyo';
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

describe('identidad — registro y aprobación del negocio (REQ-001)', () => {
  it('AC-001 / TC-001: registra la solicitud pendiente con la prueba de autorización y sin acceso operativo', async () => {
    const { servicio, notificador } = crearServicio(entorno.prisma);
    const r = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    expect(r.ok).toBe(true);
    const solicitud = await entorno.prisma.solicitudRegistroNegocio.findFirstOrThrow();
    expect(solicitud.estado).toBe('PENDIENTE');
    const autorizacion = await entorno.prisma.autorizacionDatos.findFirstOrThrow({ where: { tipo: 'GENERAL_PLATAFORMA' } });
    expect(autorizacion.version).toBe('v1');
    expect(autorizacion.mayorEdadConfirmada).toBe(true);
    expect(autorizacion.fechaAceptacion).toBeInstanceOf(Date);
    expect(notificador.para('900000001').length).toBeGreaterThan(0);
    expect(await entorno.prisma.vinculacionPersonal.count({ where: { usuario: { telegramId: '900000001' } } })).toBe(0);
  });

  it('AC-002 / TC-002: rechaza sin mayoría de edad, sin autorización o con teléfono en texto libre', async () => {
    const { servicio } = crearServicio(entorno.prisma);
    const sinEdad = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio({ autorizacion: { leyoTextoCompleto: true, mayorDeEdad: false, aceptaTratamiento: true, versionTexto: 'v1' } }));
    const sinAutorizacion = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio({ autorizacion: { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: false, versionTexto: 'v1' } }));
    const textoLibre = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio({ contacto: { viaBotonNativo: false, telegramIdDelContacto: '900000001', telefono: '+573000000001' } }));
    expect(sinEdad).toMatchObject({ ok: false, error: ErrorIdentidad.MAYORIA_EDAD_REQUERIDA });
    expect(sinAutorizacion).toMatchObject({ ok: false, error: ErrorIdentidad.AUTORIZACION_REQUERIDA });
    expect(textoLibre).toMatchObject({ ok: false, error: ErrorIdentidad.CONTACTO_NO_NATIVO });
    expect(await entorno.prisma.solicitudRegistroNegocio.count()).toBe(0);
    expect(await entorno.prisma.usuario.count({ where: { telegramId: '900000001' } })).toBe(0);
  });

  it('AC-003 / TC-003: rechaza el nombre comercial duplicado en la misma ciudad', async () => {
    await negocioActivo(entorno.prisma, 'Arepas del Eje', 'Armenia');
    const { servicio } = crearServicio(entorno.prisma);
    const r = await servicio.solicitarRegistroNegocio(
      cmdRegistroNegocio({ negocio: { ...cmdRegistroNegocio().negocio, nombreComercial: 'Arepas del Eje', ciudad: 'Armenia' } }),
    );
    expect(r).toMatchObject({ ok: false, error: ErrorIdentidad.NOMBRE_DUPLICADO });
  });

  it('AC-004 / TC-004: el dueño ve solo nombre comercial, ciudad y nombre de cuenta del solicitante', async () => {
    const { servicio } = crearServicio(entorno.prisma);
    await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    const r = await servicio.listarSolicitudesNegocioPendientes(DUENO.telegramId);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valor).toHaveLength(1);
    const fila = r.valor[0] as unknown as Record<string, unknown>;
    expect(fila).toMatchObject({ nombreComercial: 'Arepas de Prueba', ciudad: 'Manizales', nombreCuentaSolicitante: 'Solicitante Prueba' });
    expect(JSON.stringify(fila)).not.toContain('+573000000001');
    expect(JSON.stringify(fila)).not.toContain('datos@negocio.prueba');
  });

  it('AC-005 / TC-005: aprobar activa el negocio, asigna administrador, audita y envía la bienvenida con el acceso de personal', async () => {
    const { servicio, notificador } = crearServicio(entorno.prisma);
    const s = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    if (!s.ok) throw new Error('precondición');
    const r = await servicio.aprobarSolicitudNegocio(DUENO.telegramId, s.valor.solicitudId, { confirmado: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const negocio = await entorno.prisma.negocio.findUniqueOrThrow({ where: { id: r.valor.negocioId } });
    expect(negocio.activo).toBe(true);
    const admin = await entorno.prisma.vinculacionPersonal.findFirstOrThrow({ where: { negocioId: negocio.id } });
    expect(admin.rol).toBe('ADMIN');
    expect((await entorno.prisma.solicitudRegistroNegocio.findUniqueOrThrow({ where: { id: s.valor.solicitudId } })).estado).toBe('APROBADA');
    expect(await entorno.prisma.eventoAuditoria.count({ where: { entidadId: s.valor.solicitudId } })).toBeGreaterThan(0);
    const bienvenida = notificador.para('900000001').at(-1);
    expect(JSON.stringify(bienvenida)).toContain(r.valor.accesoPersonal.codigo);
  });

  it('AC-006 / TC-006: rechazar exige motivo, queda rechazada con auditoría y se notifica al solicitante', async () => {
    const { servicio, notificador } = crearServicio(entorno.prisma);
    const s = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    if (!s.ok) throw new Error('precondición');
    const sinMotivo = await servicio.rechazarSolicitudNegocio(DUENO.telegramId, s.valor.solicitudId, '', { confirmado: true });
    expect(sinMotivo).toMatchObject({ ok: false, error: ErrorIdentidad.MOTIVO_REQUERIDO });
    const r = await servicio.rechazarSolicitudNegocio(DUENO.telegramId, s.valor.solicitudId, 'Datos incompletos', { confirmado: true });
    expect(r.ok).toBe(true);
    const solicitud = await entorno.prisma.solicitudRegistroNegocio.findUniqueOrThrow({ where: { id: s.valor.solicitudId } });
    expect(solicitud.estado).toBe('RECHAZADA');
    expect(solicitud.motivoRechazo).toBe('Datos incompletos');
    expect(await entorno.prisma.eventoAuditoria.count({ where: { entidadId: s.valor.solicitudId, motivo: 'Datos incompletos' } })).toBe(1);
    expect(JSON.stringify(notificador.para('900000001').at(-1))).toContain('Datos incompletos');
  });
});

describe('identidad — vinculación de personal (REQ-002)', () => {
  it('AC-007 / TC-007: registra la solicitud de domiciliario pendiente con ambas autorizaciones y avisa a aspirante y administrador', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio, notificador } = crearServicio(entorno.prisma);
    const r = await servicio.solicitarVinculacion(cmdVinculacion(n.codigoPersonal));
    expect(r.ok).toBe(true);
    const solicitud = await entorno.prisma.solicitudVinculacion.findFirstOrThrow();
    expect(solicitud).toMatchObject({ estado: 'PENDIENTE', rolSolicitado: 'DOMICILIARIO', negocioId: n.negocio.id });
    const tipos = (await entorno.prisma.autorizacionDatos.findMany({ where: { usuario: { telegramId: '900000011' } } })).map((a) => a.tipo);
    expect(tipos).toEqual(expect.arrayContaining(['GENERAL_PLATAFORMA', 'UBICACION_DOMICILIARIO']));
    expect(notificador.para('900000011').length).toBeGreaterThan(0);
    expect(notificador.para(n.admin).length).toBeGreaterThan(0);
  });

  it('AC-008 / TC-008: rechaza la postulación de domiciliario a otro negocio si ya tiene vínculo o solicitud de domiciliario', async () => {
    const n1 = await negocioActivo(entorno.prisma, 'Negocio Uno', 'Manizales', '900000002');
    const n2 = await negocioActivo(entorno.prisma, 'Negocio Dos', 'Manizales', '900000003');
    const { servicio } = crearServicio(entorno.prisma);
    await servicio.solicitarVinculacion(cmdVinculacion(n1.codigoPersonal));
    const r = await servicio.solicitarVinculacion(cmdVinculacion(n2.codigoPersonal));
    expect(r).toMatchObject({ ok: false, error: ErrorIdentidad.EXCLUSIVIDAD_DOMICILIARIO });
  });

  it('AC-009 / TC-009: rechaza al domiciliario que no acepta el consentimiento de ubicación', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crearServicio(entorno.prisma);
    const r = await servicio.solicitarVinculacion(cmdVinculacion(n.codigoPersonal, { consentimientoUbicacion: { acepta: false, versionTexto: 'v1' } }));
    expect(r).toMatchObject({ ok: false, error: ErrorIdentidad.CONSENTIMIENTO_UBICACION_REQUERIDO });
    expect(await entorno.prisma.solicitudVinculacion.count()).toBe(0);
  });

  it('AC-010 / TC-010: registra la solicitud de empleado pendiente y avisa al administrador', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio, notificador } = crearServicio(entorno.prisma);
    const r = await servicio.solicitarVinculacion(
      cmdVinculacion(n.codigoPersonal, {
        telegramId: '900000021', nombreCuenta: 'Empleado Prueba', rol: 'EMPLEADO', consentimientoUbicacion: undefined,
        contacto: { viaBotonNativo: true, telegramIdDelContacto: '900000021', telefono: '+573000000021' },
      }),
    );
    expect(r.ok).toBe(true);
    expect(await entorno.prisma.solicitudVinculacion.findFirstOrThrow()).toMatchObject({ estado: 'PENDIENTE', rolSolicitado: 'EMPLEADO' });
    expect(notificador.para(n.admin).length).toBeGreaterThan(0);
  });

  it('AC-011 / TC-011: bloquea una segunda postulación de empleado al mismo negocio', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crearServicio(entorno.prisma);
    const empleado = cmdVinculacion(n.codigoPersonal, {
      telegramId: '900000021', rol: 'EMPLEADO', consentimientoUbicacion: undefined,
      contacto: { viaBotonNativo: true, telegramIdDelContacto: '900000021', telefono: '+573000000021' },
    });
    await servicio.solicitarVinculacion(empleado);
    const r = await servicio.solicitarVinculacion(empleado);
    expect(r).toMatchObject({ ok: false, error: ErrorIdentidad.TRAMITE_VIGENTE });
  });

  it('AC-012 / TC-012: el administrador ve solo las solicitudes de su negocio', async () => {
    const n1 = await negocioActivo(entorno.prisma, 'Negocio Uno', 'Manizales', '900000002');
    const n2 = await negocioActivo(entorno.prisma, 'Negocio Dos', 'Manizales', '900000003');
    const { servicio } = crearServicio(entorno.prisma);
    await servicio.solicitarVinculacion(cmdVinculacion(n1.codigoPersonal));
    await servicio.solicitarVinculacion(
      cmdVinculacion(n2.codigoPersonal, { telegramId: '900000021', rol: 'EMPLEADO', consentimientoUbicacion: undefined,
        contacto: { viaBotonNativo: true, telegramIdDelContacto: '900000021', telefono: '+573000000021' } }),
    );
    const r = await servicio.listarSolicitudesVinculacion(n1.admin, n1.negocio.id);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valor).toHaveLength(1);
    expect(r.valor[0].rolSolicitado).toBe('DOMICILIARIO');
    expect(await servicio.listarSolicitudesVinculacion(n1.admin, n2.negocio.id)).toMatchObject({ ok: false, error: ErrorIdentidad.SIN_PERMISO });
  });

  it('AC-013 / TC-013: aprobar la vinculación asigna el rol en el negocio, audita y notifica', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio, notificador } = crearServicio(entorno.prisma);
    const s = await servicio.solicitarVinculacion(cmdVinculacion(n.codigoPersonal));
    if (!s.ok) throw new Error('precondición');
    const r = await servicio.aprobarVinculacion(n.admin, s.valor.solicitudId, { confirmado: true });
    expect(r.ok).toBe(true);
    const vinculo = await entorno.prisma.vinculacionPersonal.findFirstOrThrow({ where: { usuario: { telegramId: '900000011' } } });
    expect(vinculo).toMatchObject({ rol: 'DOMICILIARIO', negocioId: n.negocio.id, estado: 'ACTIVA' });
    expect(await entorno.prisma.eventoAuditoria.count({ where: { entidadId: s.valor.solicitudId } })).toBeGreaterThan(0);
    expect(notificador.para('900000011').length).toBeGreaterThan(1);
  });

  it('AC-014 / TC-014: rechazar la vinculación exige motivo, audita, notifica y libera al domiciliario', async () => {
    const n1 = await negocioActivo(entorno.prisma, 'Negocio Uno', 'Manizales', '900000002');
    const n2 = await negocioActivo(entorno.prisma, 'Negocio Dos', 'Manizales', '900000003');
    const { servicio } = crearServicio(entorno.prisma);
    const s = await servicio.solicitarVinculacion(cmdVinculacion(n1.codigoPersonal));
    if (!s.ok) throw new Error('precondición');
    expect(await servicio.rechazarVinculacion(n1.admin, s.valor.solicitudId, '', { confirmado: true })).toMatchObject({ ok: false, error: ErrorIdentidad.MOTIVO_REQUERIDO });
    const r = await servicio.rechazarVinculacion(n1.admin, s.valor.solicitudId, 'Sin cupo', { confirmado: true });
    expect(r.ok).toBe(true);
    expect((await entorno.prisma.solicitudVinculacion.findUniqueOrThrow({ where: { id: s.valor.solicitudId } })).motivoRechazo).toBe('Sin cupo');
    expect((await servicio.solicitarVinculacion(cmdVinculacion(n2.codigoPersonal))).ok).toBe(true);
  });

  it('AC-016 / TC-016: guarda solo Telegram ID, nombre de cuenta, teléfono verificado y la prueba de las autorizaciones', async () => {
    const { servicio } = crearServicio(entorno.prisma);
    await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    const usuario = await entorno.prisma.usuario.findUniqueOrThrow({ where: { telegramId: '900000001' } });
    expect(usuario).toMatchObject({ telegramId: '900000001', nombreCuenta: 'Solicitante Prueba', telefonoVerificado: '+573000000001' });
    expect(await entorno.prisma.autorizacionDatos.count({ where: { usuarioId: usuario.id } })).toBeGreaterThan(0);
  });

  it('AC-017 / TC-017: a las 168 horas pendiente la solicitud expira, se registra la hora y se avisa', async () => {
    const { servicio, notificador, reloj } = crearServicio(entorno.prisma);
    const s = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    if (!s.ok) throw new Error('precondición');
    reloj.avanzarHoras(168);
    expect(await servicio.expirarSolicitudesVencidas()).toBe(1);
    const solicitud = await entorno.prisma.solicitudRegistroNegocio.findUniqueOrThrow({ where: { id: s.valor.solicitudId } });
    expect(solicitud.estado).toBe('EXPIRADA');
    expect(solicitud.resueltaEn).not.toBeNull();
    expect(notificador.para('900000001').length).toBeGreaterThan(1);
  });

  it('AC-018 / TC-018: el solicitante cancela su trámite pendiente', async () => {
    const { servicio } = crearServicio(entorno.prisma);
    const s = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    if (!s.ok) throw new Error('precondición');
    const r = await servicio.cancelarSolicitud('900000001', s.valor.solicitudId, { confirmado: true });
    expect(r.ok).toBe(true);
    expect((await entorno.prisma.solicitudRegistroNegocio.findUniqueOrThrow({ where: { id: s.valor.solicitudId } })).estado).toBe('CANCELADA');
  });

  it('AC-019 / TC-019: rechaza la vinculación de personal con el acceso de clientes', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crearServicio(entorno.prisma);
    const r = await servicio.solicitarVinculacion(cmdVinculacion(n.codigoClientes));
    expect(r).toMatchObject({ ok: false, error: ErrorIdentidad.ACCESO_DE_CLIENTES });
  });

  it('AC-020 / TC-020: solo el administrador ve el acceso de personal', async () => {
    const n = await negocioActivo(entorno.prisma);
    const empleado = await entorno.prisma.usuario.create({ data: { telegramId: '900000021', nombreCuenta: 'Empleado Prueba' } });
    await entorno.prisma.vinculacionPersonal.create({ data: { negocioId: n.negocio.id, usuarioId: empleado.id, rol: 'EMPLEADO' } });
    const { servicio } = crearServicio(entorno.prisma);
    const admin = await servicio.consultarAccesoPersonal(n.admin, n.negocio.id);
    expect(admin).toMatchObject({ ok: true, valor: { codigo: n.codigoPersonal } });
    expect(await servicio.consultarAccesoPersonal('900000021', n.negocio.id)).toMatchObject({ ok: false, error: ErrorIdentidad.SIN_PERMISO });
  });

  it('AC-025 / TC-021: ofrece el texto completo de la autorización antes de pedir la aceptación', async () => {
    const { servicio } = crearServicio(entorno.prisma);
    const texto = await servicio.textoAutorizacion('GENERAL_PLATAFORMA');
    expect(texto.version).toBeTruthy();
    expect(texto.texto.length).toBeGreaterThan(200);
    expect(texto.texto).toMatch(/mayor de 18 años/i);
  });

  it('AC-028 / TC-022: a las 167 horas sigue pendiente; a las 168 horas ya expiró en la revisión del minuto siguiente', async () => {
    const { servicio, reloj } = crearServicio(entorno.prisma);
    const s = await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    if (!s.ok) throw new Error('precondición');
    reloj.avanzarHoras(167);
    expect(await servicio.expirarSolicitudesVencidas()).toBe(0);
    expect((await entorno.prisma.solicitudRegistroNegocio.findUniqueOrThrow({ where: { id: s.valor.solicitudId } })).estado).toBe('PENDIENTE');
    reloj.avanzarHoras(1);
    reloj.avanzarMinutos(1);
    expect(await servicio.expirarSolicitudesVencidas()).toBe(1);
  });
});

describe('identidad — reglas críticas', () => {
  it('Reglas críticas / TC-023: ningún mensaje a terceros ni log expone teléfonos ni Telegram ID', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio, notificador, registro } = crearServicio(entorno.prisma);
    await servicio.solicitarRegistroNegocio(cmdRegistroNegocio());
    await servicio.solicitarVinculacion(cmdVinculacion(n.codigoPersonal));
    const aTerceros = notificador.mensajes.filter((m) => m.telegramId !== '900000011' && m.telegramId !== '900000001');
    const textoTerceros = JSON.stringify(aTerceros);
    const logs = registro.lineas.join('\n');
    for (const valor of [...SENSIBLES.telefonos, ...SENSIBLES.telegramIds]) {
      expect(textoTerceros).not.toContain(valor);
      expect(logs).not.toContain(valor);
    }
    expect(notificador.mensajes.length).toBeGreaterThan(0);
  });
});
