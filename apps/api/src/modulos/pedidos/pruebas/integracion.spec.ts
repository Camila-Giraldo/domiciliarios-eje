/**
 * Pruebas rojas del módulo pedidos (SPEC-004 v1.3, incremento 1). Casos: qa/casos/TC-pedidos.md.
 * PostgreSQL real (Testcontainers); oráculos definitivos de la SPEC aprobada.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { BorradorPedido, ErrorPedidos, PedidosServicio } from '../pedidos.contrato';

let entorno: Entorno;
const CLIENTE = '900000031';
const TELEFONO_CLIENTE = '+573000000031';
const DIRECCION = 'Calle Prueba 12-34';

function crear(prisma: PrismaClient, momento = '2026-12-01T10:00:00-05:00') {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date(momento));
  return { servicio: new PedidosServicio(prisma, notificador, reloj, registro), notificador, registro, reloj };
}

/** Negocio listo para recibir pedidos: horario 08:00-20:00 todos los días, mínimo $10.000, zona de $5.000, dos formas de pago y dos productos. */
async function negocioListo(prisma: PrismaClient, opciones: { conCliente?: boolean } = { conCliente: true }) {
  const n = await negocioActivo(prisma);
  const negocioId = n.negocio.id;
  await prisma.configuracionNegocio.create({ data: { negocioId, valorMinimoCompra: 10000 } });
  for (let dia = 0; dia < 7; dia++) {
    await prisma.horarioAtencion.create({ data: { negocioId, diaSemana: dia, apertura: '08:00', cierre: '20:00' } });
  }
  const zona = await prisma.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Barrio Prueba 1', nombreNormalizado: 'barrio prueba 1', tarifaDomicilio: 5000 } });
  const otraZona = await prisma.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Barrio Inactivo', nombreNormalizado: 'barrio inactivo', tarifaDomicilio: 3000, activa: false } });
  const efectivo = await prisma.formaPagoNegocio.create({ data: { negocioId, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: true } });
  const categoria = await prisma.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  const arepa = await prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
  const jugo = await prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: categoria.id, nombre: 'Jugo', nombreNormalizado: 'jugo', precio: 4000 } });
  if (opciones.conCliente) {
    const u = await prisma.usuario.create({ data: { telegramId: CLIENTE, nombreCuenta: 'Cliente Prueba', telefonoVerificado: TELEFONO_CLIENTE } });
    await prisma.clienteNegocio.create({ data: { negocioId, usuarioId: u.id, telefonoVerificado: TELEFONO_CLIENTE } });
  }
  const empleado = await prisma.usuario.create({ data: { telegramId: '900000021', nombreCuenta: 'Empleado Prueba' } });
  await prisma.vinculacionPersonal.create({ data: { negocioId, usuarioId: empleado.id, rol: 'EMPLEADO' } });
  const domiciliario = await prisma.usuario.create({ data: { telegramId: '900000011', nombreCuenta: 'Domiciliario Prueba' } });
  await prisma.vinculacionPersonal.create({ data: { negocioId, usuarioId: domiciliario.id, rol: 'DOMICILIARIO' } });
  return { ...n, negocioId, zona, otraZona, efectivo, arepa, jugo };
}

function borrador(ctx: Awaited<ReturnType<typeof negocioListo>>, over: Partial<BorradorPedido> = {}): BorradorPedido {
  return {
    items: [{ productoId: ctx.arepa.id, cantidad: 1 }, { productoId: ctx.jugo.id, cantidad: 1 }],
    zonaId: ctx.zona.id,
    direccion: DIRECCION,
    referencias: 'Casa azul',
    pin: { lat: 5.07, lng: -75.51 },
    formaPagoId: ctx.efectivo.id,
    ...over,
  };
}

