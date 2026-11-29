/**
 * Domiciliario: responder asignaciones, disponibilidad, datos del cliente, «recogido» (SPEC-005 REQ-008/REQ-009),
 * ubicación en tiempo real, «en camino», «entregado» con cobro y novedades (SPEC-006 REQ-010).
 */
import { Bot } from 'grammy';
import { ESTADOS, botonMiniApp, idDe, informar, mostrarTextoLegal, negocioDelPersonal, pedirConfirmacion, responder } from '../ayudantes';
import { VERSION_TEXTOS } from '../../comunes/textos-legales';
import { Boton, NOVEDADES, T } from '../plantillas';
import { Pasos } from '../pasos';
import { Servicios } from '../servicios';

/** Productos y datos del cliente para el domiciliario: nombre, dirección (con referencias) y teléfono. */
function datosDelCliente(v: { productos: { nombre: string; cantidad: number }[]; nombreCliente: string; direccion: string; referencias?: string; telefono: string }): string {
  return [
    v.productos.map((p) => `${p.cantidad} × ${p.nombre}`).join('\n'),
    `Cliente: ${v.nombreCliente}`,
    `Dirección: ${v.direccion}${v.referencias ? ` (${v.referencias})` : ''}`,
    `Teléfono: ${v.telefono}`,
  ].join('\n');
}

