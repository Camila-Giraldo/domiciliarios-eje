/**
 * Pruebas rojas del módulo configuracion (SPEC-002 v1.6, incremento 1). Casos: qa/casos/TC-configuracion.md.
 * PostgreSQL real (Testcontainers); oráculos definitivos de la SPEC aprobada.
 */
import { PrismaClient } from '@prisma/client';
import {
  DUENO, Entorno, NotificadorEspia, RegistroEspia, RelojFijo, SENSIBLES, levantarBase, limpiar, negocioActivo,
} from '../../identidad/pruebas/apoyo';
import { ConfiguracionServicio, ErrorConfiguracion } from '../configuracion.contrato';

let entorno: Entorno;

function crear(prisma: PrismaClient) {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date('2026-12-01T10:00:00-05:00'));
  return { servicio: new ConfiguracionServicio(prisma, notificador, reloj, registro), notificador, registro, reloj };
}

async function empleadoDe(prisma: PrismaClient, negocioId: string, telegramId = '900000021', rol: 'EMPLEADO' | 'DOMICILIARIO' = 'EMPLEADO') {
  const u = await prisma.usuario.create({ data: { telegramId, nombreCuenta: `${rol} Prueba` } });
  await prisma.vinculacionPersonal.create({ data: { negocioId, usuarioId: u.id, rol } });
}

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

describe('configuracion — datos, accesos y permisos (REQ-003)', () => {
  it('AC-001 / TC-024: el administrador actualiza nombre, dirección y teléfono y se guardan', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.actualizarDatosComerciales(n.admin, n.negocio.id, {
      nombreComercial: 'Arepas Renovadas', direccionFisica: 'Carrera Falsa 4-56', telefonoContacto: '+576000000009',
    });
    expect(r.ok).toBe(true);
    expect(await entorno.prisma.negocio.findUniqueOrThrow({ where: { id: n.negocio.id } })).toMatchObject({
      nombreComercial: 'Arepas Renovadas', direccionFisica: 'Carrera Falsa 4-56', telefonoContacto: '+576000000009',
    });
  });

  it('AC-002 / TC-025: el administrador de A no modifica la configuración ni las zonas de B', async () => {
    const a = await negocioActivo(entorno.prisma, 'Negocio A', 'Manizales', '900000002');
    const b = await negocioActivo(entorno.prisma, 'Negocio B', 'Manizales', '900000003');
    const { servicio } = crear(entorno.prisma);
    const datos = await servicio.actualizarDatosComerciales(a.admin, b.negocio.id, {
      nombreComercial: 'Intruso', direccionFisica: 'X', telefonoContacto: '+576000000000',
    });
    const zona = await servicio.registrarZona(a.admin, b.negocio.id, 'Barrio Prueba 1', 3000);
    expect(datos).toMatchObject({ ok: false, error: ErrorConfiguracion.SIN_PERMISO });
    expect(zona).toMatchObject({ ok: false, error: ErrorConfiguracion.SIN_PERMISO });
    expect((await entorno.prisma.negocio.findUniqueOrThrow({ where: { id: b.negocio.id } })).nombreComercial).toBe('Negocio B');
    expect(await entorno.prisma.zonaCobertura.count({ where: { negocioId: b.negocio.id } })).toBe(0);
  });

  it('AC-003 / TC-026: empleado y domiciliario no pueden cambiar la configuración', async () => {
    const n = await negocioActivo(entorno.prisma);
    await empleadoDe(entorno.prisma, n.negocio.id, '900000021', 'EMPLEADO');
    await empleadoDe(entorno.prisma, n.negocio.id, '900000011', 'DOMICILIARIO');
    const { servicio } = crear(entorno.prisma);
    for (const actor of ['900000021', '900000011']) {
      expect(await servicio.configurarTope(actor, n.negocio.id, '4')).toMatchObject({ ok: false, error: ErrorConfiguracion.SIN_PERMISO });
    }
  });

  it('AC-004 / TC-027: el administrador recibe por separado el acceso de clientes y el de personal', async () => {
    const n = await negocioActivo(entorno.prisma);
    await empleadoDe(entorno.prisma, n.negocio.id);
    const { servicio } = crear(entorno.prisma);
    const admin = await servicio.consultarAccesos(n.admin, n.negocio.id);
    expect(admin.ok).toBe(true);
    if (!admin.ok) return;
    expect(admin.valor.clientes.codigo).toBe(n.codigoClientes);
    expect(admin.valor.personal?.codigo).toBe(n.codigoPersonal);
    expect(admin.valor.clientes.qr).toBeTruthy();
    expect(await servicio.consultarAccesos('900000021', n.negocio.id)).toMatchObject({ ok: false, error: ErrorConfiguracion.SIN_PERMISO });
  });

  it('AC-022 / TC-045: no guarda datos comerciales sin dirección o sin teléfono', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const sinDireccion = await servicio.actualizarDatosComerciales(n.admin, n.negocio.id, { nombreComercial: 'X', direccionFisica: '', telefonoContacto: '+576000000001' });
    const sinTelefono = await servicio.actualizarDatosComerciales(n.admin, n.negocio.id, { nombreComercial: 'X', direccionFisica: 'Calle 1', telefonoContacto: '' });
    expect(sinDireccion).toMatchObject({ ok: false, error: ErrorConfiguracion.DATO_OBLIGATORIO });
    expect(sinTelefono).toMatchObject({ ok: false, error: ErrorConfiguracion.DATO_OBLIGATORIO });
  });
});

