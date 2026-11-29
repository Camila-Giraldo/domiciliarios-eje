/**
 * Pruebas de S3 del incremento 4: pedidos registrados por el negocio (SPEC-009/REQ-015, TC-167 a TC-184).
 * PostgreSQL real (Testcontainers), datos sintéticos y oráculos aprobados por Camila el 2026-11-28.
 */
import { PrismaClient } from '@prisma/client';
import { Entorno, NotificadorEspia, RegistroEspia, RelojFijo, levantarBase, limpiar, negocioActivo } from '../../identidad/pruebas/apoyo';
import { ErrorPedidosNegocio, PedidosNegocioServicio, RegistroPedidoNegocioCmd } from '../pedidos-negocio.contrato';
import { DespachoServicio } from '../../despacho/despacho.contrato';
import { SeguimientoServicio } from '../../seguimiento/seguimiento.contrato';
import { PedidosServicio } from '../../pedidos/pedidos.contrato';
import { PrivacidadServicio } from '../../privacidad/privacidad.contrato';
import { VERSION_TEXTOS } from '../../../comunes/textos-legales';

let entorno: Entorno;
const E1 = '900000021';
const E2 = '900000022';
const D1 = '900000011';
const C1 = '900000031';
const TEL_C1 = '+573000000031';
const TEL_EXTERNO = '+573000000099';
const PUNTO = { lat: 5.07, lng: -75.51 };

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

function crear(prisma: PrismaClient, momento = '2026-12-05T18:40:00-05:00') {
  const notificador = new NotificadorEspia();
  const registro = new RegistroEspia();
  const reloj = new RelojFijo(new Date(momento));
  return {
    servicio: new PedidosNegocioServicio(prisma, notificador, reloj, registro),
    despacho: new DespachoServicio(prisma, notificador, reloj, registro),
    seguimiento: new SeguimientoServicio(prisma, notificador, reloj, registro),
    pedidos: new PedidosServicio(prisma, notificador, reloj, registro),
    privacidad: new PrivacidadServicio(prisma, notificador, reloj, registro),
    notificador, registro, reloj,
  };
}