async function pedidoEn(prisma: PrismaClient, negocioId: string, estado: 'RECIBIDO' | 'EN_PREPARACION' | 'LISTO_PARA_RECOGER' | 'RECOGIDO' | 'EN_CAMINO') {
  return prisma.pedido.create({ data: { negocioId, estado, clienteTelegramId: CLIENTE, total: 15000 } });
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

describe('pedidos — registro del cliente (REQ-006)', () => {
  it('AC-001 / TC-068: una persona nueva debe registrarse y puede leer el texto completo de la autorización', async () => {
    const ctx = await negocioListo(entorno.prisma, { conCliente: false });
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.ingresarComoCliente(CLIENTE, ctx.codigoClientes)).toEqual({ ok: true, valor: { negocioId: ctx.negocioId, requiereRegistro: true } });
    const texto = await servicio.textoAutorizacionCliente(ctx.negocioId);
    expect(texto.texto).toMatch(/mayor de 18 años/i);
    expect(texto.texto).toContain('Arepas de Prueba');
  });

  it('AC-002 / TC-069: al aceptar guarda fecha, hora y versión del texto', async () => {
    const ctx = await negocioListo(entorno.prisma, { conCliente: false });
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.registrarCliente({
      telegramId: CLIENTE, nombreCuenta: 'Cliente Prueba', codigoAcceso: ctx.codigoClientes,
      autorizacion: { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: 'v1' },
      contacto: { viaBotonNativo: true, telegramIdDelContacto: CLIENTE, telefono: TELEFONO_CLIENTE },
    });
    expect(r.ok).toBe(true);
    const a = await entorno.prisma.autorizacionDatos.findFirstOrThrow({ where: { tipo: 'CLIENTE_NEGOCIO', negocioId: ctx.negocioId } });
    expect(a).toMatchObject({ version: 'v1', mayorEdadConfirmada: true });
    expect(a.fechaAceptacion).toBeInstanceOf(Date);
  });

  it('AC-003 / TC-070: rechaza el teléfono escrito a mano', async () => {
    const ctx = await negocioListo(entorno.prisma, { conCliente: false });
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.registrarCliente({
      telegramId: CLIENTE, nombreCuenta: 'Cliente Prueba', codigoAcceso: ctx.codigoClientes,
      autorizacion: { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: 'v1' },
      contacto: { viaBotonNativo: false, telegramIdDelContacto: CLIENTE, telefono: TELEFONO_CLIENTE },
    });
    expect(r).toMatchObject({ ok: false, error: ErrorPedidos.CONTACTO_NO_NATIVO });
    expect(await entorno.prisma.clienteNegocio.count()).toBe(0);
  });

  it('AC-004 / TC-071: con el botón nativo registra el teléfono verificado y lo vincula como cliente de ese negocio', async () => {
    const ctx = await negocioListo(entorno.prisma, { conCliente: false });
    const { servicio } = crear(entorno.prisma);
    await servicio.registrarCliente({
      telegramId: CLIENTE, nombreCuenta: 'Cliente Prueba', codigoAcceso: ctx.codigoClientes,
      autorizacion: { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: 'v1' },
      contacto: { viaBotonNativo: true, telegramIdDelContacto: CLIENTE, telefono: TELEFONO_CLIENTE },
    });
    const cliente = await entorno.prisma.clienteNegocio.findFirstOrThrow();
    expect(cliente).toMatchObject({ negocioId: ctx.negocioId, telefonoVerificado: TELEFONO_CLIENTE });
  });

  it('AC-005 / TC-072: un cliente del negocio A que entra por el acceso de B debe registrarse de nuevo en B', async () => {
    await negocioListo(entorno.prisma);
    const b = await negocioActivo(entorno.prisma, 'Negocio B', 'Manizales', '900000003');
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.ingresarComoCliente(CLIENTE, b.codigoClientes)).toEqual({ ok: true, valor: { negocioId: b.negocio.id, requiereRegistro: true } });
  });
});

