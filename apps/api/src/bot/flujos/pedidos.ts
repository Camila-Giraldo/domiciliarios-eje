/**
 * Pedido del cliente por chat (SPEC-004 REQ-006), sus pedidos en curso, y la gestión del personal:
 * confirmar, rechazar, cancelar (REQ-007), marcar listo, consola de despacho y asignación (SPEC-005 REQ-008).
 * El carrito vive en la sesión solo mientras se arma; totales, mínimos, cobertura y duplicados los decide el servicio.
 */
import { Api, Bot } from 'grammy';
import { Resultado } from '../../comunes/contrato';
import { formatoPesos } from '../../comunes/util';
import {
  Ctx, ESTADOS, SIN_TECLADO, botonMiniApp, idDe, informar, negocioDelPersonal, pedirConfirmacion, responder, tecladoUbicacion,
} from '../ayudantes';
import { Boton, T } from '../plantillas';
import { Pasos } from '../pasos';
import { Servicios } from '../servicios';

const SIN_NEGOCIO = 'No tienes un negocio a cargo. Usa /menu para ver tus opciones.';

const items = (carrito: Record<string, number>) => Object.entries(carrito).map(([productoId, cantidad]) => ({ productoId, cantidad }));

const borradorDe = (datos: Record<string, any>) => ({
  items: items(datos.carrito ?? {}), zonaId: datos.zonaId, direccion: datos.direccion ?? '', referencias: datos.referencias,
  pin: datos.pin, formaPagoId: datos.formaPagoId,
});

export interface PedidoDesdeMiniApp {
  items: { productoId: string; cantidad: number }[];
  zonaId: string;
  direccion: string;
  referencias?: string;
  formaPagoId: string;
}

/**
 * DEC-E110: el cliente armó el pedido en la Mini App; se valida con los servicios, se deja el borrador en su sesión del bot
 * y el bot le pide en el chat el pin de ubicación nativo. Al recibirlo, el chat muestra el resumen y la confirmación.
 */
export async function continuarPedidoEnChat(
  s: Servicios,
  api: Api,
  clienteTelegramId: string,
  negocioId: string,
  pedido: PedidoDesdeMiniApp,
): Promise<Resultado<{ subtotal: number; tarifa: number; total: number }>> {
  const inicio = await s.pedidos.iniciarPedido(clienteTelegramId, negocioId);
  if (!inicio.ok) return inicio;
  const lista = (pedido?.items ?? []).filter((i) => i && Number.isInteger(i.cantidad) && i.cantidad > 0);
  const cotizacion = await s.pedidos.cotizar(clienteTelegramId, negocioId, lista, pedido?.zonaId ?? '');
  if (!cotizacion.ok) return cotizacion;
  if (!pedido.direccion?.trim()) return { ok: false, error: 'DATO_OBLIGATORIO', mensaje: 'Escribe la dirección de entrega.' };
  const formas = await s.configuracion.formasPagoParaCliente(negocioId);
  if (!formas.some((f) => f.formaPagoId === pedido.formaPagoId)) {
    return { ok: false, error: 'FORMA_PAGO_INVALIDA', mensaje: 'Elige una de las formas de pago del negocio.' };
  }
  const carrito: Record<string, number> = {};
  for (const i of lista) carrito[i.productoId] = (carrito[i.productoId] ?? 0) + i.cantidad;
  await s.sesiones.guardar(clienteTelegramId, {
    negocioId, flujo: 'pedido', paso: 'pin',
    datos: { carrito, zonaId: pedido.zonaId, direccion: pedido.direccion.trim(), referencias: pedido.referencias?.trim() || undefined, formaPagoId: pedido.formaPagoId },
  });
  await api.sendMessage(clienteTelegramId, T.pedirPinMiniApp, { reply_markup: tecladoUbicacion() });
  return cotizacion;
}