describe('configuracion — tope de domiciliarios (REQ-003)', () => {
  it('AC-005 / TC-028: guarda un tope entero entre 1 y 7', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.configurarTope(n.admin, n.negocio.id, '5')).ok).toBe(true);
    expect(await servicio.topeVigente(n.negocio.id)).toBe(5);
  });

  it('AC-006 / TC-029: rechaza tope menor a 1, mayor a 7 o texto', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    for (const valor of ['-1', '9', 'tres']) {
      const r = await servicio.configurarTope(n.admin, n.negocio.id, valor);
      expect(r.ok).toBe(false);
    }
    expect(await servicio.topeVigente(n.negocio.id)).toBe(3);
  });

  it('AC-017 / TC-040: sin tope configurado se aplica 3', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.topeVigente(n.negocio.id)).toBe(3);
  });

  it('AC-029 / TC-050: rechaza 0 y 8; guarda 1 y 7', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.configurarTope(n.admin, n.negocio.id, '0')).toMatchObject({ ok: false, error: ErrorConfiguracion.FUERA_DE_RANGO });
    expect(await servicio.configurarTope(n.admin, n.negocio.id, '8')).toMatchObject({ ok: false, error: ErrorConfiguracion.FUERA_DE_RANGO });
    expect((await servicio.configurarTope(n.admin, n.negocio.id, '1')).ok).toBe(true);
    expect(await servicio.topeVigente(n.negocio.id)).toBe(1);
    expect((await servicio.configurarTope(n.admin, n.negocio.id, '7')).ok).toBe(true);
    expect(await servicio.topeVigente(n.negocio.id)).toBe(7);
  });
});

