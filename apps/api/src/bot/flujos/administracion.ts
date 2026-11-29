/**
 * Dueño de la plataforma (SPEC-001 REQ-001, SPEC-002 REQ-004), administrador del negocio (SPEC-001 REQ-002,
 * SPEC-002 REQ-003) y gestión del catálogo por chat (SPEC-003 REQ-005). Los permisos los decide cada servicio.
 */
import { Bot } from 'grammy';
import { formatoPesos } from '../../comunes/util';
import {
  NOMBRES_DIAS, argumento, botonMiniApp, idDe, leerDias, informar, leerHorario, negocioDelPersonal, pedirConfirmacion, responder,
} from '../ayudantes';
import { T } from '../plantillas';
import { Pasos } from '../pasos';
import { Servicios } from '../servicios';

const SIN_NEGOCIO = 'No tienes un negocio a cargo. Usa /menu para ver tus opciones.';

/** Cantidad escrita por el personal: «12», «1.200» o «1 200». Si no es un número, el servicio la rechaza. */
function leerCantidad(texto: string): number {
  const limpio = texto.replace(/[.\s]/g, '');
  return /^\d+$/.test(limpio) ? Number(limpio) : Number.NaN;
}

export function registrarAdministracion(bot: Bot, s: Servicios, pasos: Pasos): void {
  const negocioAdmin = (id: string) => negocioDelPersonal(s, id, ['ADMIN']);
  const negocioPersonal = (id: string) => negocioDelPersonal(s, id, ['ADMIN', 'EMPLEADO']);

  // ---------- Dueño de la plataforma ----------
  bot.command('negocios_pendientes', async (ctx) => {
    const r = await s.identidad.listarSolicitudesNegocioPendientes(idDe(ctx));
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, 'No hay solicitudes de negocio pendientes.');
    for (const sol of r.valor) {
      await responder(ctx, {
        texto: `${sol.nombreComercial} (${sol.ciudad}), solicitado por ${sol.nombreCuentaSolicitante}.`,
        botones: [[{ texto: 'Aprobar', accion: `nA:${sol.solicitudId}` }, { texto: 'Rechazar', accion: `nR:${sol.solicitudId}` }]],
      });
    }
  });

  bot.callbackQuery(/^(!?)nA:(.+)$/, async (ctx) => {
    const confirmado = ctx.match[1] === '!';
    const r = await s.identidad.aprobarSolicitudNegocio(idDe(ctx), ctx.match[2], { confirmado });
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, `nA:${ctx.match[2]}`);
    await informar(ctx, r, 'Negocio aprobado; su administrador recibió los accesos.');
  });

  bot.callbackQuery(/^nR:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'rechazo', paso: 'motivo', datos: { tipo: 'negocio', id: ctx.match[1] } });
    await responder(ctx, T.pedirMotivo);
  });

  bot.command('suscripciones', async (ctx) => {
    const r = await s.configuracion.listarSuscripciones(idDe(ctx));
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, 'Aún no hay negocios registrados.');
    for (const n of r.valor) {
      const alDia = n.estadoSuscripcion === 'AL_DIA';
      await responder(ctx, {
        texto: `${n.nombreComercial}: ${alDia ? 'al día' : 'vencido'}.`,
        botones: [[alDia ? { texto: 'Marcar vencido', accion: `sV:${n.negocioId}` } : { texto: 'Marcar al día', accion: `sR:${n.negocioId}` }]],
      });
    }
  });

  bot.callbackQuery(/^(!?)sV:(.+)$/, async (ctx) => {
    const negocioId = ctx.match[2];
    if (ctx.match[1] !== '!') {
      const r = await s.configuracion.prepararVencimiento(idDe(ctx), negocioId);
      if (!r.ok) return responder(ctx, r.mensaje);
      return pedirConfirmacion(
        ctx,
        `Al marcarlo vencido se cancelarán ${r.valor.pedidosACancelar} pedidos que aún no han salido; los recogidos y en camino siguen. ¿Confirmas?`,
        `sV:${negocioId}`,
      );
    }
    const r = await s.configuracion.confirmarVencimiento(idDe(ctx), negocioId, { confirmado: true });
    await informar(ctx, r, r.ok ? `Negocio marcado como vencido. Pedidos cancelados: ${r.valor.cancelados}.` : undefined);
  });

  bot.callbackQuery(/^(!?)sR:(.+)$/, async (ctx) => {
    const confirmado = ctx.match[1] === '!';
    const r = await s.configuracion.reactivarSuscripcion(idDe(ctx), ctx.match[2], { confirmado });
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, `sR:${ctx.match[2]}`);
    await informar(ctx, r, 'Negocio marcado al día: ya puede recibir pedidos.');
  });

  bot.command('festivo', async (ctx) => {
    const m = argumento(ctx).match(/^(\S+)\s+(.+)$/);
    if (!m) return responder(ctx, 'Escribe: /festivo AAAA-MM-DD Nombre del festivo');
    await informar(ctx, await s.configuracion.agregarFestivo(idDe(ctx), m[1], m[2]), 'Festivo agregado.');
  });

  // ---------- Administrador: solicitudes de personal ----------
  bot.command('solicitudes', async (ctx) => {
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.identidad.listarSolicitudesVinculacion(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, 'No hay solicitudes de personal pendientes.');
    for (const sol of r.valor) {
      await responder(ctx, {
        texto: `${sol.nombreCuenta} quiere unirse como ${sol.rolSolicitado === 'DOMICILIARIO' ? 'domiciliario' : 'empleado'}.`,
        botones: [[{ texto: 'Aprobar', accion: `vA:${sol.solicitudId}` }, { texto: 'Rechazar', accion: `vR:${sol.solicitudId}` }]],
      });
    }
  });

  bot.callbackQuery(/^(!?)vA:(.+)$/, async (ctx) => {
    const confirmado = ctx.match[1] === '!';
    const r = await s.identidad.aprobarVinculacion(idDe(ctx), ctx.match[2], { confirmado });
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, `vA:${ctx.match[2]}`);
    await informar(ctx, r, 'Solicitud aprobada.');
  });

  bot.callbackQuery(/^vR:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'rechazo', paso: 'motivo', datos: { tipo: 'vinculacion', id: ctx.match[1] } });
    await responder(ctx, T.pedirMotivo);
  });

  pasos.texto.set('rechazo', async (ctx, s2, sesion, texto) => {
    await s2.sesiones.guardar(idDe(ctx), { paso: 'confirmar', datos: { ...sesion.datos, motivo: texto.trim() } });
    await pedirConfirmacion(ctx, `¿Confirmas el rechazo con el motivo «${texto.trim()}»?`, 'rZ');
  });

  bot.callbackQuery('!rZ', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'rechazo' || !sesion.datos.motivo) return responder(ctx, T.generico);
    const { tipo, id, motivo } = sesion.datos;
    const r = tipo === 'negocio'
      ? await s.identidad.rechazarSolicitudNegocio(idDe(ctx), id, motivo, { confirmado: true })
      : await s.identidad.rechazarVinculacion(idDe(ctx), id, motivo, { confirmado: true });
    await s.sesiones.terminar(idDe(ctx));
    await informar(ctx, r, 'Solicitud rechazada; se le avisó a la persona.');
  });

  // ---------- Administrador: suspender, eliminar o reactivar personal (SPEC-001 REQ-016) ----------
  bot.command('personal', async (ctx) => {
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.identidad.listarPersonal(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, 'Aún no tienes empleados ni domiciliarios vinculados.');
    for (const v of r.valor) {
      const rol = v.rol === 'DOMICILIARIO' ? 'domiciliario' : 'empleado';
      const botones = v.estado === 'SUSPENDIDA'
        ? [{ texto: 'Reactivar', accion: `gR:${v.vinculacionId}` }, { texto: 'Eliminar', accion: `gE:${v.vinculacionId}` }]
        : [{ texto: 'Suspender', accion: `gS:${v.vinculacionId}` }, { texto: 'Eliminar', accion: `gE:${v.vinculacionId}` }];
      await responder(ctx, { texto: `${v.nombreCuenta} · ${rol}${v.estado === 'SUSPENDIDA' ? ' (suspendido)' : ''}`, botones: [botones] });
    }
  });

  // Suspender o eliminar: primero el motivo (BR-007), luego la confirmación.
  bot.callbackQuery(/^g([SE]):(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'personal', paso: 'motivo', datos: { accion: ctx.match[1], id: ctx.match[2] } });
    await responder(ctx, T.pedirMotivoPersonal);
  });

  pasos.texto.set('personal', async (ctx, s2, sesion, texto) => {
    await s2.sesiones.guardar(idDe(ctx), { paso: 'confirmar', datos: { ...sesion.datos, motivo: texto.trim() } });
    const que = sesion.datos.accion === 'S' ? 'la suspensión' : 'la eliminación (es definitiva)';
    await pedirConfirmacion(ctx, `¿Confirmas ${que} con el motivo «${texto.trim()}»?`, 'gZ');
  });

  bot.callbackQuery('!gZ', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'personal' || !sesion.datos.motivo) return responder(ctx, T.generico);
    const { accion, id, motivo } = sesion.datos;
    const r = accion === 'S'
      ? await s.identidad.suspenderPersonal(idDe(ctx), id, motivo, { confirmado: true })
      : await s.identidad.eliminarPersonal(idDe(ctx), id, motivo, { confirmado: true });
    await s.sesiones.terminar(idDe(ctx));
    await informar(ctx, r, accion === 'S' ? 'Listo: quedó suspendido y se le avisó.' : 'Listo: quedó eliminado del negocio y se le avisó.');
  });

  bot.callbackQuery(/^(!?)gR:(.+)$/, async (ctx) => {
    const r = await s.identidad.reactivarPersonal(idDe(ctx), ctx.match[2], { confirmado: ctx.match[1] === '!' });
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, `gR:${ctx.match[2]}`);
    await informar(ctx, r, 'Listo: quedó reactivado y se le avisó.');
  });

  // ---------- Administrador: configuración ----------
  /** Envuelve un comando del administrador: busca su negocio y responde con el resultado del servicio. */
  const comandoAdmin = (nombre: string, accion: (id: string, negocioId: string, arg: string) => Promise<{ ok: boolean; mensaje?: string } | void>) =>
    bot.command(nombre, async (ctx) => {
      const negocioId = await negocioAdmin(idDe(ctx));
      if (!negocioId) return responder(ctx, SIN_NEGOCIO);
      const r = await accion(idDe(ctx), negocioId, argumento(ctx));
      if (r) await responder(ctx, r.ok ? T.hecho : (r.mensaje ?? T.error));
    });

  bot.command('accesos', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.configuracion.consultarAccesos(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    let texto = `Acceso para clientes: ${r.valor.clientes.enlace}\nCódigo: ${r.valor.clientes.codigo}`;
    if (r.valor.personal) texto += `\n\nAcceso para personal: ${r.valor.personal.enlace}\nCódigo: ${r.valor.personal.codigo}`;
    await responder(ctx, texto + '\n\nEl QR se genera con el mismo enlace.');
  });

  comandoAdmin('tope', (id, negocioId, arg) => s.configuracion.configurarTope(id, negocioId, arg));
  comandoAdmin('minimo', (id, negocioId, arg) => s.configuracion.configurarValorMinimo(id, negocioId, arg.replace(/[$.\s]/g, '')));

  // SPEC-002 RF-022 (incremento 3): «/consulta_estado activar» o «desactivar», con confirmación.
  bot.command('consulta_estado', async (ctx) => {
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const arg = argumento(ctx).toLowerCase();
    const activa = ['activar', 'on', 'si', 'sí'].includes(arg) ? true : ['desactivar', 'off', 'no'].includes(arg) ? false : null;
    if (activa === null) return responder(ctx, 'Escribe: /consulta_estado activar (o desactivar)');
    const r = await s.configuracion.configurarConsultaEstado(idDe(ctx), negocioId, activa, { confirmado: false });
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, activa ? 'cs1' : 'cs0');
    await informar(ctx, r);
  });

  bot.callbackQuery(/^!cs([01])$/, async (ctx) => {
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const activa = ctx.match[1] === '1';
    const r = await s.configuracion.configurarConsultaEstado(idDe(ctx), negocioId, activa, { confirmado: true });
    await informar(ctx, r, activa ? 'Listo: tus clientes pueden consultar el estado con /ver_estado.' : 'Listo: la consulta manual quedó desactivada; tus clientes siguen recibiendo los avisos y el mapa.');
  });

  comandoAdmin('zona_nueva', async (id, negocioId, arg) => {
    const m = arg.match(/^(.+?)\s*,\s*\$?([\d.]+)$/);
    if (!m) return { ok: false, mensaje: 'Escribe: /zona_nueva Nombre del barrio, 5000' };
    return s.configuracion.registrarZona(id, negocioId, m[1], Number(m[2].replace(/\./g, '')));
  });

  bot.command('zonas', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const zonas = await s.configuracion.zonasParaCotizar(negocioId);
    if (!zonas.length) return responder(ctx, 'Aún no tienes barrios con cobertura. Agrega uno con /zona_nueva Barrio, 5000');
    for (const z of zonas) {
      await responder(ctx, {
        texto: `${z.nombreBarrio}: domicilio ${formatoPesos(z.tarifa)}`,
        botones: [[{ texto: 'Cambiar tarifa', accion: `zT:${z.zonaId}` }, { texto: 'Desactivar', accion: `zD:${z.zonaId}` }]],
      });
    }
  });

  bot.callbackQuery(/^zT:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'tarifa', paso: 'valor', datos: { zonaId: ctx.match[1] } });
    await responder(ctx, 'Escribe la nueva tarifa del domicilio (0 a 50.000).');
  });

  pasos.texto.set('tarifa', async (ctx, s2, sesion, texto) => {
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const valor = Number(texto.replace(/[$.\s]/g, ''));
    const r = await s2.configuracion.actualizarTarifa(idDe(ctx), negocioId, sesion.datos.zonaId, valor);
    if (r.ok) await s2.sesiones.terminar(idDe(ctx));
    await informar(ctx, r, 'Tarifa actualizada.');
  });

  bot.callbackQuery(/^zD:(.+)$/, async (ctx) => {
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    await informar(ctx, await s.configuracion.desactivarZona(idDe(ctx), negocioId, ctx.match[1]), 'Barrio desactivado: ya no se ofrece a los clientes.');
  });

  // «/horario lun a vie 08:00-20:00», «/horario sab 09:00 - 13:00», «/horario dom cerrado»: un registro por día.
  bot.command('horario', async (ctx) => {
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const m = argumento(ctx).match(/^(.+?)\s+(cerrado|\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})$/i);
    const dias = m ? leerDias(m[1]) : undefined;
    const horario = m ? leerHorario(m[2]) : undefined;
    if (!dias || horario === undefined) {
      return responder(ctx, 'Escribe, por ejemplo:\n/horario lun a vie 08:00-20:00\n/horario sab 09:00-13:00\n/horario dom cerrado\n/horario todos 07:00-21:00');
    }
    for (const dia of dias) {
      const r = await s.configuracion.configurarHorarioDia(idDe(ctx), negocioId, dia, horario);
      if (!r.ok) return responder(ctx, r.mensaje);
    }
    const nombres = dias.map((d) => NOMBRES_DIAS[d]).join(', ');
    await responder(ctx, horario ? `Horario guardado para ${nombres}: de ${horario.apertura} a ${horario.cierre}.` : `Quedó cerrado: ${nombres}.`);
  });

  bot.command('festivos', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.configuracion.festivosVisibles(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    const lista = r.valor.map((f) => `${f.fecha} ${f.nombre}`).join('\n') || 'No hay festivos cargados.';
    await responder(ctx, `${lista}\n\nPara atender un festivo: /horario_festivo AAAA-MM-DD 10:00-14:00 (o «cerrado»). Si no lo configuras, se usa el horario de ese día de la semana.`);
  });

  comandoAdmin('horario_festivo', async (id, negocioId, arg) => {
    const m = arg.match(/^(\S+)\s+(.+)$/);
    const horario = m ? leerHorario(m[2]) : undefined;
    if (!m || horario === undefined) return { ok: false, mensaje: 'Escribe: /horario_festivo 2026-12-08 10:00-14:00 (o «cerrado»)' };
    return s.configuracion.configurarFestivo(id, negocioId, m[1], horario);
  });

  comandoAdmin('pago', async (id, negocioId, arg) => {
    const m = arg.match(/^(\S+)\s+(.+)$/);
    if (!m) return { ok: false, mensaje: 'Escribe: /pago efectivo Efectivo (tipos: efectivo, transferencia o datafono)' };
    const tipos: Record<string, string> = { efectivo: 'EFECTIVO', transferencia: 'TRANSFERENCIA', datafono: 'DATAFONO', 'datáfono': 'DATAFONO' };
    return s.configuracion.registrarFormaPago(id, negocioId, tipos[m[1].toLowerCase()] ?? m[1].toUpperCase(), m[2]);
  });

  bot.command('datos', async (ctx) => {
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    await s.sesiones.guardar(idDe(ctx), { flujo: 'datos_negocio', paso: 'nombreComercial', datos: {} });
    await responder(ctx, 'Escribe el nombre comercial del negocio.');
  });

  const siguienteDato: Record<string, [string | null, string]> = {
    nombreComercial: ['direccionFisica', 'Escribe la dirección física del negocio.'],
    direccionFisica: ['telefonoContacto', 'Escribe el teléfono de contacto del negocio.'],
    telefonoContacto: [null, ''],
  };
  pasos.texto.set('datos_negocio', async (ctx, s2, sesion, texto) => {
    const paso = sesion.paso ?? '';
    const datos = { ...sesion.datos, [paso]: texto.trim() };
    const [proximo, pregunta] = siguienteDato[paso] ?? [null, ''];
    if (proximo) {
      await s2.sesiones.guardar(idDe(ctx), { paso: proximo, datos });
      return responder(ctx, pregunta);
    }
    const negocioId = await negocioAdmin(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    await s2.sesiones.terminar(idDe(ctx));
    await informar(ctx, await s2.configuracion.actualizarDatosComerciales(idDe(ctx), negocioId, datos as never), 'Datos del negocio actualizados.');
  });

  // ---------- Catálogo por chat (administrador y empleados) ----------
  bot.command('categoria_nueva', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    if (!argumento(ctx)) return responder(ctx, 'Escribe: /categoria_nueva Nombre de la categoría');
    await informar(ctx, await s.catalogo.crearCategoria(idDe(ctx), negocioId, argumento(ctx), 'CHAT'), 'Categoría creada.');
  });

  bot.command('categorias', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.catalogo.listarCategorias(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, 'Aún no hay categorías. Crea una con /categoria_nueva Nombre');
    for (const c of r.valor) {
      await responder(ctx, { texto: `${c.nombre} (${c.productos} productos)`, botones: c.productos ? [] : [[{ texto: 'Eliminar', accion: `kC:${c.categoriaId}` }]] });
    }
  });

  bot.callbackQuery(/^(!?)kC:(.+)$/, async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.catalogo.eliminarCategoria(idDe(ctx), negocioId, ctx.match[2], ctx.match[1] === '!');
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, `kC:${ctx.match[2]}`);
    await informar(ctx, r, 'Categoría eliminada.');
  });

  bot.command('catalogo', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.catalogo.catalogoParaPersonal(idDe(ctx), negocioId, 'CHAT');
    if (!r.ok) return responder(ctx, r.mensaje);
    const miniApp = botonMiniApp(negocioId, 'personal');
    if (miniApp.length) await responder(ctx, { texto: 'También puedes gestionar el catálogo en la Mini App.', botones: [miniApp] });
    if (!r.valor.length) return responder(ctx, 'El catálogo está vacío. Agrega productos con /producto_nuevo');
    // SPEC-003 RF-017 (DEC-E127): se recuerdan los productos que aún no tienen cantidad registrada.
    const sinCantidad = r.valor.filter((p) => !p.cantidadRegistrada && p.estado !== 'DESACTIVADO');
    if (sinCantidad.length) {
      await responder(ctx, `Productos sin cantidad registrada: ${sinCantidad.map((p) => p.nombre).join(', ')}. Mientras tanto se ven agotados; toca «Cantidad» para registrarla.`);
    }
    for (const p of r.valor) {
      const estado = { ACTIVO: 'activo', AGOTADO: 'agotado', DESACTIVADO: 'desactivado' }[p.estado];
      const unidades = p.cantidadRegistrada ? `${p.cantidadDisponible} disponibles · ${p.cantidadApartada} apartadas` : 'sin cantidad';
      await responder(ctx, {
        texto: `${p.categoria} · ${p.nombre}: ${formatoPesos(p.precio)} (${estado}) · ${unidades}${p.descripcion ? `\n${p.descripcion}` : ''}`,
        botones: [
          [
            { texto: 'Precio', accion: `kP:${p.productoId}` }, { texto: 'Cantidad', accion: `kQ:${p.productoId}` }, { texto: 'Nombre', accion: `kE:${p.productoId}` },
            { texto: p.conImagen ? 'Cambiar foto' : 'Foto', accion: `kI:${p.productoId}` },
          ],
          [
            ...(p.estado !== 'ACTIVO' ? [{ texto: 'Activar', accion: `kA:${p.productoId}` }] : []),
            ...(p.estado !== 'AGOTADO' ? [{ texto: 'Agotado', accion: `kG:${p.productoId}` }] : []),
            ...(p.estado !== 'DESACTIVADO' ? [{ texto: 'Desactivar', accion: `kD:${p.productoId}` }] : []),
          ],
        ],
      });
    }
  });

  // SPEC-003 RF-013, RF-014: cambiar las unidades disponibles con confirmación (las apartadas no se tocan).
  bot.callbackQuery(/^kQ:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'cantidad', paso: 'valor', datos: { productoId: ctx.match[1] } });
    await responder(ctx, T.pedirCantidad);
  });

  pasos.texto.set('cantidad', async (ctx, s2, sesion, texto) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const cantidad = leerCantidad(texto);
    const r = await s2.catalogo.cambiarCantidad(idDe(ctx), negocioId, sesion.datos.productoId, cantidad, false);
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.requiereConfirmacion) return responder(ctx, T.generico);
    await s2.sesiones.guardar(idDe(ctx), { paso: 'confirmar', datos: { ...sesion.datos, cantidad } });
    const { cantidadActual, cantidadNueva, apartadas } = r.valor.resumen;
    await pedirConfirmacion(ctx, `Las unidades disponibles pasarán de ${cantidadActual} a ${cantidadNueva} (apartadas por pedidos en curso: ${apartadas}). ¿Confirmas?`, 'kY');
  });

  bot.callbackQuery('!kY', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    const negocioId = await negocioPersonal(idDe(ctx));
    if (sesion.flujo !== 'cantidad' || sesion.datos.cantidad === undefined || !negocioId) return responder(ctx, T.generico);
    const r = await s.catalogo.cambiarCantidad(idDe(ctx), negocioId, sesion.datos.productoId, sesion.datos.cantidad, true);
    await s.sesiones.terminar(idDe(ctx));
    await informar(ctx, r, 'Cantidad actualizada.');
  });

  bot.callbackQuery(/^(!?)k([AGD]):(.+)$/, async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const estado = ({ A: 'ACTIVO', G: 'AGOTADO', D: 'DESACTIVADO' } as const)[ctx.match[2] as 'A' | 'G' | 'D'];
    const r = await s.catalogo.cambiarEstado(idDe(ctx), negocioId, ctx.match[3], estado, ctx.match[1] === '!');
    if (!r.ok) return responder(ctx, r.mensaje);
    if (r.valor.requiereConfirmacion) {
      const { estadoActual, estadoNuevo } = r.valor.resumen;
      const nombre = (e: string) => ({ ACTIVO: 'activo', AGOTADO: 'agotado', DESACTIVADO: 'desactivado' }[e] ?? e);
      return pedirConfirmacion(ctx, `El producto pasará de ${nombre(estadoActual)} a ${nombre(estadoNuevo)}. ¿Confirmas?`, `k${ctx.match[2]}:${ctx.match[3]}`);
    }
    await responder(ctx, 'Estado del producto actualizado.');
  });

  bot.callbackQuery(/^kP:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'precio', paso: 'valor', datos: { productoId: ctx.match[1] } });
    await responder(ctx, 'Escribe el nuevo precio (entero, desde $0).');
  });

  pasos.texto.set('precio', async (ctx, s2, sesion, texto) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const precio = Number(texto.replace(/[$.\s]/g, ''));
    const r = await s2.catalogo.modificarPrecio(idDe(ctx), negocioId, sesion.datos.productoId, precio, false);
    if (!r.ok) return responder(ctx, r.mensaje);
    if (r.valor.requiereConfirmacion) {
      await s2.sesiones.guardar(idDe(ctx), { paso: 'confirmar', datos: { ...sesion.datos, precio } });
      const { precioActual, precioNuevo } = r.valor.resumen;
      await pedirConfirmacion(ctx, `El precio pasará de ${formatoPesos(precioActual)} a ${formatoPesos(precioNuevo)}. ¿Confirmas?`, 'kQ');
    }
  });

  bot.callbackQuery('!kQ', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    const negocioId = await negocioPersonal(idDe(ctx));
    if (sesion.flujo !== 'precio' || !negocioId) return responder(ctx, T.generico);
    const r = await s.catalogo.modificarPrecio(idDe(ctx), negocioId, sesion.datos.productoId, sesion.datos.precio, true);
    await s.sesiones.terminar(idDe(ctx));
    // Si se aplicó, el servicio confirma con la plantilla «precio_actualizado».
    if (!r.ok) await responder(ctx, r.mensaje);
  });

  bot.callbackQuery(/^kE:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'nombre_producto', paso: 'valor', datos: { productoId: ctx.match[1] } });
    await responder(ctx, 'Escribe el nuevo nombre del producto.');
  });

  pasos.texto.set('nombre_producto', async (ctx, s2, sesion, texto) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s2.catalogo.modificarProducto(idDe(ctx), negocioId, sesion.datos.productoId, { nombre: texto.trim() }, false);
    if (!r.ok) return responder(ctx, r.mensaje);
    await s2.sesiones.guardar(idDe(ctx), { paso: 'confirmar', datos: { ...sesion.datos, nombre: texto.trim() } });
    await pedirConfirmacion(ctx, `El producto se llamará «${texto.trim()}». ¿Confirmas?`, 'kF');
  });

  bot.callbackQuery('!kF', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    const negocioId = await negocioPersonal(idDe(ctx));
    if (sesion.flujo !== 'nombre_producto' || !negocioId) return responder(ctx, T.generico);
    const r = await s.catalogo.modificarProducto(idDe(ctx), negocioId, sesion.datos.productoId, { nombre: sesion.datos.nombre }, true);
    await s.sesiones.terminar(idDe(ctx));
    await informar(ctx, r, 'Producto actualizado.');
  });

  // Producto nuevo: categoría → nombre → precio → descripción → foto.
  bot.command('producto_nuevo', async (ctx) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.catalogo.listarCategorias(idDe(ctx), negocioId);
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, 'Primero crea una categoría con /categoria_nueva Nombre');
    await s.sesiones.guardar(idDe(ctx), { flujo: 'producto_nuevo', paso: 'categoria', datos: {} });
    await responder(ctx, { texto: '¿En qué categoría va el producto?', botones: r.valor.map((c) => [{ texto: c.nombre, accion: `kN:${c.categoriaId}` }]) });
  });

  bot.callbackQuery(/^kN:(.+)$/, async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'producto_nuevo') return responder(ctx, T.generico);
    await s.sesiones.guardar(idDe(ctx), { paso: 'nombre', datos: { categoriaId: ctx.match[1] } });
    await responder(ctx, 'Escribe el nombre del producto.');
  });

  const guardarProducto = async (ctx: Parameters<typeof responder>[0], sesionDatos: Record<string, any>) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s.catalogo.registrarProducto(idDe(ctx), negocioId, {
      categoriaId: sesionDatos.categoriaId, nombre: sesionDatos.nombre, precio: sesionDatos.precio, cantidad: sesionDatos.cantidad,
      descripcion: sesionDatos.descripcion, imagenFileId: sesionDatos.imagenFileId,
    }, 'CHAT');
    await s.sesiones.terminar(idDe(ctx));
    await informar(ctx, r, 'Producto registrado como activo.');
  };

  pasos.texto.set('producto_nuevo', async (ctx, s2, sesion, texto) => {
    const datos = { ...sesion.datos };
    if (sesion.paso === 'nombre') {
      await s2.sesiones.guardar(idDe(ctx), { paso: 'precio', datos: { ...datos, nombre: texto.trim() } });
      return responder(ctx, 'Escribe el precio (entero, desde $0).');
    }
    if (sesion.paso === 'precio') {
      await s2.sesiones.guardar(idDe(ctx), { paso: 'cantidad', datos: { ...datos, precio: Number(texto.replace(/[$.\s]/g, '')) } });
      return responder(ctx, T.pedirCantidad);
    }
    if (sesion.paso === 'cantidad') {
      await s2.sesiones.guardar(idDe(ctx), { paso: 'descripcion', datos: { ...datos, cantidad: leerCantidad(texto) } });
      return responder(ctx, { texto: 'Escribe una descripción corta, o toca Omitir.', botones: [[{ texto: T.omitir, accion: 'kO' }]] });
    }
    if (sesion.paso === 'descripcion') {
      await s2.sesiones.guardar(idDe(ctx), { paso: 'foto', datos: { ...datos, descripcion: texto.trim() } });
      return responder(ctx, { texto: 'Envía una foto del producto, o toca Omitir.', botones: [[{ texto: T.omitir, accion: 'kO' }]] });
    }
    await responder(ctx, { texto: 'Envía una foto del producto, o toca Omitir.', botones: [[{ texto: T.omitir, accion: 'kO' }]] });
  });

  bot.callbackQuery('kO', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'producto_nuevo') return responder(ctx, T.generico);
    if (sesion.paso === 'descripcion') {
      await s.sesiones.guardar(idDe(ctx), { paso: 'foto' });
      return responder(ctx, { texto: 'Envía una foto del producto, o toca Omitir.', botones: [[{ texto: T.omitir, accion: 'kO' }]] });
    }
    await guardarProducto(ctx, sesion.datos);
  });

  pasos.foto.set('producto_nuevo', async (ctx, _s2, sesion, fileId) => {
    if (sesion.paso !== 'foto') return responder(ctx, T.generico);
    await guardarProducto(ctx, { ...sesion.datos, imagenFileId: fileId });
  });

  // Foto de un producto existente (SPEC-003 RF-011, AC-013): se envía la foto y se confirma el cambio.
  bot.callbackQuery(/^kI:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'foto_producto', paso: 'foto', datos: { productoId: ctx.match[1] } });
    await responder(ctx, 'Envía la foto del producto.');
  });

  pasos.foto.set('foto_producto', async (ctx, s2, sesion, fileId) => {
    const negocioId = await negocioPersonal(idDe(ctx));
    if (!negocioId) return responder(ctx, SIN_NEGOCIO);
    const r = await s2.catalogo.modificarProducto(idDe(ctx), negocioId, sesion.datos.productoId, { imagenFileId: fileId }, false);
    if (!r.ok) return responder(ctx, r.mensaje);
    await s2.sesiones.guardar(idDe(ctx), { paso: 'confirmar', datos: { ...sesion.datos, imagenFileId: fileId } });
    await pedirConfirmacion(ctx, '¿Confirmas esta foto para el producto?', 'kJ');
  });

  pasos.texto.set('foto_producto', (ctx) => responder(ctx, 'Envía una foto (no un archivo ni texto), o /cancelar.'));

  bot.callbackQuery('!kJ', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    const negocioId = await negocioPersonal(idDe(ctx));
    if (sesion.flujo !== 'foto_producto' || !sesion.datos.imagenFileId || !negocioId) return responder(ctx, T.generico);
    const r = await s.catalogo.modificarProducto(idDe(ctx), negocioId, sesion.datos.productoId, { imagenFileId: sesion.datos.imagenFileId }, true);
    await s.sesiones.terminar(idDe(ctx));
    await informar(ctx, r, 'Foto actualizada.');
  });

}