async function escenario(p: PrismaClient) {
  const n1 = await negocioActivo(p);
  const negocioId = n1.negocio.id;
  const e1 = await p.usuario.create({ data: { telegramId: E1, nombreCuenta: 'Empleado Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e1.id, rol: 'EMPLEADO' } });
  const d1 = await p.usuario.create({ data: { telegramId: D1, nombreCuenta: 'Domiciliario Uno' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d1.id, rol: 'DOMICILIARIO', disponible: true } });
  await p.autorizacionDatos.create({ data: { usuarioId: d1.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version: 'v1', mayorEdadConfirmada: true } });
  const c1 = await p.usuario.create({ data: { telegramId: C1, nombreCuenta: 'Cliente Uno', telefonoVerificado: TEL_C1 } });
  await p.clienteNegocio.create({ data: { negocioId, usuarioId: c1.id, telefonoVerificado: TEL_C1 } });
  for (let dia = 0; dia < 7; dia++) await p.horarioAtencion.create({ data: { negocioId, diaSemana: dia, apertura: '08:00', cierre: '20:00' } });
  await p.configuracionNegocio.create({ data: { negocioId, valorMinimoCompra: 20000 } });
  const categoria = await p.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  const arepa = await p.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
  const empanada = await p.producto.create({
    data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: categoria.id, nombre: 'Empanada', nombreNormalizado: 'empanada', precio: 2500, estado: 'AGOTADO' },
  });
  const zona = await p.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Barrio Prueba', nombreNormalizado: 'barrio prueba', tarifaDomicilio: 5000 } });
  const efectivo = await p.formaPagoNegocio.create({ data: { negocioId, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: true } });
  const nequi = await p.formaPagoNegocio.create({ data: { negocioId, tipo: 'TRANSFERENCIA', nombre: 'Nequi', cobroAlEntregar: false } });
  return { n1, negocioId, arepa, empanada, zona, efectivo, nequi };
}

type Escenario = Awaited<ReturnType<typeof escenario>>;

function domicilio(x: Escenario, over: Partial<RegistroPedidoNegocioCmd> = {}): RegistroPedidoNegocioCmd {
  return {
    tipo: 'DOMICILIO',
    items: [{ productoId: x.arepa.id, cantidad: 2 }, { descripcion: 'Jugo de mora', valor: 4000 }],
    formaPagoId: x.nequi.id, zonaId: x.zona.id, direccion: 'Calle 1 # 2-3', telefono: TEL_EXTERNO, punto: PUNTO,
    autorizacionDatos: true,
    ...over,
  };
}

function local(x: Escenario, over: Partial<RegistroPedidoNegocioCmd> = {}): RegistroPedidoNegocioCmd {
  return { tipo: 'LOCAL', items: [{ productoId: x.arepa.id, cantidad: 1 }], formaPagoId: x.efectivo.id, autorizacionDatos: false, ...over };
}

async function registrado(ctx: ReturnType<typeof crear>, actor: string, negocioId: string, cmd: RegistroPedidoNegocioCmd): Promise<string> {
  const r = await ctx.servicio.registrar(actor, negocioId, cmd, { confirmado: true });
  if (!r.ok || r.valor.tipo !== 'CREADO') throw new Error(`no se registró: ${JSON.stringify(r)}`);
  return r.valor.pedidoId;
}

describe('pedidos del negocio — registro (SPEC-009 REQ-015)', () => {
  it('AC-001 / TC-167: a domicilio queda «en preparación» con responsable, total con la tarifa y la autorización puesta por el sistema', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const id = await registrado(ctx, E1, x.negocioId, domicilio(x));
    const p = await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } });
    expect(p).toMatchObject({
      estado: 'EN_PREPARACION', tipo: 'DOMICILIO', origen: 'NEGOCIO', registradoPorTelegramId: E1, clienteTelegramId: null,
      subtotalProductos: 16000, tarifaDomicilio: 5000, total: 21000, zonaId: x.zona.id, formaPagoId: x.nequi.id,
      direccionEntrega: 'Calle 1 # 2-3', telefonoContacto: TEL_EXTERNO, puntoEntregaLat: PUNTO.lat, puntoEntregaLng: PUNTO.lng,
      autorizacionDatosEn: new Date('2026-12-05T18:40:00-05:00'), autorizacionDatosVersion: VERSION_TEXTOS,
    });
    const traza = await entorno.prisma.trazabilidadEstadoPedido.findMany({ where: { pedidoId: id } });
    expect(traza).toEqual([expect.objectContaining({ estadoAnterior: null, estadoNuevo: 'EN_PREPARACION', actorTelegramId: E1 })]);
    const detalles = await entorno.prisma.detallePedido.findMany({ where: { pedidoId: id }, orderBy: { precioSnapshot: 'asc' } });
    expect(detalles.map((d) => [d.productoId, d.nombreSnapshot, d.precioSnapshot, d.cantidad])).toEqual([
      [null, 'Jugo de mora', 4000, 1],
      [x.arepa.id, 'Arepa', 6000, 2],
    ]);
  });

  it('CL-001 / TC-168: sin punto en el mapa, dirección o teléfono se rechaza y no se crea el pedido', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const casos: [Partial<RegistroPedidoNegocioCmd>, string][] = [
      [{ punto: undefined }, ErrorPedidosNegocio.PUNTO_REQUERIDO],
      [{ direccion: '  ' }, ErrorPedidosNegocio.DATO_OBLIGATORIO],
      [{ telefono: undefined }, ErrorPedidosNegocio.DATO_OBLIGATORIO],
    ];
    for (const [over, error] of casos) {
      expect(await ctx.servicio.registrar(E1, x.negocioId, domicilio(x, over), { confirmado: true })).toMatchObject({ ok: false, error });
    }
    expect(await entorno.prisma.pedido.count()).toBe(0);
  });

  it('AC-002 / TC-169: con datos de contacto la casilla de autorización es obligatoria', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    expect(await ctx.servicio.registrar(E1, x.negocioId, domicilio(x, { autorizacionDatos: false }), { confirmado: true }))
      .toMatchObject({ ok: false, error: ErrorPedidosNegocio.AUTORIZACION_REQUERIDA });
    expect(await ctx.servicio.registrar(E1, x.negocioId, local(x, { telefono: TEL_EXTERNO }), { confirmado: true }))
      .toMatchObject({ ok: false, error: ErrorPedidosNegocio.AUTORIZACION_REQUERIDA });
    expect(await entorno.prisma.pedido.count()).toBe(0);
    const sinDatos = await registrado(ctx, E1, x.negocioId, local(x));
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: sinDatos } })).autorizacionDatosEn).toBeNull();
    const conTelefono = await registrado(ctx, E1, x.negocioId, local(x, { telefono: TEL_EXTERNO, autorizacionDatos: true }));
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: conTelefono } })).toMatchObject({
      telefonoContacto: TEL_EXTERNO, autorizacionDatosEn: new Date('2026-12-05T18:40:00-05:00'), autorizacionDatosVersion: VERSION_TEXTOS,
    });
  });

  it('AC-004 / TC-171: en el local sin datos queda «en preparación» sin zona, mapa ni casilla; tarifa 0', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const id = await registrado(ctx, E1, x.negocioId, local(x));
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).toMatchObject({
      estado: 'EN_PREPARACION', tipo: 'LOCAL', registradoPorTelegramId: E1, zonaId: null, tarifaDomicilio: 0, total: 6000,
      direccionEntrega: null, telefonoContacto: null, puntoEntregaLat: null, autorizacionDatosEn: null,
    });
  });

  it('AC-005 / TC-172: domiciliario, cliente o una cuenta sin papel no pueden; el administrador sí', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    for (const actor of [D1, C1, '900000077']) {
      expect(await ctx.servicio.registrar(actor, x.negocioId, local(x), { confirmado: true }))
        .toMatchObject({ ok: false, error: ErrorPedidosNegocio.SIN_PERMISO });
    }
    expect(await entorno.prisma.pedido.count()).toBe(0);
    await registrado(ctx, x.n1.admin, x.negocioId, local(x));
    expect(await entorno.prisma.pedido.count()).toBe(1);
  });

  it('AC-008 / TC-175: fuera de horario y por debajo del mínimo se guarda igual', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma, '2026-12-05T22:00:00-05:00');
    const id = await registrado(ctx, E1, x.negocioId, domicilio(x, { items: [{ productoId: x.arepa.id, cantidad: 1 }] }));
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).toMatchObject({ estado: 'EN_PREPARACION', total: 11000 });
  });

  it('AC-011 / TC-178: con la suscripción vencida no se registra ningún pedido', async () => {
    const x = await escenario(entorno.prisma);
    await entorno.prisma.negocio.update({ where: { id: x.negocioId }, data: { estadoSuscripcion: 'VENCIDO' } });
    const ctx = crear(entorno.prisma);
    for (const cmd of [domicilio(x), local(x)]) {
      expect(await ctx.servicio.registrar(E1, x.negocioId, cmd, { confirmado: true })).toMatchObject({ ok: false, error: ErrorPedidosNegocio.SUSCRIPCION_VENCIDA });
    }
    expect(await entorno.prisma.pedido.count()).toBe(0);
  });

  it('AC-012 / TC-179: la fecha es la del registro y se ignora la que se envíe', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const cmd = { ...local(x), fecha: '2026-12-01T09:00:00-05:00', creadoEn: '2026-12-01T09:00:00-05:00' } as RegistroPedidoNegocioCmd;
    const id = await registrado(ctx, E1, x.negocioId, cmd);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).creadoEn).toEqual(new Date('2026-12-05T18:40:00-05:00'));
  });

  it('CL-003 / TC-180: sin zonas activas no hay pedidos a domicilio; en el local sí', async () => {
    const x = await escenario(entorno.prisma);
    await entorno.prisma.zonaCobertura.updateMany({ where: { negocioId: x.negocioId }, data: { activa: false } });
    const ctx = crear(entorno.prisma);
    expect(await ctx.servicio.registrar(E1, x.negocioId, domicilio(x), { confirmado: true })).toMatchObject({ ok: false, error: ErrorPedidosNegocio.SIN_ZONAS });
    await registrado(ctx, E1, x.negocioId, local(x));
  });

  it('RF-002, BR-006, BR-007 / TC-181: validación del consumo, la forma de pago, la zona y el ítem libre', async () => {
    const x = await escenario(entorno.prisma);
    const n2 = await negocioActivo(entorno.prisma, 'Negocio B', 'Manizales', '900000003');
    const pagoAjeno = await entorno.prisma.formaPagoNegocio.create({ data: { negocioId: n2.negocio.id, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: true } });
    const zonaAjena = await entorno.prisma.zonaCobertura.create({ data: { negocioId: n2.negocio.id, nombreBarrio: 'Otro', nombreNormalizado: 'otro', tarifaDomicilio: 1000 } });
    const inactiva = await entorno.prisma.formaPagoNegocio.create({ data: { negocioId: x.negocioId, tipo: 'DATAFONO', nombre: 'Datáfono', cobroAlEntregar: true, activa: false } });
    const zonaInactiva = await entorno.prisma.zonaCobertura.create({ data: { negocioId: x.negocioId, nombreBarrio: 'Cerrado', nombreNormalizado: 'cerrado', tarifaDomicilio: 1000, activa: false } });
    const ctx = crear(entorno.prisma);
    const rechazos: [RegistroPedidoNegocioCmd, string][] = [
      [local(x, { formaPagoId: '' }), ErrorPedidosNegocio.FORMA_PAGO_INVALIDA],
      [local(x, { formaPagoId: inactiva.id }), ErrorPedidosNegocio.FORMA_PAGO_INVALIDA],
      [local(x, { formaPagoId: pagoAjeno.id }), ErrorPedidosNegocio.FORMA_PAGO_INVALIDA],
      [domicilio(x, { zonaId: zonaInactiva.id }), ErrorPedidosNegocio.SIN_COBERTURA],
      [domicilio(x, { zonaId: zonaAjena.id }), ErrorPedidosNegocio.SIN_COBERTURA],
      [local(x, { items: [{ productoId: x.empanada.id, cantidad: 1 }] }), ErrorPedidosNegocio.PRODUCTO_NO_DISPONIBLE],
      [local(x, { items: [] }), ErrorPedidosNegocio.SIN_ITEMS],
      [local(x, { items: [{ descripcion: 'Jugo', valor: 0 }] }), ErrorPedidosNegocio.ITEM_INVALIDO],
      [local(x, { items: [{ descripcion: '  ', valor: 1000 }] }), ErrorPedidosNegocio.ITEM_INVALIDO],
      [local(x, { items: [{ descripcion: 'x'.repeat(81), valor: 1000 }] }), ErrorPedidosNegocio.ITEM_INVALIDO],
      [local(x, { items: [{ productoId: x.arepa.id, cantidad: 0 }] }), ErrorPedidosNegocio.ITEM_INVALIDO],
    ];
    for (const [cmd, error] of rechazos) {
      expect(await ctx.servicio.registrar(E1, x.negocioId, cmd, { confirmado: true })).toMatchObject({ ok: false, error });
    }
    expect(await entorno.prisma.pedido.count()).toBe(0);
    const id = await registrado(ctx, E1, x.negocioId, local(x, { items: [{ descripcion: 'x', valor: 1 }] }));
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).total).toBe(1);
  });

  it('RF-010 / TC-182: sin confirmar muestra el resumen y no guarda', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    expect(await ctx.servicio.registrar(E1, x.negocioId, domicilio(x), { confirmado: false })).toEqual({
      ok: true, valor: { tipo: 'REQUIERE_CONFIRMACION', resumen: { subtotal: 16000, tarifa: 5000, total: 21000 } },
    });
    expect(await ctx.servicio.cotizar(E1, x.negocioId, local(x))).toEqual({ ok: true, valor: { subtotal: 6000, tarifa: 0, total: 6000 } });
    expect(await entorno.prisma.pedido.count()).toBe(0);
  });

  it('datos del formulario: catálogo, zonas y formas de pago activas, y el aviso vigente (solo personal)', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const r = await ctx.servicio.datosRegistro(E1, x.negocioId);
    expect(r.ok && r.valor.productos.map((p) => [p.nombre, p.precio, p.disponible])).toEqual([['Arepa', 6000, true], ['Empanada', 2500, false]]);
    expect(r.ok && r.valor.zonas).toEqual([{ zonaId: x.zona.id, nombre: 'Barrio Prueba', tarifa: 5000 }]);
    expect(r.ok && r.valor.formasPago.map((f) => f.nombre).sort()).toEqual(['Efectivo', 'Nequi']);
    expect(r.ok && r.valor.aviso.version).toBe(VERSION_TEXTOS);
    expect(r.ok && r.valor.aviso.texto.length).toBeGreaterThan(50);
    expect(await ctx.servicio.datosRegistro(D1, x.negocioId)).toMatchObject({ ok: false, error: ErrorPedidosNegocio.SIN_PERMISO });
  });
});