describe('pedidos — armado y envío (REQ-006)', () => {
  it('AC-006 / TC-073: con la suscripción vencida no deja iniciar el pedido', async () => {
    const ctx = await negocioListo(entorno.prisma);
    await entorno.prisma.negocio.update({ where: { id: ctx.negocioId }, data: { estadoSuscripcion: 'VENCIDO' } });
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.iniciarPedido(CLIENTE, ctx.negocioId)).toMatchObject({ ok: false, error: ErrorPedidos.SUSCRIPCION_VENCIDA });
  });

  it('AC-007 / TC-074: fuera de horario informa que está cerrado y muestra el horario', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio } = crear(entorno.prisma, '2026-12-01T21:30:00-05:00');
    const r = await servicio.iniciarPedido(CLIENTE, ctx.negocioId);
    expect(r).toMatchObject({ ok: false, error: ErrorPedidos.NEGOCIO_CERRADO });
    if (!r.ok) expect(r.mensaje).toContain('08:00');
  });

  it('AC-008 / TC-075: rechaza un barrio sin cobertura', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.cotizar(CLIENTE, ctx.negocioId, borrador(ctx).items, ctx.otraZona.id)).toMatchObject({ ok: false, error: ErrorPedidos.SIN_COBERTURA });
  });

  it('AC-009 / TC-076: el total suma productos más los $5.000 del domicilio', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.cotizar(CLIENTE, ctx.negocioId, borrador(ctx).items, ctx.zona.id)).toEqual({ ok: true, valor: { subtotal: 10000, tarifa: 5000, total: 15000 } });
  });

  it('AC-010 / TC-077: antes de enviar muestra el resumen y pide confirmación', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: false });
    expect(r).toEqual({ ok: true, valor: { tipo: 'REQUIERE_CONFIRMACION', resumen: { subtotal: 10000, tarifa: 5000, total: 15000 } } });
    expect(await entorno.prisma.pedido.count()).toBe(0);
  });

  it('AC-011 / TC-078: confirmado, crea el pedido «recibido» con el pin, registra al cliente y avisa a administrador y empleados', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio, notificador } = crear(entorno.prisma);
    const r = await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true });
    expect(r).toMatchObject({ ok: true, valor: { tipo: 'CREADO' } });
    const pedido = await entorno.prisma.pedido.findFirstOrThrow();
    expect(pedido).toMatchObject({ estado: 'RECIBIDO', puntoEntregaLat: 5.07, puntoEntregaLng: -75.51, clienteTelegramId: CLIENTE, total: 15000 });
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: pedido.id, estadoNuevo: 'RECIBIDO', actorTelegramId: CLIENTE } })).toBe(1);
    expect(notificador.para(ctx.admin).length).toBeGreaterThan(0);
    expect(notificador.para('900000021').length).toBeGreaterThan(0);
  });

  it('AC-012 / TC-079: un pedido igual dentro de 5 minutos se detiene como posible duplicado', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio, reloj } = crear(entorno.prisma);
    await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true });
    reloj.avanzarMinutos(5);
    expect(await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true })).toEqual({ ok: true, valor: { tipo: 'POSIBLE_DUPLICADO' } });
    expect(await entorno.prisma.pedido.count()).toBe(1);
  });

  it('AC-013 / TC-080: si el cliente cancela ante el aviso de duplicado, se descarta sin tocar los pedidos existentes', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio, reloj } = crear(entorno.prisma);
    await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true });
    reloj.avanzarMinutos(2);
    expect(await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true, confirmaDuplicado: false })).toEqual({ ok: true, valor: { tipo: 'DESCARTADO' } });
    expect(await entorno.prisma.pedido.count()).toBe(1);
    expect((await entorno.prisma.pedido.findFirstOrThrow()).estado).toBe('RECIBIDO');
  });

  it('AC-019 / TC-086: si un producto quedó agotado al enviar, no crea el pedido y avisa', async () => {
    const ctx = await negocioListo(entorno.prisma);
    await entorno.prisma.producto.update({ where: { id: ctx.jugo.id }, data: { estado: 'AGOTADO' } });
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true })).toMatchObject({ ok: false, error: ErrorPedidos.PRODUCTO_NO_DISPONIBLE });
    expect(await entorno.prisma.pedido.count()).toBe(0);
  });

  it('AC-020 / TC-087: con productos por $9.999 y mínimo de $10.000 bloquea el envío', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const barato = await entorno.prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId: ctx.negocioId, categoriaId: ctx.arepa.categoriaId, nombre: 'Combo', nombreNormalizado: 'combo', precio: 9999 } });
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx, { items: [{ productoId: barato.id, cantidad: 1 }] }), { confirmado: true });
    expect(r).toMatchObject({ ok: false, error: ErrorPedidos.BAJO_VALOR_MINIMO });
  });

  it('AC-021 / TC-088: sin pin de ubicación no registra el pedido', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    const r = await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx, { pin: undefined }), { confirmado: true });
    expect(r).toMatchObject({ ok: false, error: ErrorPedidos.PIN_REQUERIDO });
    expect(await entorno.prisma.pedido.count()).toBe(0);
  });

  it('AC-024 / TC-089: las notificaciones al personal no llevan teléfono, dirección ni nombre del cliente', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio, notificador } = crear(entorno.prisma);
    await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true });
    const aPersonal = notificador.mensajes.filter((m) => m.telegramId !== CLIENTE && m.telegramId !== '900000011');
    expect(aPersonal.length).toBeGreaterThan(0);
    const texto = JSON.stringify(aPersonal);
    for (const valor of [TELEFONO_CLIENTE, DIRECCION, 'Cliente Prueba']) {
      expect(texto).not.toContain(valor);
    }
  });

  it('AC-026 / TC-090: un pedido igual a los 5 minutos y 1 segundo se registra sin aviso', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio, reloj } = crear(entorno.prisma);
    await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true });
    reloj.momento = new Date(reloj.momento.getTime() + 5 * 60_000 + 1000);
    expect(await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true })).toMatchObject({ ok: true, valor: { tipo: 'CREADO' } });
    expect(await entorno.prisma.pedido.count()).toBe(2);
  });

  it('AC-027 / TC-091: con productos por exactamente $10.000 permite el envío', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true })).toMatchObject({ ok: true, valor: { tipo: 'CREADO' } });
  });

  it('AC-028 / TC-092: a las 07:59 está cerrado y a las 08:00 deja continuar', async () => {
    const ctx = await negocioListo(entorno.prisma);
    expect(await crear(entorno.prisma, '2026-12-01T07:59:00-05:00').servicio.iniciarPedido(CLIENTE, ctx.negocioId)).toMatchObject({ ok: false, error: ErrorPedidos.NEGOCIO_CERRADO });
    expect((await crear(entorno.prisma, '2026-12-01T08:00:00-05:00').servicio.iniciarPedido(CLIENTE, ctx.negocioId)).ok).toBe(true);
  });
});