describe('configuracion — zonas y tarifas (REQ-003)', () => {
  it('AC-007 / TC-030: registra un barrio único con tarifa válida como activo', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.registrarZona(n.admin, n.negocio.id, 'Barrio Prueba 1', 5000);
    expect(r.ok).toBe(true);
    expect(await servicio.zonasParaCotizar(n.negocio.id)).toEqual([expect.objectContaining({ nombreBarrio: 'Barrio Prueba 1', tarifa: 5000 })]);
  });

  it('AC-008 / TC-031: rechaza un barrio con el mismo nombre en el negocio', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    await servicio.registrarZona(n.admin, n.negocio.id, 'Barrio Prueba 1', 5000);
    expect(await servicio.registrarZona(n.admin, n.negocio.id, 'Barrio Prueba 1', 4000)).toMatchObject({ ok: false, error: ErrorConfiguracion.NOMBRE_DUPLICADO });
  });

  it('AC-009 / TC-032: la nueva tarifa aplica a pedidos futuros y no cambia los anteriores', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const z = await servicio.registrarZona(n.admin, n.negocio.id, 'Barrio Prueba 1', 5000);
    if (!z.ok) throw new Error('precondición');
    const previo = await entorno.prisma.pedido.create({ data: { negocioId: n.negocio.id, zonaId: z.valor.zonaId, tarifaDomicilio: 5000 } });
    expect((await servicio.actualizarTarifa(n.admin, n.negocio.id, z.valor.zonaId, 6000)).ok).toBe(true);
    expect(await servicio.zonasParaCotizar(n.negocio.id)).toEqual([expect.objectContaining({ tarifa: 6000 })]);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: previo.id } })).tarifaDomicilio).toBe(5000);
  });

  it('AC-010 / TC-033: un barrio inactivo no se ofrece para cotizar y su registro se conserva', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const z = await servicio.registrarZona(n.admin, n.negocio.id, 'Barrio Prueba 1', 5000);
    if (!z.ok) throw new Error('precondición');
    expect((await servicio.desactivarZona(n.admin, n.negocio.id, z.valor.zonaId)).ok).toBe(true);
    expect(await servicio.zonasParaCotizar(n.negocio.id)).toEqual([]);
    expect(await entorno.prisma.zonaCobertura.count({ where: { id: z.valor.zonaId } })).toBe(1);
  });

  it('AC-028 / TC-049: rechaza $50.001 y valores negativos; guarda $50.000 exactos', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.registrarZona(n.admin, n.negocio.id, 'Barrio Caro', 50001)).toMatchObject({ ok: false, error: ErrorConfiguracion.FUERA_DE_RANGO });
    expect(await servicio.registrarZona(n.admin, n.negocio.id, 'Barrio Negativo', -1)).toMatchObject({ ok: false, error: ErrorConfiguracion.FUERA_DE_RANGO });
    expect((await servicio.registrarZona(n.admin, n.negocio.id, 'Barrio Límite', 50000)).ok).toBe(true);
  });
});

describe('configuracion — horarios y festivos (REQ-003)', () => {
  it('AC-018 / TC-041: fuera del horario del día el negocio está cerrado', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    await servicio.configurarHorarioDia(n.admin, n.negocio.id, 2, { apertura: '08:00', cierre: '20:00' }); // martes
    expect((await servicio.consultarApertura(n.negocio.id, new Date('2026-12-01T21:00:00-05:00'))).abierto).toBe(false);
    expect((await servicio.consultarApertura(n.negocio.id, new Date('2026-12-01T12:00:00-05:00'))).abierto).toBe(true);
  });

  it('AC-025 / TC-046: el dueño agrega un festivo que ven los negocios; un administrador no puede', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.agregarFestivo(DUENO.telegramId, '2026-12-08', 'Inmaculada Concepción')).ok).toBe(true);
    const vistos = await servicio.festivosVisibles(n.admin, n.negocio.id);
    expect(vistos).toMatchObject({ ok: true, valor: [expect.objectContaining({ fecha: '2026-12-08' })] });
    expect(await servicio.agregarFestivo(n.admin, '2026-12-25', 'Navidad')).toMatchObject({ ok: false, error: ErrorConfiguracion.SIN_PERMISO });
  });

  it('AC-026 / TC-047: el festivo con horario propio 10:00 a 14:00 está cerrado a las 15:00 y muestra ese horario', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    await servicio.agregarFestivo(DUENO.telegramId, '2026-12-08', 'Inmaculada Concepción');
    await servicio.configurarFestivo(n.admin, n.negocio.id, '2026-12-08', { apertura: '10:00', cierre: '14:00' });
    const r = await servicio.consultarApertura(n.negocio.id, new Date('2026-12-08T15:00:00-05:00'));
    expect(r).toEqual({ abierto: false, horario: { apertura: '10:00', cierre: '14:00' } });
  });

  it('AC-027 / TC-048: el festivo marcado como cerrado está cerrado a cualquier hora', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    await servicio.configurarHorarioDia(n.admin, n.negocio.id, 2, { apertura: '08:00', cierre: '20:00' });
    await servicio.agregarFestivo(DUENO.telegramId, '2026-12-08', 'Inmaculada Concepción');
    await servicio.configurarFestivo(n.admin, n.negocio.id, '2026-12-08', null);
    for (const hora of ['08:30', '12:00', '19:59']) {
      expect((await servicio.consultarApertura(n.negocio.id, new Date(`2026-12-08T${hora}:00-05:00`))).abierto).toBe(false);
    }
  });
});