describe('pedidos del negocio — avisos, despacho y cierre (SPEC-009 REQ-015)', () => {
  async function hastaEnCamino(ctx: ReturnType<typeof crear>, pedidoId: string) {
    expect(await ctx.despacho.marcarListo(E1, pedidoId)).toMatchObject({ ok: true });
    const a = await ctx.despacho.asignar(E1, pedidoId, D1, true);
    if (!a.ok) throw new Error(JSON.stringify(a));
    expect(await ctx.despacho.responderAsignacion(D1, a.valor.asignacionId, true)).toMatchObject({ ok: true });
    expect(await ctx.despacho.marcarRecogido(D1, pedidoId, true)).toMatchObject({ ok: true });
    await ctx.seguimiento.recibirUbicacion(D1, { lat: 5.068, lng: -75.517, enVivo: true, vivoHasta: new Date('2026-12-05T20:00:00-05:00') });
    expect(await ctx.seguimiento.iniciarRecorrido(D1, pedidoId, true)).toMatchObject({ ok: true });
  }

  it('AC-003 / TC-170: sin cliente del bot con ese teléfono nadie fuera del negocio recibe avisos ni el mapa', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const id = await registrado(ctx, E1, x.negocioId, domicilio(x));
    await hastaEnCamino(ctx, id);
    const permitidos = new Set([x.n1.admin, E1, D1]);
    expect(ctx.notificador.mensajes.filter((m) => !permitidos.has(m.telegramId))).toEqual([]);
    // Registro («en preparación»), «listo para recoger», «recogido» y «en camino».
    expect(await entorno.prisma.trazabilidadEstadoPedido.count({ where: { pedidoId: id } })).toBe(4);
    expect(await ctx.seguimiento.seguimientoPedido(C1, id)).toMatchObject({ ok: false, error: 'SIN_PERMISO' });
  });

  it('AC-006 / TC-173: sigue el mismo ciclo de despacho y respeta el tope del domiciliario', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const id = await registrado(ctx, E1, x.negocioId, domicilio(x, { formaPagoId: x.efectivo.id }));
    await hastaEnCamino(ctx, id);
    expect(await ctx.seguimiento.marcarEntregado(D1, id, { confirmado: true, cobrado: true })).toMatchObject({ ok: true });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).estado).toBe('ENTREGADO');
    // Tope 3 (por defecto): con 3 asignaciones activas no se le asigna una cuarta.
    for (let i = 0; i < 3; i++) {
      const otro = await registrado(ctx, E1, x.negocioId, domicilio(x));
      expect(await ctx.despacho.asignar(E1, otro, D1, true)).toMatchObject({ ok: true });
    }
    const cuarto = await registrado(ctx, E1, x.negocioId, domicilio(x));
    expect(await ctx.despacho.asignar(E1, cuarto, D1, true)).toMatchObject({ ok: false, error: 'TOPE_ALCANZADO' });
  });

  it('AC-009 / TC-176: el cliente del bot con ese teléfono recibe avisos y el mapa, pero no lo ve como suyo ni lo cancela', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const id = await registrado(ctx, E1, x.negocioId, domicilio(x, { telefono: TEL_C1 }));
    expect(ctx.notificador.para(C1).map((m) => m.plantilla)).toEqual(['pedido_registrado_negocio']);
    await hastaEnCamino(ctx, id);
    expect(ctx.notificador.para(C1).map((m) => m.plantilla)).toEqual(['pedido_registrado_negocio', 'pedido_listo_cliente', 'pedido_recogido', 'pedido_en_camino']);
    expect(ctx.notificador.para(C1).at(-1)!.datos).toMatchObject({ pedidoId: id, negocioId: x.negocioId });
    expect(await ctx.seguimiento.seguimientoPedido(C1, id)).toMatchObject({ ok: true, valor: { estado: 'EN_CAMINO' } });
    expect(await ctx.pedidos.misPedidos(C1)).toEqual([]);
    const estado = await ctx.pedidos.verEstado(C1);
    expect(estado.ok && estado.valor.flatMap((n) => n.pedidos)).toEqual([]);
    const otro = await registrado(ctx, E1, x.negocioId, domicilio(x, { telefono: TEL_C1 }));
    expect(await ctx.pedidos.cancelarPedido(C1, otro, true)).toMatchObject({ ok: false, error: 'SIN_PERMISO' });
  });

  it('AC-010 / TC-177: un pedido en el local se entrega o se cancela en el negocio y no pasa por despacho', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const id = await registrado(ctx, E1, x.negocioId, local(x));
    expect(await ctx.servicio.entregarEnLocal(E1, id, false)).toMatchObject({ ok: false, error: ErrorPedidosNegocio.CONFIRMACION_REQUERIDA });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).estado).toBe('EN_PREPARACION');
    expect(await ctx.servicio.entregarEnLocal(E1, id, true)).toEqual({ ok: true });
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).estado).toBe('ENTREGADO');
    expect(await entorno.prisma.trazabilidadEstadoPedido.findFirst({ where: { pedidoId: id, estadoNuevo: 'ENTREGADO' } }))
      .toMatchObject({ estadoAnterior: 'EN_PREPARACION', actorTelegramId: E1, fechaHora: new Date('2026-12-05T18:40:00-05:00') });

    const otro = await registrado(ctx, E1, x.negocioId, local(x));
    for (const actor of [D1, C1]) {
      expect(await ctx.servicio.entregarEnLocal(actor, otro, true)).toMatchObject({ ok: false, error: ErrorPedidosNegocio.SIN_PERMISO });
    }
    expect(await ctx.despacho.marcarListo(E1, otro)).toMatchObject({ ok: false, error: 'ESTADO_NO_PERMITE' });
    expect(await ctx.despacho.asignar(E1, otro, D1, true)).toMatchObject({ ok: false, error: 'ESTADO_NO_PERMITE' });
    const consola = await ctx.despacho.consolaDespacho(E1, x.negocioId);
    expect(consola.ok && consola.valor.pedidosSinRepartidor.map((p) => p.pedidoId)).not.toContain(otro);
    expect(await ctx.pedidos.cancelarPedido(E1, otro, true)).toEqual({ ok: true });
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: otro } })).toMatchObject({ estado: 'CANCELADO', canceladoPor: E1 });

    const domi = await registrado(ctx, E1, x.negocioId, domicilio(x));
    expect(await ctx.servicio.entregarEnLocal(E1, domi, true)).toMatchObject({ ok: false, error: ErrorPedidosNegocio.ESTADO_NO_PERMITE });
  });

  it('RNF-002 / TC-183: el personal de otro negocio no registra, no entrega ni ve el seguimiento', async () => {
    const x = await escenario(entorno.prisma);
    const n2 = await negocioActivo(entorno.prisma, 'Negocio B', 'Manizales', '900000003');
    const e2 = await entorno.prisma.usuario.create({ data: { telegramId: E2, nombreCuenta: 'Empleado B' } });
    await entorno.prisma.vinculacionPersonal.create({ data: { negocioId: n2.negocio.id, usuarioId: e2.id, rol: 'EMPLEADO' } });
    const ctx = crear(entorno.prisma);
    const enLocal = await registrado(ctx, E1, x.negocioId, local(x));
    const domi = await registrado(ctx, E1, x.negocioId, domicilio(x));
    expect(await ctx.servicio.registrar(E2, x.negocioId, local(x), { confirmado: true })).toMatchObject({ ok: false, error: ErrorPedidosNegocio.SIN_PERMISO });
    expect(await ctx.servicio.entregarEnLocal(E2, enLocal, true)).toMatchObject({ ok: false, error: ErrorPedidosNegocio.SIN_PERMISO });
    const seg = await ctx.seguimiento.seguimientoPedido(E2, domi);
    expect(seg).toMatchObject({ ok: false, error: 'SIN_PERMISO' });
    expect(JSON.stringify(seg)).not.toContain(TEL_EXTERNO);
  });

  it('TC-184: los registros (logs) no contienen teléfono, dirección, coordenadas ni el ID del cliente', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const id = await registrado(ctx, E1, x.negocioId, domicilio(x, { telefono: TEL_C1 }));
    await hastaEnCamino(ctx, id);
    const logs = ctx.registro.lineas.join('\n');
    for (const sensible of [TEL_C1, 'Calle 1 # 2-3', String(PUNTO.lat), C1]) expect(logs).not.toContain(sensible);
    const personal = ctx.notificador.mensajes.filter((m) => [x.n1.admin, E1].includes(m.telegramId)).map((m) => JSON.stringify(m.datos)).join('\n');
    for (const sensible of [TEL_C1, 'Calle 1 # 2-3']) expect(personal).not.toContain(sensible);
  });
});