export function registrarPedidos(bot: Bot, s: Servicios, pasos: Pasos): void {
  const negocioPersonal = (id: string) => negocioDelPersonal(s, id, ['ADMIN', 'EMPLEADO']);

  // ---------- Cliente: armar el pedido ----------
  /** Negocio del cliente: el de la sesión si es cliente de él; si es cliente de varios, se le pregunta. */
  async function negocioDelCliente(ctx: Ctx): Promise<string | null> {
    const id = idDe(ctx);
    const perfil = await s.perfil(id);
    const sesion = await s.sesiones.leer(id);
    const propio = perfil.clienteDe.find((c) => c.negocioId === sesion.negocioId);
    if (propio) return propio.negocioId;
    if (perfil.clienteDe.length === 1) return perfil.clienteDe[0].negocioId;
    if (!perfil.clienteDe.length) {
      await responder(ctx, 'Para pedir entra con el enlace o el código que te dio el negocio.');
      return null;
    }
    await responder(ctx, {
      texto: '¿A qué negocio quieres pedir?',
      botones: perfil.clienteDe.map((c) => [{ texto: c.nombreComercial, accion: `nE:${c.negocioId}` }]),
    });
    return null;
  }

  async function iniciar(ctx: Ctx, negocioId: string) {
    const id = idDe(ctx);
    const r = await s.pedidos.iniciarPedido(id, negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    await s.sesiones.guardar(id, { negocioId, flujo: 'pedido', paso: 'carrito', datos: { carrito: {} } });
    await mostrarCatalogo(ctx, negocioId);
  }

  async function mostrarCatalogo(ctx: Ctx, negocioId: string) {
    const r = await s.catalogo.catalogoParaCliente(idDe(ctx), negocioId, 'CHAT');
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, T.catalogoVacio);
    const filas: Boton[][] = r.valor.map((p) => [
      p.disponible
        ? { texto: `${p.nombre} · ${formatoPesos(p.precio)}`, accion: `c+:${p.productoId}` }
        : { texto: `${p.nombre} (agotado)`, accion: 'c~' },
    ]);
    filas.push([{ texto: 'Ver carrito', accion: 'cV' }]);
    // Siempre como cliente: quien también es personal del negocio no cae en la gestión del catálogo.
    const miniApp = botonMiniApp(negocioId, 'cliente', {}, 'Ver catálogo con fotos');
    if (miniApp.length) filas.push(miniApp);
    await responder(ctx, { texto: 'Toca un producto para agregarlo al carrito.', botones: filas });
  }

  async function mostrarCarrito(ctx: Ctx) {
    const id = idDe(ctx);
    const sesion = await s.sesiones.leer(id);
    const carrito: Record<string, number> = sesion.datos.carrito ?? {};
    if (sesion.flujo !== 'pedido' || !sesion.negocioId) return responder(ctx, T.generico);
    if (!Object.keys(carrito).length) return responder(ctx, T.carritoVacio);
    const catalogo = await s.catalogo.catalogoParaCliente(id, sesion.negocioId, 'CHAT');
    const nombres = new Map(catalogo.ok ? catalogo.valor.map((p) => [p.productoId, p.nombre]) : []);
    const lineas = Object.entries(carrito).map(([pid, c]) => `${c} × ${nombres.get(pid) ?? 'Producto no disponible'}`);
    await responder(ctx, {
      texto: `Tu carrito:\n${lineas.join('\n')}`,
      botones: [
        ...Object.keys(carrito).map((pid) => [{ texto: `Quitar uno: ${nombres.get(pid) ?? 'producto'}`, accion: `c-:${pid}` }]),
        [{ texto: 'Seguir agregando', accion: 'cM' }, { texto: 'Continuar', accion: 'cK' }],
        [{ texto: 'Vaciar', accion: 'cX' }],
      ],
    });
  }

  bot.command('pedir', async (ctx) => {
    const negocioId = await negocioDelCliente(ctx);
    if (negocioId) await iniciar(ctx, negocioId);
  });
  bot.callbackQuery('cP', async (ctx) => {
    const negocioId = await negocioDelCliente(ctx);
    if (negocioId) await iniciar(ctx, negocioId);
  });
  bot.callbackQuery(/^nE:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { negocioId: ctx.match[1] });
    const negocioId = await negocioDelCliente(ctx);
    if (negocioId) await iniciar(ctx, negocioId);
  });

  bot.callbackQuery('c~', (ctx) => responder(ctx, 'Ese producto está agotado por ahora.'));

  bot.callbackQuery(/^c([+-]):(.+)$/, async (ctx) => {
    const id = idDe(ctx);
    const sesion = await s.sesiones.leer(id);
    if (sesion.flujo !== 'pedido') return responder(ctx, 'Empieza un pedido con /pedir.');
    const carrito: Record<string, number> = { ...(sesion.datos.carrito ?? {}) };
    const pid = ctx.match[2];
    if (ctx.match[1] === '+' && sesion.negocioId) {
      const catalogo = await s.catalogo.catalogoParaCliente(id, sesion.negocioId, 'CHAT');
      const producto = catalogo.ok ? catalogo.valor.find((x) => x.productoId === pid) : undefined;
      if (!producto?.disponible) return responder(ctx, 'Ese producto está agotado por ahora.');
      if ((carrito[pid] ?? 0) + 1 > (producto.maximo ?? 0)) {
        return responder(ctx, { texto: `Solo quedan ${producto.maximo} de ${producto.nombre}.`, botones: [[{ texto: 'Ver carrito', accion: 'cV' }, { texto: 'Continuar', accion: 'cK' }]] });
      }
    }
    carrito[pid] = (carrito[pid] ?? 0) + (ctx.match[1] === '+' ? 1 : -1);
    if (carrito[pid] <= 0) delete carrito[pid];
    await s.sesiones.guardar(id, { paso: 'carrito', datos: { ...sesion.datos, carrito } });
    if (ctx.match[1] === '+') {
      await responder(ctx, { texto: `Agregado. Llevas ${Object.values(carrito).reduce((a, b) => a + b, 0)} productos.`, botones: [[{ texto: 'Ver carrito', accion: 'cV' }, { texto: 'Continuar', accion: 'cK' }]] });
    } else await mostrarCarrito(ctx);
  });

  bot.callbackQuery('cV', mostrarCarrito);
  bot.callbackQuery('cM', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'pedido' || !sesion.negocioId) return responder(ctx, 'Empieza un pedido con /pedir.');
    await mostrarCatalogo(ctx, sesion.negocioId);
  });
  bot.callbackQuery('cX', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    await s.sesiones.guardar(idDe(ctx), { paso: 'carrito', datos: { ...sesion.datos, carrito: {} } });
    await responder(ctx, T.carritoVacio);
  });

  bot.callbackQuery('cK', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'pedido' || !sesion.negocioId) return responder(ctx, 'Empieza un pedido con /pedir.');
    if (!Object.keys(sesion.datos.carrito ?? {}).length) return responder(ctx, T.carritoVacio);
    const zonas = await s.configuracion.zonasParaCotizar(sesion.negocioId);
    if (!zonas.length) return responder(ctx, 'El negocio aún no tiene barrios con cobertura.');
    await s.sesiones.guardar(idDe(ctx), { paso: 'zona' });
    await responder(ctx, { texto: T.elegirZona, botones: zonas.map((z) => [{ texto: `${z.nombreBarrio} (domicilio ${formatoPesos(z.tarifa)})`, accion: `cz:${z.zonaId}` }]) });
  });


  bot.callbackQuery(/^cz:(.+)$/, async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'pedido' || !sesion.negocioId) return responder(ctx, 'Empieza un pedido con /pedir.');
    const r = await s.pedidos.cotizar(idDe(ctx), sesion.negocioId, items(sesion.datos.carrito ?? {}), ctx.match[1]);
    if (!r.ok) return responder(ctx, r.mensaje);
    await s.sesiones.guardar(idDe(ctx), { paso: 'direccion', datos: { ...sesion.datos, zonaId: ctx.match[1] } });
    await responder(ctx, `Productos ${formatoPesos(r.valor.subtotal)} + domicilio ${formatoPesos(r.valor.tarifa)} = ${formatoPesos(r.valor.total)}.\n\n${T.pedirDireccion}`);
  });

  pasos.texto.set('pedido', async (ctx, s2, sesion, texto) => {
    if (sesion.paso === 'direccion') {
      await s2.sesiones.guardar(idDe(ctx), { paso: 'referencias', datos: { ...sesion.datos, direccion: texto.trim() } });
      return responder(ctx, { texto: T.pedirReferencias, botones: [[{ texto: T.omitir, accion: 'cO' }]] });
    }
    if (sesion.paso === 'referencias') {
      await s2.sesiones.guardar(idDe(ctx), { paso: 'pin', datos: { ...sesion.datos, referencias: texto.trim() } });
      return void (await ctx.reply(T.pedirPin, { reply_markup: tecladoUbicacion() }));
    }
    if (sesion.paso === 'pin') return void (await ctx.reply(T.pedirPin, { reply_markup: tecladoUbicacion() }));
    await responder(ctx, 'Usa los botones del pedido, o /cancelar para empezar de nuevo.');
  });

  bot.callbackQuery('cO', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'pedido' || sesion.paso !== 'referencias') return responder(ctx, T.generico);
    await s.sesiones.guardar(idDe(ctx), { paso: 'pin' });
    await ctx.reply(T.pedirPin, { reply_markup: tecladoUbicacion() });
  });

  pasos.ubicacion.set('pedido', async (ctx, s2, sesion, u) => {
    if (sesion.paso !== 'pin' || !sesion.negocioId) return responder(ctx, T.generico);
    const datos: Record<string, any> = { ...sesion.datos, pin: { lat: u.lat, lng: u.lng } };
    await s2.sesiones.guardar(idDe(ctx), { paso: 'pago', datos });
    await ctx.reply('Recibí el punto de entrega.', SIN_TECLADO);
    // Si el pedido viene de la Mini App ya trae la forma de pago (DEC-E110): se pasa directo al resumen.
    if (datos.formaPagoId) return mostrarResumen(ctx, sesion.negocioId, datos);
    const formas = await s2.configuracion.formasPagoParaCliente(sesion.negocioId);
    if (!formas.length) return responder(ctx, 'El negocio aún no tiene formas de pago configuradas.');
    await responder(ctx, { texto: T.elegirPago, botones: formas.map((f) => [{ texto: f.nombre, accion: `cf:${f.formaPagoId}` }]) });
  });

  /** Resumen con total y confirmación (AC-010); el servicio valida todo de nuevo antes de mostrarlo. */
  async function mostrarResumen(ctx: Ctx, negocioId: string, datos: Record<string, any>) {
    const r = await s.pedidos.enviarPedido(idDe(ctx), negocioId, borradorDe(datos), { confirmado: false });
    if (!r.ok) return responder(ctx, r.mensaje);
    await s.sesiones.guardar(idDe(ctx), { paso: 'confirmar', datos });
    if (r.valor.tipo !== 'REQUIERE_CONFIRMACION') return responder(ctx, T.error);
    const { subtotal, tarifa, total } = r.valor.resumen;
    await responder(ctx, {
      texto: `Resumen del pedido:\nProductos: ${formatoPesos(subtotal)}\nDomicilio: ${formatoPesos(tarifa)}\nTotal: ${formatoPesos(total)}\nEntrega: ${datos.direccion}${datos.referencias ? ` (${datos.referencias})` : ''}`,
      botones: [[{ texto: T.enviarPedido, accion: 'cE' }, { texto: 'Cancelar', accion: 'x' }]],
    });
  }

  bot.callbackQuery(/^cf:(.+)$/, async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'pedido' || !sesion.negocioId) return responder(ctx, 'Empieza un pedido con /pedir.');
    await mostrarResumen(ctx, sesion.negocioId, { ...sesion.datos, formaPagoId: ctx.match[1] });
  });

  async function enviar(ctx: Ctx, confirmaDuplicado?: boolean) {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'pedido' || !sesion.negocioId) return responder(ctx, 'Empieza un pedido con /pedir.');
    const r = await s.pedidos.enviarPedido(idDe(ctx), sesion.negocioId, borradorDe(sesion.datos), { confirmado: true, confirmaDuplicado });
    if (!r.ok) return responder(ctx, r.mensaje);
    if (r.valor.tipo === 'POSIBLE_DUPLICADO') {
      return responder(ctx, { texto: T.posibleDuplicado, botones: [[{ texto: T.siEnviarOtro, accion: 'cD1' }, { texto: T.noDescartar, accion: 'cD0' }]] });
    }
    await s.sesiones.terminar(idDe(ctx));
    // CREADO: el servicio ya avisó al cliente con «pedido_recibido».
    if (r.valor.tipo === 'DESCARTADO') await responder(ctx, T.descartado);
  }

  bot.callbackQuery('cE', (ctx) => enviar(ctx));
  bot.callbackQuery('cD1', (ctx) => enviar(ctx, true));
  bot.callbackQuery('cD0', (ctx) => enviar(ctx, false));

  // SPEC-004 RF-019 (incremento 3): «ver estado», según la opción de cada negocio (DEC-E68, DEC-E100).
  const verEstado = async (ctx: Ctx) => {
    const r = await s.pedidos.verEstado(idDe(ctx));
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, T.sinPedidos);
    const partes = r.valor.map((n) => {
      if (!n.consultaActiva) return `${n.nombreComercial}: la consulta manual de pedidos no está activa en este negocio. Te seguiremos avisando cada cambio.`;
      const lineas = n.pedidos.map((p) => {
        const productos = p.productos.map((x) => `${x.cantidad} × ${x.nombre}`).join(', ');
        return `Pedido ${p.numero}: ${ESTADOS[p.estado] ?? p.estado} · ${formatoPesos(p.total)}${productos ? `\n  ${productos}` : ''}`;
      });
      return `${n.nombreComercial}:\n${lineas.join('\n')}`;
    });
    await responder(ctx, partes.join('\n\n'));
  };
  bot.command('ver_estado', verEstado);
  pasos.verEstado = verEstado;

  bot.command('mis_pedidos', async (ctx) => {
    const pedidos = await s.pedidos.misPedidos(idDe(ctx));
    if (!pedidos.length) return responder(ctx, T.sinPedidos);
    for (const p of pedidos) {
      const cancelable = ['RECIBIDO', 'EN_PREPARACION', 'LISTO_PARA_RECOGER'].includes(p.estado);
      await responder(ctx, {
        texto: `Pedido ${p.numero} en ${p.negocio}: ${ESTADOS[p.estado]} · ${formatoPesos(p.total)}`,
        botones: cancelable ? [[{ texto: 'Cancelar pedido', accion: `pX:${p.pedidoId}` }]] : [],
      });
    }
  });

  // ---------- Personal: pedidos y despacho ----------
  /** Llama a una acción con confirmación previa: sin «!» pregunta (con el mensaje del servicio); con «!» confirma. */
  const conConfirmacion = (prefijo: string, accion: (id: string, pedidoId: string, confirmado: boolean) => Promise<{ ok: boolean; error?: string; mensaje?: string }>, exito: string) =>
    bot.callbackQuery(new RegExp(`^(!?)${prefijo}:(.+)$`), async (ctx) => {
      const confirmado = ctx.match![1] === '!';
      const r = await accion(idDe(ctx), ctx.match![2], confirmado);
      if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje!, `${prefijo}:${ctx.match![2]}`);
      await responder(ctx, r.ok ? exito : r.mensaje!);
    });

  conConfirmacion('pC', (id, p, c) => s.pedidos.confirmarPedido(id, p, c), 'Pedido confirmado: pasó a «en preparación» y se avisó al cliente.');
  conConfirmacion('pR', (id, p, c) => s.pedidos.rechazarPedido(id, p, c), 'Pedido rechazado; se avisó al cliente.');
  conConfirmacion('pX', (id, p, c) => s.pedidos.cancelarPedido(id, p, c), 'Pedido cancelado; se avisó a los demás.');
  conConfirmacion('lE', (id, p, c) => s.pedidosNegocio.entregarEnLocal(id, p, c), 'Pedido entregado en el local.');

  // SPEC-007: historial, trazabilidad y reportes se ven en la Mini App (filtros y tablas).
  bot.command('historial', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const boton = botonMiniApp(negocioId, 'personal', { vista: 'historial' }, 'Ver historial');
    if (!boton.length) return responder(ctx, 'El historial se consulta en la Mini App, que aún no está configurada.');
    await responder(ctx, { texto: 'Historial y trazabilidad de los pedidos del negocio:', botones: [boton] });
  });

  bot.command('reportes', async (ctx) => {
    const negocioId = await negocioDelPersonal(s, idDe(ctx), ['ADMIN']);
    if (!negocioId) return responder(ctx, 'Los reportes son solo para el administrador del negocio.');
    const boton = botonMiniApp(negocioId, 'personal', { vista: 'reportes' }, 'Ver reportes');
    if (!boton.length) return responder(ctx, 'Los reportes se consultan en la Mini App, que aún no está configurada.');
    await responder(ctx, { texto: 'Reportes del negocio (por estado, por zona y ventas del catálogo):', botones: [boton] });
  });

  // SPEC-009: el registro del pedido (consumo, zona, punto en el mapa y autorización) se hace en la Mini App.
  bot.command('registrar_pedido', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const boton = botonMiniApp(negocioId, 'personal', { vista: 'registrar' }, 'Registrar pedido');
    if (!boton.length) return responder(ctx, 'El registro de pedidos del negocio se hace en la Mini App, que aún no está configurada.');
    await responder(ctx, { texto: 'Registra el pedido que llegó por otro canal (en el local o a domicilio):', botones: [boton] });
  });

  bot.callbackQuery(/^pL:(.+)$/, async (ctx) => {
    await informar(ctx, await s.despacho.marcarListo(idDe(ctx), ctx.match[1]), 'Pedido «listo para recoger».');
  });

  bot.command('pedidos', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.pedidos.pedidosEnCurso(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, 'No hay pedidos en curso.');
    for (const p of r.valor.slice(0, 20)) {
      const b: Boton[] = [];
      if (p.estado === 'RECIBIDO') b.push({ texto: 'Confirmar', accion: `pC:${p.pedidoId}` }, { texto: 'Rechazar', accion: `pR:${p.pedidoId}` });
      // SPEC-009 RF-012: un pedido en el local se entrega en el negocio; no pasa por despacho.
      if (p.tipo === 'LOCAL' && p.estado === 'EN_PREPARACION') b.push({ texto: 'Entregado (en el local)', accion: `lE:${p.pedidoId}` });
      if (p.tipo !== 'LOCAL' && p.estado === 'EN_PREPARACION') b.push({ texto: 'Listo', accion: `pL:${p.pedidoId}` });
      if (p.tipo !== 'LOCAL' && ['EN_PREPARACION', 'LISTO_PARA_RECOGER'].includes(p.estado)) b.push({ texto: 'Asignar', accion: `pA:${p.pedidoId}` });
      const cancelar = ['RECIBIDO', 'EN_PREPARACION', 'LISTO_PARA_RECOGER'].includes(p.estado) ? [{ texto: 'Cancelar', accion: `pX:${p.pedidoId}` }] : [];
      const lugar = p.tipo === 'LOCAL' ? ' · en el local' : '';
      await responder(ctx, { texto: `Pedido ${p.numero}: ${ESTADOS[p.estado]}${lugar} · ${formatoPesos(p.total)}`, botones: [b, cancelar] });
    }
  });

  bot.command('despacho', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    // RF-058: mapa de los domiciliarios en ruta del negocio (Mini App).
    const mapa = botonMiniApp(negocioId, 'personal', { vista: 'monitoreo' }, 'Mapa de domiciliarios');
    if (mapa.length) await responder(ctx, { texto: 'Domiciliarios en ruta, en el mapa:', botones: [mapa] });
    const r = await s.despacho.consolaDespacho(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    const equipo = r.valor.domiciliarios.map((d) => {
      const c = d.carga;
      const total = c.pendientes + c.aceptados + c.recogidos + c.enCamino;
      return `${d.nombreCuenta}: ${d.disponible ? 'disponible' : 'no disponible'}, ${total}/${d.tope} (pendientes ${c.pendientes}, aceptados ${c.aceptados}, recogidos ${c.recogidos}, en camino ${c.enCamino})`;
    });
    await responder(ctx, `Domiciliarios:\n${equipo.join('\n') || 'Aún no hay domiciliarios vinculados.'}`);
    if (!r.valor.pedidosSinRepartidor.length) return responder(ctx, 'No hay pedidos esperando domiciliario.');
    for (const p of r.valor.pedidosSinRepartidor) {
      await responder(ctx, {
        texto: `Pedido ${p.pedidoId.slice(0, 6).toUpperCase()} (${ESTADOS[p.estado]}) sin domiciliario.`,
        botones: [[{ texto: 'Asignar', accion: `pA:${p.pedidoId}` }]],
      });
    }
  });

  bot.callbackQuery(/^pA:(.+)$/, async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.despacho.consolaDespacho(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    const disponibles = r.valor.domiciliarios.filter((d) => d.disponible);
    if (!disponibles.length) return responder(ctx, 'No hay domiciliarios disponibles en este momento.');
    await responder(ctx, {
      texto: '¿A quién se lo asignas?',
      botones: disponibles.map((d) => {
        const c = d.carga;
        return [{ texto: `${d.nombreCuenta} (${c.pendientes + c.aceptados + c.recogidos + c.enCamino}/${d.tope})`, accion: `pS:${ctx.match[1]}:${d.telegramId}` }];
      }),
    });
  });

  bot.callbackQuery(/^(!?)pS:([^:]+):(.+)$/, async (ctx) => {
    const [, marca, pedidoId, domiciliario] = ctx.match;
    const r = await s.despacho.asignar(idDe(ctx), pedidoId, domiciliario, marca === '!');
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, `pS:${pedidoId}:${domiciliario}`);
    await informar(ctx, r, 'Asignado: el domiciliario tiene 3 minutos para aceptar.');
  });
}
