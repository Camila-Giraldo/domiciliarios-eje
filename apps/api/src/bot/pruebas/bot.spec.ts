/**
 * Pruebas del canal Telegram (B2) del incremento 1 con updates simulados: los flujos completos por chat llaman a los
 * servicios reales sobre PostgreSQL (Testcontainers). Ninguna llamada sale a Telegram. Datos sintéticos.
 */
import { DUENO, Entorno, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { Simulador } from './simulador';

let entorno: Entorno;

const ADMIN = '900000002';
const EMPLEADO = '900000021';
const DOMICILIARIO = '900000011';
const CLIENTE = '900000031';
const TELEFONO_CLIENTE = '+573000000031';
const DIRECCION = 'Calle Prueba 12-34';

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

/** Negocio listo para operar: horario todo el día, un barrio, efectivo, un producto, un empleado y un domiciliario. */
async function negocioListo() {
  const p = entorno.prisma;
  const n = await negocioActivo(p);
  const negocioId = n.negocio.id;
  await p.configuracionNegocio.create({ data: { negocioId, valorMinimoCompra: 0 } });
  for (let dia = 0; dia < 7; dia++) await p.horarioAtencion.create({ data: { negocioId, diaSemana: dia, apertura: '06:00', cierre: '23:00' } });
  const zona = await p.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Barrio Prueba', nombreNormalizado: 'barrio prueba', tarifaDomicilio: 5000 } });
  const efectivo = await p.formaPagoNegocio.create({ data: { negocioId, tipo: 'EFECTIVO', nombre: 'Efectivo', cobroAlEntregar: true } });
  const categoria = await p.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
  const arepa = await p.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
  const e = await p.usuario.create({ data: { telegramId: EMPLEADO, nombreCuenta: 'Empleado Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: e.id, rol: 'EMPLEADO' } });
  const d = await p.usuario.create({ data: { telegramId: DOMICILIARIO, nombreCuenta: 'Domiciliario Prueba' } });
  await p.vinculacionPersonal.create({ data: { negocioId, usuarioId: d.id, rol: 'DOMICILIARIO', disponible: true } });
  await p.autorizacionDatos.create({ data: { usuarioId: d.id, negocioId, tipo: 'UBICACION_DOMICILIARIO', version: 'v1', mayorEdadConfirmada: true } });
  return { ...n, negocioId, zona, efectivo, arepa };
}

/** Registra al cliente por el chat con el acceso de clientes. */
async function registrarCliente(sim: Simulador, codigoClientes: string) {
  await sim.texto(CLIENTE, `/start ${codigoClientes}`, 'Cliente Prueba');
  await sim.boton(CLIENTE, 'cl:g');
  await sim.contacto(CLIENTE, TELEFONO_CLIENTE.slice(1), CLIENTE, 'Cliente Prueba');
}

/** Arma y envía un pedido por chat hasta el resumen; devuelve el último mensaje. */
async function armarPedido(sim: Simulador, ctx: Awaited<ReturnType<typeof negocioListo>>) {
  await sim.texto(CLIENTE, '/pedir');
  await sim.boton(CLIENTE, `c+:${ctx.arepa.id}`);
  await sim.boton(CLIENTE, `c+:${ctx.arepa.id}`);
  await sim.boton(CLIENTE, 'cK');
  await sim.boton(CLIENTE, `cz:${ctx.zona.id}`);
  await sim.texto(CLIENTE, DIRECCION);
  await sim.boton(CLIENTE, 'cO');
  await sim.ubicacion(CLIENTE, 5.07, -75.51);
  await sim.boton(CLIENTE, `cf:${ctx.efectivo.id}`);
  return sim.ultimo(CLIENTE);
}

describe('bot — registro y aprobación del negocio (SPEC-001 REQ-001)', () => {
  it('el solicitante lee y acepta los textos, da los datos y el contacto nativo; el dueño aprueba y llegan los accesos', async () => {
    const sim = new Simulador(entorno.prisma);
    const yo = '900000001';
    await sim.texto(yo, '/registrar_negocio', 'Solicitante Prueba');
    expect(sim.ultimo(yo).texto).toMatch(/mayor de 18 años/i);
    await sim.boton(yo, 'rg:g');
    expect(sim.ultimo(yo).texto).toMatch(/Decreto 1377/);
    await sim.boton(yo, 'rg:t');
    for (const dato of ['Arepas del Chat', 'Manizales', 'Calle Falsa 1-23', '+576000000001', 'datos@negocio.prueba']) await sim.texto(yo, dato);
    await sim.contacto(yo, '573000000001');
    expect(sim.enviados(yo).some((m) => m.texto.includes('Recibimos la solicitud de registro de Arepas del Chat'))).toBe(true);
    expect(await entorno.prisma.sesionBot.findUniqueOrThrow({ where: { telegramId: yo } })).toMatchObject({ flujo: null, datos: {} });

    await sim.texto(DUENO.telegramId, '/negocios_pendientes');
    const aprobar = sim.accion(DUENO.telegramId, 'nA:');
    await sim.botonConfirmado(DUENO.telegramId, aprobar);
    expect(await entorno.prisma.negocio.count({ where: { nombreComercial: 'Arepas del Chat' } })).toBe(1);
    const bienvenida = sim.enviados(yo).find((m) => m.texto.includes('fue aprobado'));
    expect(bienvenida?.texto).toMatch(/PER-[0-9A-F]{10}/);
    expect(bienvenida?.texto).toMatch(/CLI-[0-9A-F]{10}/);
  });

  it('un número escrito a mano en el paso del contacto no se acepta', async () => {
    const sim = new Simulador(entorno.prisma);
    const yo = '900000001';
    await sim.texto(yo, '/registrar_negocio');
    await sim.boton(yo, 'rg:g');
    await sim.boton(yo, 'rg:t');
    for (const dato of ['Arepas del Chat', 'Manizales', 'Calle Falsa 1-23', '+576000000001', 'datos@negocio.prueba']) await sim.texto(yo, dato);
    await sim.texto(yo, '+573000000001');
    expect(sim.ultimo(yo).texto).toMatch(/no se acepta escrito a mano/);
    expect(await entorno.prisma.solicitudRegistroNegocio.count()).toBe(0);
  });

  it('quien no acepta la autorización no sigue el registro', async () => {
    const sim = new Simulador(entorno.prisma);
    await sim.texto('900000001', '/registrar_negocio');
    await sim.boton('900000001', 'xa');
    expect(sim.ultimo('900000001').texto).toMatch(/Sin tu aceptación/);
    await sim.texto('900000001', 'Arepas del Chat');
    expect(sim.ultimo('900000001').texto).toMatch(/No entendí/);
  });
});

describe('bot — vinculación de personal (SPEC-001 REQ-002)', () => {
  it('un domiciliario entra con el acceso de personal, acepta textos y ubicación; el administrador aprueba por botón', async () => {
    const n = await negocioActivo(entorno.prisma);
    const sim = new Simulador(entorno.prisma);
    await sim.texto(DOMICILIARIO, `/start ${n.codigoPersonal}`, 'Domiciliario Prueba');
    await sim.boton(DOMICILIARIO, 'vi:D');
    await sim.boton(DOMICILIARIO, 'vi:g');
    expect(sim.ultimo(DOMICILIARIO).texto).toMatch(/ubicación en tiempo real/);
    await sim.boton(DOMICILIARIO, 'vi:u');
    await sim.contacto(DOMICILIARIO, '+573000000011');
    expect(await entorno.prisma.solicitudVinculacion.count({ where: { estado: 'PENDIENTE' } })).toBe(1);

    const aprobar = sim.accion(ADMIN, 'vA:');
    await sim.botonConfirmado(ADMIN, aprobar);
    expect(await entorno.prisma.vinculacionPersonal.count({ where: { rol: 'DOMICILIARIO', estado: 'ACTIVA' } })).toBe(1);
    expect(sim.enviados(DOMICILIARIO).some((m) => m.texto.includes('ya eres domiciliario'))).toBe(true);
    // El aviso al administrador no expone el teléfono de quien solicita.
    expect(JSON.stringify(sim.enviados(ADMIN))).not.toContain('+573000000011');
  });

  it('el administrador rechaza con motivo y se le avisa a la persona', async () => {
    const n = await negocioActivo(entorno.prisma);
    const sim = new Simulador(entorno.prisma);
    await sim.texto(EMPLEADO, `/start ${n.codigoPersonal}`);
    await sim.boton(EMPLEADO, 'vi:E');
    await sim.boton(EMPLEADO, 'vi:g');
    await sim.contacto(EMPLEADO, '+573000000021');
    await sim.boton(ADMIN, sim.accion(ADMIN, 'vR:'));
    await sim.texto(ADMIN, 'No trabaja aquí');
    await sim.boton(ADMIN, '!rZ');
    expect(sim.ultimo(EMPLEADO).texto).toContain('No trabaja aquí');
  });
});

describe('bot — configuración por chat (SPEC-002 REQ-003)', () => {
  it('el administrador configura tope, barrio, forma de pago, mínimo y horario; los errores muestran el mensaje del servicio', async () => {
    const n = await negocioActivo(entorno.prisma);
    const sim = new Simulador(entorno.prisma);
    await sim.texto(ADMIN, '/tope 9');
    expect(sim.ultimo(ADMIN).texto).toMatch(/entre 1 y 7/);
    await sim.texto(ADMIN, '/tope 4');
    await sim.texto(ADMIN, '/zona_nueva Centro, 4.000');
    await sim.texto(ADMIN, '/pago transferencia Nequi');
    await sim.texto(ADMIN, '/minimo 12000');
    await sim.texto(ADMIN, '/horario lun 08:00-20:00');
    await sim.texto(ADMIN, '/horario dom cerrado');
    const c = await entorno.prisma.configuracionNegocio.findUniqueOrThrow({ where: { negocioId: n.negocio.id } });
    expect(c).toMatchObject({ topePedidosDomiciliario: 4, valorMinimoCompra: 12000 });
    expect(await entorno.prisma.zonaCobertura.findFirstOrThrow({ where: { negocioId: n.negocio.id } })).toMatchObject({ nombreBarrio: 'Centro', tarifaDomicilio: 4000 });
    expect(await entorno.prisma.formaPagoNegocio.findFirstOrThrow()).toMatchObject({ tipo: 'TRANSFERENCIA', cobroAlEntregar: false });
    expect(await entorno.prisma.horarioAtencion.count({ where: { negocioId: n.negocio.id } })).toBe(2);
  });

  it('el horario acepta rangos de días, listas, «todos» y «cerrado»', async () => {
    const n = await negocioActivo(entorno.prisma);
    const sim = new Simulador(entorno.prisma);
    const horarios = async () =>
      (await entorno.prisma.horarioAtencion.findMany({ where: { negocioId: n.negocio.id }, orderBy: { diaSemana: 'asc' } }))
        .map((h) => [h.diaSemana, h.cerrado ? 'cerrado' : `${h.apertura}-${h.cierre}`]);
    await sim.texto(ADMIN, '/horario lun a vie 08:00 - 20:00');
    expect(sim.ultimo(ADMIN).texto).toBe('Horario guardado para lunes, martes, miércoles, jueves, viernes: de 08:00 a 20:00.');
    await sim.texto(ADMIN, '/horario sáb y dom 9:00-13:00');
    expect(await horarios()).toEqual([[0, '09:00-13:00'], [1, '08:00-20:00'], [2, '08:00-20:00'], [3, '08:00-20:00'], [4, '08:00-20:00'], [5, '08:00-20:00'], [6, '09:00-13:00']]);
    await sim.texto(ADMIN, '/horario dom cerrado');
    expect(sim.ultimo(ADMIN).texto).toBe('Quedó cerrado: domingo.');
    await sim.texto(ADMIN, '/horario vie a lun 10:00-22:00');
    expect((await horarios()).filter(([, h]) => h === '10:00-22:00').map(([d]) => d)).toEqual([0, 1, 5, 6]);
    await sim.texto(ADMIN, '/horario todos 07:00-21:00');
    expect((await horarios()).every(([, h]) => h === '07:00-21:00')).toBe(true);
    await sim.texto(ADMIN, '/horario lunes a feriado 08:00-20:00');
    expect(sim.ultimo(ADMIN).texto).toMatch(/Escribe, por ejemplo/);
    await sim.texto(ADMIN, '/horario lun 20:00-08:00');
    expect(sim.ultimo(ADMIN).texto).toMatch(/único rango/);
  });

  it('un empleado no puede cambiar la configuración', async () => {
    const ctx = await negocioListo();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(EMPLEADO, '/tope 5');
    expect(sim.ultimo(EMPLEADO).texto).toMatch(/No tienes un negocio a cargo/);
    expect((await entorno.prisma.configuracionNegocio.findUniqueOrThrow({ where: { negocioId: ctx.negocioId } })).topePedidosDomiciliario).toBe(3);
  });
});

describe('bot — catálogo por chat (SPEC-003 REQ-005)', () => {
  it('el empleado crea categoría y producto, cambia el precio con confirmación y lo marca agotado', async () => {
    await negocioListo();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(EMPLEADO, '/categoria_nueva Bebidas');
    await sim.texto(EMPLEADO, '/producto_nuevo');
    const categoria = await entorno.prisma.categoriaProducto.findFirstOrThrow({ where: { nombre: 'Bebidas' } });
    await sim.boton(EMPLEADO, `kN:${categoria.id}`);
    await sim.texto(EMPLEADO, 'Jugo de mora');
    await sim.texto(EMPLEADO, '$3.500');
    // SPEC-003 v1.3 RF-013 (incremento 6): después del precio se pide la cantidad disponible.
    await sim.texto(EMPLEADO, '12');
    await sim.boton(EMPLEADO, 'kO');
    await sim.boton(EMPLEADO, 'kO');
    const jugo = await entorno.prisma.producto.findFirstOrThrow({ where: { nombre: 'Jugo de mora' } });
    expect(jugo).toMatchObject({ precio: 3500, estado: 'ACTIVO', categoriaId: categoria.id, cantidadDisponible: 12, cantidadRegistrada: true });

    await sim.boton(EMPLEADO, `kP:${jugo.id}`);
    await sim.texto(EMPLEADO, '4000');
    expect(sim.ultimo(EMPLEADO).texto).toMatch(/\$3\.500 a \$4\.000/);
    await sim.boton(EMPLEADO, '!kQ');
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: jugo.id } })).precio).toBe(4000);

    await sim.botonConfirmado(EMPLEADO, `kG:${jugo.id}`);
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: jugo.id } })).estado).toBe('AGOTADO');

    // Foto de un producto existente: se guarda la de mayor tamaño, después de confirmar.
    await sim.boton(EMPLEADO, `kI:${jugo.id}`);
    await sim.texto(EMPLEADO, 'no es una foto');
    expect(sim.ultimo(EMPLEADO).texto).toMatch(/Envía una foto/);
    await sim.foto(EMPLEADO, 'foto-jugo');
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: jugo.id } })).imagenFileId).toBeNull();
    await sim.boton(EMPLEADO, '!kJ');
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: jugo.id } })).imagenFileId).toBe('foto-jugo');
    await sim.texto(EMPLEADO, '/catalogo');
    expect(sim.enviados(EMPLEADO).flatMap((m) => m.acciones)).toContain(`kI:${jugo.id}`);
  });

  it('el domiciliario no gestiona el catálogo', async () => {
    await negocioListo();
    const sim = new Simulador(entorno.prisma);
    await sim.texto(DOMICILIARIO, '/categoria_nueva Bebidas');
    expect(await entorno.prisma.categoriaProducto.count({ where: { nombre: 'Bebidas' } })).toBe(0);
  });
});