describe('pedidos del negocio — conservación de 1 año (SPEC-009 AC-007, DEC-E118)', () => {
  it('AC-007 / TC-174: el teléfono y la dirección se borran 1 año después del último pedido de ese teléfono', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const p1 = await registrado(ctx, E1, x.negocioId, domicilio(x));
    await entorno.prisma.pedido.update({ where: { id: p1 }, data: { estado: 'ENTREGADO' } });

    ctx.reloj.momento = new Date('2027-12-04T08:00:00-05:00');
    await ctx.privacidad.tareaDiaria();
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1 } })).toMatchObject({ telefonoContacto: TEL_EXTERNO, direccionEntrega: 'Calle 1 # 2-3' });

    ctx.reloj.momento = new Date('2027-12-05T08:00:00-05:00');
    await ctx.privacidad.tareaDiaria();
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p1 } })).toMatchObject({
      telefonoContacto: null, direccionEntrega: null, referencias: null, puntoEntregaLat: null, puntoEntregaLng: null, total: 21000,
    });
    expect(await entorno.prisma.detallePedido.count({ where: { pedidoId: p1 } })).toBe(2);
  });

  it('AC-007 / TC-174: si el mismo teléfono vuelve a pedir, el plazo se reinicia para todos sus pedidos', async () => {
    const x = await escenario(entorno.prisma);
    const ctx = crear(entorno.prisma);
    const p1 = await registrado(ctx, E1, x.negocioId, domicilio(x));
    await entorno.prisma.pedido.update({ where: { id: p1 }, data: { estado: 'ENTREGADO' } });
    ctx.reloj.momento = new Date('2027-06-01T10:00:00-05:00');
    const p2 = await registrado(ctx, E1, x.negocioId, domicilio(x));
    await entorno.prisma.pedido.update({ where: { id: p2 }, data: { estado: 'ENTREGADO' } });
    ctx.reloj.momento = new Date('2027-12-05T08:00:00-05:00');
    await ctx.privacidad.tareaDiaria();
    for (const id of [p1, p2]) {
      expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id } })).telefonoContacto).toBe(TEL_EXTERNO);
    }
  });
});