describe('configuracion — formas de pago y valor mínimo (REQ-003)', () => {
  it('AC-019 / TC-042: registra la forma de pago con su tipo, marca el cobro al entregar y el cliente solo ve las activas', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const efectivo = await servicio.registrarFormaPago(n.admin, n.negocio.id, 'EFECTIVO', 'Efectivo');
    const nequi = await servicio.registrarFormaPago(n.admin, n.negocio.id, 'TRANSFERENCIA', 'Nequi');
    expect(efectivo).toMatchObject({ ok: true, valor: { cobroAlEntregar: true } });
    expect(nequi).toMatchObject({ ok: true, valor: { cobroAlEntregar: false } });
    expect(await servicio.registrarFormaPago(n.admin, n.negocio.id, 'CRIPTO', 'Otra')).toMatchObject({ ok: false, error: ErrorConfiguracion.TIPO_NO_PERMITIDO });
    const nombres = (await servicio.formasPagoParaCliente(n.negocio.id)).map((f) => f.nombre).sort();
    expect(nombres).toEqual(['Efectivo', 'Nequi']);
  });

  it('AC-020 / TC-043: guarda un valor mínimo entero mayor o igual a $0', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect((await servicio.configurarValorMinimo(n.admin, n.negocio.id, '10000')).ok).toBe(true);
    expect(await servicio.valorMinimoVigente(n.negocio.id)).toBe(10000);
    expect((await servicio.configurarValorMinimo(n.admin, n.negocio.id, '0')).ok).toBe(true);
    expect(await servicio.valorMinimoVigente(n.negocio.id)).toBe(0);
  });

  it('AC-021 / TC-044: rechaza un valor mínimo negativo o texto y conserva el anterior', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    await servicio.configurarValorMinimo(n.admin, n.negocio.id, '10000');
    expect((await servicio.configurarValorMinimo(n.admin, n.negocio.id, '-5')).ok).toBe(false);
    expect((await servicio.configurarValorMinimo(n.admin, n.negocio.id, 'diez mil')).ok).toBe(false);
    expect(await servicio.valorMinimoVigente(n.negocio.id)).toBe(10000);
  });
});