describe('pedidos — confirmación, rechazo y cancelación (REQ-007)', () => {
  it('AC-014 / TC-081: confirmar pasa a «en preparación», registra responsable y avisa al cliente con el total', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const p = await pedidoEn(entorno.prisma, ctx.negocioId, 'RECIBIDO');
    const { servicio, notificador } = crear(entorno.prisma);
    expect((await servicio.confirmarPedido('900000021', p.id, true)).ok).toBe(true);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('EN_PREPARACION');
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p.id, estadoNuevo: 'EN_PREPARACION', actorTelegramId: '900000021' } })).toBe(1);
    expect(JSON.stringify(notificador.para(CLIENTE))).toMatch(/15[.,]?000/);
  });

  it('AC-015 / TC-082: rechazar pasa a «rechazado», registra responsable y avisa al cliente', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const p = await pedidoEn(entorno.prisma, ctx.negocioId, 'RECIBIDO');
    const { servicio, notificador } = crear(entorno.prisma);
    expect((await servicio.rechazarPedido(ctx.admin, p.id, true)).ok).toBe(true);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('RECHAZADO');
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p.id, estadoNuevo: 'RECHAZADO', actorTelegramId: ctx.admin } })).toBe(1);
    expect(notificador.para(CLIENTE).length).toBeGreaterThan(0);
  });

  it('AC-016 / TC-083: el domiciliario no puede confirmar, rechazar ni cancelar', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const p = await pedidoEn(entorno.prisma, ctx.negocioId, 'RECIBIDO');
    const { servicio } = crear(entorno.prisma);
    expect(await servicio.confirmarPedido('900000011', p.id, true)).toMatchObject({ ok: false, error: ErrorPedidos.SIN_PERMISO });
    expect(await servicio.rechazarPedido('900000011', p.id, true)).toMatchObject({ ok: false, error: ErrorPedidos.SIN_PERMISO });
    expect(await servicio.cancelarPedido('900000011', p.id, true)).toMatchObject({ ok: false, error: ErrorPedidos.SIN_PERMISO });
  });

  it('AC-017 / TC-084: cliente o personal cancelan antes de «recogido» y se avisa a la otra parte', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio, notificador } = crear(entorno.prisma);
    for (const [estado, actor] of [['RECIBIDO', CLIENTE], ['EN_PREPARACION', '900000021'], ['LISTO_PARA_RECOGER', ctx.admin]] as const) {
      const p = await pedidoEn(entorno.prisma, ctx.negocioId, estado);
      expect((await servicio.cancelarPedido(actor, p.id, true)).ok).toBe(true);
      expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('CANCELADO');
      expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: p.id, estadoNuevo: 'CANCELADO', actorTelegramId: actor } })).toBe(1);
    }
    expect(notificador.para(ctx.admin).length).toBeGreaterThan(0);
    expect(notificador.para(CLIENTE).length).toBeGreaterThan(0);
  });

  it('AC-018 / TC-085: desde «recogido» o «en camino» nadie puede cancelar', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio } = crear(entorno.prisma);
    for (const estado of ['RECOGIDO', 'EN_CAMINO'] as const) {
      const p = await pedidoEn(entorno.prisma, ctx.negocioId, estado);
      for (const actor of [CLIENTE, ctx.admin, '900000021']) {
        expect(await servicio.cancelarPedido(actor, p.id, true)).toMatchObject({ ok: false, error: ErrorPedidos.ESTADO_NO_PERMITE });
      }
      expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe(estado);
    }
  });
});

describe('pedidos — reglas críticas', () => {
  it('Reglas críticas / TC-093: ningún log expone el teléfono, la dirección ni el Telegram ID del cliente', async () => {
    const ctx = await negocioListo(entorno.prisma);
    const { servicio, registro } = crear(entorno.prisma);
    await servicio.enviarPedido(CLIENTE, ctx.negocioId, borrador(ctx), { confirmado: true });
    const logs = registro.lineas.join('\n');
    for (const valor of [TELEFONO_CLIENTE, DIRECCION, CLIENTE]) {
      expect(logs).not.toContain(valor);
    }
    expect(await entorno.prisma.pedido.count()).toBe(1);
  });
});