describe('bot — pedido de punta a punta (SPEC-004, SPEC-005, SPEC-006)', () => {
  it('cliente se registra y pide; el personal confirma, alista y asigna; el domiciliario acepta, recoge, sale y entrega cobrando', async () => {
    const ctx = await negocioListo();
    const sim = new Simulador(entorno.prisma);
    await registrarCliente(sim, ctx.codigoClientes);
    expect(await entorno.prisma.clienteNegocio.count({ where: { negocioId: ctx.negocioId } })).toBe(1);

    const resumen = await armarPedido(sim, ctx);
    expect(resumen.texto).toMatch(/Total: \$17\.000/);
    await sim.boton(CLIENTE, 'cE');
    const pedido = await entorno.prisma.pedido.findFirstOrThrow();
    expect(pedido).toMatchObject({ estado: 'RECIBIDO', total: 17000, direccionEntrega: DIRECCION, puntoEntregaLat: 5.07 });
    expect(sim.ultimo(CLIENTE).texto).toMatch(/Recibimos tu pedido/);
    // El borrador del pedido (con la dirección) se borra de la sesión al enviarlo.
    expect((await entorno.prisma.sesionBot.findUniqueOrThrow({ where: { telegramId: CLIENTE } })).datos).toEqual({});

    // El aviso al personal trae botones y ningún dato del cliente.
    expect(JSON.stringify(sim.enviados(EMPLEADO))).not.toMatch(new RegExp(`${DIRECCION}|${TELEFONO_CLIENTE.replace('+', '\\+')}|Cliente Prueba`));
    await sim.botonConfirmado(EMPLEADO, sim.accion(EMPLEADO, 'pC:'));
    expect(sim.ultimo(CLIENTE).texto).toMatch(/\$17\.000/);
    await sim.boton(EMPLEADO, `pL:${pedido.id}`);
    await sim.boton(EMPLEADO, `pA:${pedido.id}`);
    await sim.botonConfirmado(EMPLEADO, sim.accion(EMPLEADO, 'pS:'));
    expect(sim.ultimo(DOMICILIARIO).texto).toMatch(/3 minutos para aceptar o rechazar/);

    await sim.boton(DOMICILIARIO, sim.accion(DOMICILIARIO, 'aA:'));
    await sim.boton(DOMICILIARIO, `dV:${pedido.id}`);
    expect(sim.ultimo(DOMICILIARIO).texto).toContain(DIRECCION);
    expect(sim.ultimo(DOMICILIARIO).texto).toContain(TELEFONO_CLIENTE);
    await sim.botonConfirmado(DOMICILIARIO, `dG:${pedido.id}`);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('RECOGIDO');

    await sim.boton(DOMICILIARIO, `dC:${pedido.id}`);
    expect(sim.ultimo(DOMICILIARIO).texto).toMatch(/ubicación en tiempo real/);
    await sim.ubicacion(DOMICILIARIO, 5.068, -75.517, true);
    await sim.botonConfirmado(DOMICILIARIO, `dC:${pedido.id}`);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('EN_CAMINO');

    await sim.boton(DOMICILIARIO, `dE:${pedido.id}`);
    expect(sim.ultimo(DOMICILIARIO).acciones).toContain(`dQ:${pedido.id}`);
    await sim.botonConfirmado(DOMICILIARIO, `dQ:${pedido.id}`);
    expect(await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).toMatchObject({ estado: 'ENTREGADO', cobradoConfirmado: true });
    // SPEC-006 v1.6 (incremento 7, TC-237): el aviso de entregado se reemplaza por la confirmación de recibido.
    expect(sim.ultimo(CLIENTE).texto).toMatch(/entregó tu pedido .* ¿Lo recibiste\?/);

    // Terminado el pedido, el domiciliario ya no ve los datos del cliente.
    await sim.boton(DOMICILIARIO, `dV:${pedido.id}`);
    expect(sim.ultimo(DOMICILIARIO).texto).not.toContain(DIRECCION);
  });

  it('un pedido igual dentro de 5 minutos pide confirmación y se puede descartar', async () => {
    const ctx = await negocioListo();
    const sim = new Simulador(entorno.prisma);
    await registrarCliente(sim, ctx.codigoClientes);
    await armarPedido(sim, ctx);
    await sim.boton(CLIENTE, 'cE');
    sim.reloj.avanzarMinutos(2);
    await armarPedido(sim, ctx);
    await sim.boton(CLIENTE, 'cE');
    expect(sim.ultimo(CLIENTE).acciones).toEqual(['cD1', 'cD0']);
    await sim.boton(CLIENTE, 'cD0');
    expect(sim.ultimo(CLIENTE).texto).toMatch(/Descartamos/);
    expect(await entorno.prisma.pedido.count()).toBe(1);
  });

  it('el cliente cancela su pedido desde /mis_pedidos y se avisa al personal', async () => {
    const ctx = await negocioListo();
    const sim = new Simulador(entorno.prisma);
    await registrarCliente(sim, ctx.codigoClientes);
    await armarPedido(sim, ctx);
    await sim.boton(CLIENTE, 'cE');
    await sim.texto(CLIENTE, '/mis_pedidos');
    await sim.botonConfirmado(CLIENTE, sim.accion(CLIENTE, 'pX:'));
    expect((await entorno.prisma.pedido.findFirstOrThrow()).estado).toBe('CANCELADO');
    expect(sim.ultimo(ADMIN).texto).toMatch(/fue cancelado/);
  });

  it('fuera de horario el bot muestra el mensaje del negocio cerrado', async () => {
    const ctx = await negocioListo();
    const sim = new Simulador(entorno.prisma, '2026-12-01T23:30:00-05:00');
    await registrarCliente(sim, ctx.codigoClientes);
    await sim.texto(CLIENTE, '/pedir');
    expect(sim.ultimo(CLIENTE).texto).toMatch(/cerrado.*06:00/);
  });

  it('el domiciliario registra una novedad de «otro motivo» con texto', async () => {
    const ctx = await negocioListo();
    const p = await entorno.prisma.pedido.create({ data: { negocioId: ctx.negocioId, estado: 'EN_CAMINO', clienteTelegramId: CLIENTE, domiciliarioTelegramId: DOMICILIARIO } });
    await entorno.prisma.asignacion.create({ data: { negocioId: ctx.negocioId, pedidoId: p.id, domiciliarioTelegramId: DOMICILIARIO, asignadoPorTelegramId: EMPLEADO, estado: 'ACEPTADA', expiraEn: new Date() } });
    const sim = new Simulador(entorno.prisma);
    await sim.boton(DOMICILIARIO, `dN:${p.id}`);
    await sim.boton(DOMICILIARIO, `dk3:${p.id}`);
    await sim.texto(DOMICILIARIO, 'Portería cerrada');
    await sim.boton(DOMICILIARIO, `!dk3:${p.id}`);
    expect((await entorno.prisma.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('CON_NOVEDAD');
    expect(sim.ultimo(ADMIN).texto).toContain('Portería cerrada');
  });
});

describe('bot — reglas del canal', () => {
  it('texto o comando desconocido recibe un mensaje genérico; los grupos se ignoran', async () => {
    const sim = new Simulador(entorno.prisma);
    await sim.texto('900000050', 'hola');
    expect(sim.ultimo('900000050').texto).toMatch(/No entendí/);
    await sim.texto('900000050', '/inventado');
    expect(sim.ultimo('900000050').texto).toMatch(/No entendí/);
    sim.limpiar();
    await sim.update({ message: { message_id: 1, date: 0, chat: { id: -100, type: 'group', title: 'Grupo' }, from: { id: 900000050, is_bot: false, first_name: 'X' }, text: 'hola' } });
    expect(sim.llamadas).toHaveLength(0);
  });

  it('los logs del bot no contienen teléfonos, direcciones ni el Telegram ID del cliente', async () => {
    const ctx = await negocioListo();
    const sim = new Simulador(entorno.prisma);
    await registrarCliente(sim, ctx.codigoClientes);
    await armarPedido(sim, ctx);
    await sim.boton(CLIENTE, 'cE');
    const logs = sim.registro.lineas.join('\n');
    for (const valor of [TELEFONO_CLIENTE, DIRECCION, CLIENTE]) expect(logs).not.toContain(valor);
  });

  it('cada aviso de los servicios tiene su plantilla fija', async () => {
    const { plantillasDeAviso } = await import('../plantillas');
    const fs = await import('fs');
    const path = await import('path');
    const raiz = path.resolve(__dirname, '../../modulos');
    const usadas = new Set<string>();
    for (const modulo of fs.readdirSync(raiz)) {
      for (const archivo of fs.readdirSync(path.join(raiz, modulo)).filter((a: string) => a.endsWith('.contrato.ts'))) {
        const codigo = fs.readFileSync(path.join(raiz, modulo, archivo), 'utf8');
        for (const m of codigo.matchAll(/'([a-z_]+)'(?=,\s*(?:\{|datos))/g)) usadas.add(m[1]);
      }
    }
    const definidas = new Set(plantillasDeAviso());
    const faltan = [...usadas].filter((u) => !definidas.has(u) && /^(pedido|servicio|asignacion|solicitud|bienvenida|nueva|vinculacion|precio|suscripcion|domiciliario)/.test(u));
    expect(faltan).toEqual([]);
  });
});

describe('bot — dueño de la plataforma', () => {
  it('la cuenta de DUENO_TELEGRAM_ID ve las opciones de dueño con /menu aunque no haya usado /start', async () => {
    const anterior = process.env.DUENO_TELEGRAM_ID;
    process.env.DUENO_TELEGRAM_ID = '900000088';
    try {
      const sim = new Simulador(entorno.prisma);
      await sim.texto('900000088', '/menu');
      expect(sim.ultimo('900000088').texto).toMatch(/Opciones del dueño de la plataforma/);
      await sim.texto('900000089', '/menu');
      expect(sim.ultimo('900000089').texto).not.toMatch(/dueño/);
    } finally {
      if (anterior === undefined) delete process.env.DUENO_TELEGRAM_ID;
      else process.env.DUENO_TELEGRAM_ID = anterior;
    }
  });
});