describe('configuracion — suscripción (REQ-004)', () => {
  async function pedidosEn(negocioId: string) {
    const estados = ['RECIBIDO', 'EN_PREPARACION', 'LISTO_PARA_RECOGER', 'RECOGIDO', 'EN_CAMINO'] as const;
    const creados: Record<string, string> = {};
    for (const estado of estados) {
      const p = await entorno.prisma.pedido.create({ data: { negocioId, estado, clienteTelegramId: '900000031', domiciliarioTelegramId: '900000011' } });
      creados[estado] = p.id;
    }
    return creados;
  }

  it('AC-011 / TC-034: el dueño ve nombre y estado de suscripción, sin pedidos, clientes ni repartidores', async () => {
    await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.listarSuscripciones(DUENO.telegramId);
    expect(r).toMatchObject({ ok: true, valor: [{ nombreComercial: 'Arepas de Prueba', estadoSuscripcion: 'AL_DIA' }] });
    expect(JSON.stringify(r)).not.toMatch(/pedido|900000031|900000011/i);
  });

  it('AC-012 / TC-035: antes de vencer muestra el número exacto de pedidos a cancelar', async () => {
    const n = await negocioActivo(entorno.prisma);
    await pedidosEn(n.negocio.id);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.prepararVencimiento(DUENO.telegramId, n.negocio.id)).toEqual({ ok: true, valor: { pedidosACancelar: 3 } });
    expect((await entorno.prisma.negocio.findUniqueOrThrow({ where: { id: n.negocio.id } })).estadoSuscripcion).toBe('AL_DIA');
  });

  it('AC-013 / TC-036: al confirmar, vence, cancela los no despachados con motivo y responsable, bloquea pedidos y notifica', async () => {
    const n = await negocioActivo(entorno.prisma);
    const ids = await pedidosEn(n.negocio.id);
    const { servicio, notificador } = crear(entorno.prisma);
    expect(await servicio.confirmarVencimiento(DUENO.telegramId, n.negocio.id, { confirmado: true })).toEqual({ ok: true, valor: { cancelados: 3 } });
    for (const estado of ['RECIBIDO', 'EN_PREPARACION', 'LISTO_PARA_RECOGER']) {
      const p = await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: ids[estado] } });
      expect(p).toMatchObject({ estado: 'CANCELADO', motivoCancelacion: 'suscripción vencida', canceladoPor: DUENO.telegramId });
    }
    expect(await servicio.admitePedidos(n.negocio.id)).toBe(false);
    expect(notificador.para(n.admin).length).toBeGreaterThan(0);
    expect(notificador.para('900000031').length).toBeGreaterThan(0);
    expect(notificador.para('900000011').length).toBeGreaterThan(0);
  });

  it('AC-014 / TC-037: los pedidos «recogido» y «en camino» siguen su curso al vencer', async () => {
    const n = await negocioActivo(entorno.prisma);
    const ids = await pedidosEn(n.negocio.id);
    const { servicio } = crear(entorno.prisma);
    await servicio.confirmarVencimiento(DUENO.telegramId, n.negocio.id, { confirmado: true });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: ids.RECOGIDO } })).estado).toBe('RECOGIDO');
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: ids.EN_CAMINO } })).estado).toBe('EN_CAMINO');
  });

  it('AC-015 / TC-038: reactivar deja la suscripción al día y vuelve a admitir pedidos', async () => {
    const n = await negocioActivo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    await servicio.confirmarVencimiento(DUENO.telegramId, n.negocio.id, { confirmado: true });
    expect((await servicio.reactivarSuscripcion(DUENO.telegramId, n.negocio.id, { confirmado: true })).ok).toBe(true);
    expect(await servicio.admitePedidos(n.negocio.id)).toBe(true);
  });

  it('AC-016 / TC-039: administrador y empleado no pueden cambiar la suscripción', async () => {
    const n = await negocioActivo(entorno.prisma);
    await empleadoDe(entorno.prisma, n.negocio.id);
    const { servicio } = crear(entorno.prisma);
    for (const actor of [n.admin, '900000021']) {
      expect(await servicio.confirmarVencimiento(actor, n.negocio.id, { confirmado: true })).toMatchObject({ ok: false, error: ErrorConfiguracion.SIN_PERMISO });
    }
    expect((await entorno.prisma.negocio.findUniqueOrThrow({ where: { id: n.negocio.id } })).estadoSuscripcion).toBe('AL_DIA');
  });
});

describe('configuracion — reglas críticas', () => {
  it('Reglas críticas / TC-051: ningún mensaje a terceros ni log expone teléfonos ni Telegram ID', async () => {
    const n = await negocioActivo(entorno.prisma);
    await entorno.prisma.pedido.create({ data: { negocioId: n.negocio.id, estado: 'RECIBIDO', clienteTelegramId: '900000031' } });
    const { servicio, notificador, registro } = crear(entorno.prisma);
    await servicio.confirmarVencimiento(DUENO.telegramId, n.negocio.id, { confirmado: true });
    const aTerceros = JSON.stringify(notificador.mensajes.filter((m) => m.telegramId !== '900000031'));
    const logs = registro.lineas.join('\n');
    for (const valor of [...SENSIBLES.telefonos, '900000031', '+573000000031']) {
      expect(aTerceros).not.toContain(valor);
      expect(logs).not.toContain(valor);
    }
    expect(notificador.mensajes.length).toBeGreaterThan(0);
  });
});