export function registrarDomiciliario(bot: Bot, s: Servicios, pasos: Pasos): void {
  bot.callbackQuery(/^a([AR]):(.+)$/, async (ctx) => {
    const acepta = ctx.match[1] === 'A';
    const r = await s.despacho.responderAsignacion(idDe(ctx), ctx.match[2], acepta);
    // Al aceptar, el servicio confirma con «asignacion_aceptada».
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!acepta) await responder(ctx, 'Rechazaste el pedido.');
  });

  const disponibilidad = (disponible: boolean) => async (ctx: Parameters<typeof responder>[0], confirmado: boolean) => {
    const r = await s.despacho.cambiarDisponibilidad(idDe(ctx), disponible, confirmado);
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, disponible ? 'dD1' : 'dD0');
    await informar(ctx, r, disponible ? 'Quedaste disponible.' : 'Quedaste no disponible.');
  };
  bot.command('disponible', (ctx) => disponibilidad(true)(ctx, false));
  bot.command('no_disponible', (ctx) => disponibilidad(false)(ctx, false));
  bot.callbackQuery('!dD1', (ctx) => disponibilidad(true)(ctx, true));
  bot.callbackQuery('!dD0', (ctx) => disponibilidad(false)(ctx, true));

  bot.command('servicios', async (ctx) => {
    const servicios = await s.despacho.serviciosDe(idDe(ctx));
    if (!servicios.length) return responder(ctx, T.sinServicios);
    for (const x of servicios) {
      const b: Boton[] = [];
      if (x.asignacion === 'PENDIENTE') b.push({ texto: 'Aceptar', accion: `aA:${x.asignacionId}` }, { texto: 'Rechazar', accion: `aR:${x.asignacionId}` });
      else {
        b.push({ texto: 'Ver datos', accion: `dV:${x.pedidoId}` });
        if (x.estado === 'LISTO_PARA_RECOGER') b.push({ texto: 'Recogido', accion: `dG:${x.pedidoId}` });
        if (x.estado === 'RECOGIDO') b.push({ texto: 'En camino', accion: `dC:${x.pedidoId}` });
        if (x.estado === 'EN_CAMINO') b.push({ texto: 'Entregado', accion: `dE:${x.pedidoId}` }, { texto: 'Novedad', accion: `dN:${x.pedidoId}` });
      }
      await responder(ctx, { texto: `Pedido ${x.numero}: ${ESTADOS[x.estado]}${x.asignacion === 'PENDIENTE' ? ' (por aceptar)' : ''}`, botones: [b] });
    }
  });

  // Datos del cliente solo mientras el pedido está activo y a su cargo (RF-010); el servicio lo decide.
  bot.callbackQuery(/^dV:(.+)$/, async (ctx) => {
    const r = await s.despacho.detalleParaDomiciliario(idDe(ctx), ctx.match[1]);
    if (!r.ok) return responder(ctx, r.mensaje);
    await responder(ctx, datosDelCliente(r.valor));
  });

  bot.callbackQuery(/^(!?)dG:(.+)$/, async (ctx) => {
    const r = await s.despacho.marcarRecogido(idDe(ctx), ctx.match[2], ctx.match[1] === '!');
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, `dG:${ctx.match[2]}`);
    await informar(ctx, r, 'Pedido «recogido». Cuando salgas, comparte tu ubicación en tiempo real y toca «En camino» en /servicios.');
  });

  bot.callbackQuery(/^(!?)dC:(.+)$/, async (ctx) => {
    const r = await s.seguimiento.iniciarRecorrido(idDe(ctx), ctx.match[2], ctx.match[1] === '!');
    // AC-070: sin el consentimiento vigente se muestra el texto completo para aceptarlo y luego seguir.
    if (!r.ok && r.error === 'CONSENTIMIENTO_REQUERIDO') return mostrarTextoLegal(ctx, r.mensaje, `dU:${ctx.match[2]}`);
    if (!r.ok) return responder(ctx, r.mensaje);
    if (r.valor.requiereConfirmacion) return pedirConfirmacion(ctx, '¿Confirmas que sales «en camino» con este pedido?', `dC:${ctx.match[2]}`);
    const negocioId = await negocioDelPersonal(s, idDe(ctx), ['DOMICILIARIO']);
    // Al salir se muestran de una vez los datos de la entrega (SPEC-005 RF-010: pedido activo a su cargo).
    const detalle = await s.despacho.detalleParaDomiciliario(idDe(ctx), ctx.match[2]);
    await responder(ctx, {
      texto: `Vas «en camino». Mantén activa tu ubicación en tiempo real hasta entregar.
${detalle.ok ? `\nDatos de la entrega:\n${datosDelCliente(detalle.valor)}\n` : ''}
${T.avisoRutas}`,
      botones: negocioId ? [botonMiniApp(negocioId, 'domiciliario', { pedido: ctx.match[2] }, 'Ver ruta en el mapa')] : [],
    });
  });

  bot.callbackQuery(/^dU:(.+)$/, async (ctx) => {
    const r = await s.seguimiento.aceptarConsentimientoUbicacion(idDe(ctx), { leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: VERSION_TEXTOS });
    if (!r.ok) return responder(ctx, r.mensaje);
    await pedirConfirmacion(ctx, 'Gracias. ¿Confirmas que sales «en camino» con este pedido?', `dC:${ctx.match[1]}`);
  });

  /** Entregado: si la forma de pago se cobra al entregar, primero «cobré» (dQ) y luego la confirmación. */
  async function entregar(ctx: Parameters<typeof responder>[0], pedidoId: string, cobrado: boolean, confirmado: boolean) {
    const r = await s.seguimiento.marcarEntregado(idDe(ctx), pedidoId, { confirmado, cobrado });
    if (!r.ok && r.error === 'COBRO_REQUERIDO') {
      return responder(ctx, { texto: r.mensaje, botones: [[{ texto: T.siCobre, accion: `dQ:${pedidoId}` }, { texto: T.no, accion: 'x' }]] });
    }
    if (!r.ok) return responder(ctx, r.mensaje);
    if (r.valor.requiereConfirmacion) return pedirConfirmacion(ctx, '¿Confirmas que entregaste el pedido?', `${cobrado ? 'dQ' : 'dE'}:${pedidoId}`);
    await responder(ctx, 'Pedido entregado. ¡Buen trabajo!');
  }
  bot.callbackQuery(/^(!?)dE:(.+)$/, (ctx) => entregar(ctx, ctx.match[2], false, ctx.match[1] === '!'));
  bot.callbackQuery(/^(!?)dQ:(.+)$/, (ctx) => entregar(ctx, ctx.match[2], true, ctx.match[1] === '!'));

  // SPEC-006 RF-065 a RF-067: el cliente confirma o reclama el recibido desde el aviso.
  bot.callbackQuery(/^q([RN]):(.+)$/, async (ctx) => {
    const recibido = ctx.match[1] === 'R';
    const r = await s.seguimiento.responderRecibido(idDe(ctx), ctx.match[2], recibido);
    if (!r.ok) return responder(ctx, r.mensaje);
    await responder(ctx, recibido ? '¡Gracias por confirmar que recibiste tu pedido!' : 'Gracias por avisar. Ya avisamos al negocio para que lo revise contigo.');
  });

  bot.callbackQuery(/^dN:(.+)$/, (ctx) =>
    responder(ctx, { texto: T.elegirNovedad, botones: NOVEDADES.map((n, i) => [{ texto: n.texto, accion: `dk${i}:${ctx.match[1]}` }]) }));

  async function novedad(ctx: Parameters<typeof responder>[0], indice: number, pedidoId: string, confirmado: boolean, texto?: string) {
    const tipo = NOVEDADES[indice]?.tipo;
    if (!tipo) return responder(ctx, T.generico);
    const r = await s.seguimiento.registrarNovedad(idDe(ctx), pedidoId, { tipo, texto }, confirmado);
    if (!r.ok && r.error === 'TEXTO_REQUERIDO' && tipo === 'OTRO') {
      await s.sesiones.guardar(idDe(ctx), { flujo: 'novedad', paso: 'texto', datos: { pedidoId } });
      return responder(ctx, T.pedirTextoNovedad);
    }
    if (!r.ok) return responder(ctx, r.mensaje);
    if (r.valor.requiereConfirmacion) {
      return pedirConfirmacion(ctx, `¿Confirmas la novedad «${NOVEDADES[indice].texto}»? El pedido terminará «con novedad».`, `dk${indice}:${pedidoId}`);
    }
    await s.sesiones.terminar(idDe(ctx));
    await responder(ctx, 'Novedad registrada; se avisó al negocio.');
  }

  bot.callbackQuery(/^(!?)dk(\d):(.+)$/, async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    const texto = sesion.flujo === 'novedad' && sesion.datos.pedidoId === ctx.match[3] ? sesion.datos.texto : undefined;
    await novedad(ctx, Number(ctx.match[2]), ctx.match[3], ctx.match[1] === '!', texto);
  });

  pasos.texto.set('novedad', async (ctx, s2, sesion, texto) => {
    await s2.sesiones.guardar(idDe(ctx), { datos: { ...sesion.datos, texto: texto.trim() } });
    await novedad(ctx, NOVEDADES.findIndex((n) => n.tipo === 'OTRO'), sesion.datos.pedidoId, false, texto.trim());
  });
}
