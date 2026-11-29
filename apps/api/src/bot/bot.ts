/**
 * Bot de Telegram (grammY) del incremento 1. Los handlers solo traducen entre Telegram y los servicios de los módulos:
 * permisos, validaciones y estados los decide el backend. Textos: bot/plantillas.ts.
 */
import { Bot, BotConfig, Context } from 'grammy';
import { Ctx, SIN_TECLADO, idDe, nombreCuentaDe, responder, telefonoDe } from './ayudantes';
import { AYUDA_ADMIN, AYUDA_CLIENTE, AYUDA_DOMICILIARIO, AYUDA_DUENO, AYUDA_EMPLEADO, T } from './plantillas';
import { Pasos } from './pasos';
import { aplicarMenu, botonMenuDe, comandosDe, huellaMenu } from './comandos';
import { Servicios } from './servicios';
import { entrarConCodigo, esCodigoDeAcceso, registrarFlujosDeRegistro } from './flujos/registro';
import { registrarAdministracion } from './flujos/administracion';
import { registrarPedidos } from './flujos/pedidos';
import { registrarDomiciliario } from './flujos/domiciliario';
import { registrarPrivacidad } from './flujos/privacidad';

export interface OpcionesBot {
  botInfo?: BotConfig<Context>['botInfo'];
  client?: BotConfig<Context>['client'];
}

/** Fin de la ubicación en tiempo real: fecha del mensaje original + tiempo elegido (0x7FFFFFFF = indefinida, se toma 24 h). */
function vivoHasta(fechaMensaje: number, livePeriod?: number): Date | undefined {
  if (!livePeriod) return undefined;
  const segundos = livePeriod >= 0x7fffffff ? 24 * 3600 : livePeriod;
  return new Date((fechaMensaje + segundos) * 1000);
}

async function menu(ctx: Ctx, s: Servicios): Promise<void> {
  const perfil = await s.perfil(idDe(ctx));
  const partes: string[] = [];
  if (perfil.esDueno) partes.push(AYUDA_DUENO);
  for (const v of perfil.vinculos) {
    const ayuda = v.rol === 'ADMIN' ? AYUDA_ADMIN : v.rol === 'EMPLEADO' ? AYUDA_EMPLEADO : AYUDA_DOMICILIARIO;
    partes.push(`${v.nombreComercial}\n${ayuda}`);
  }
  if (perfil.clienteDe.length) partes.push(`${AYUDA_CLIENTE}\nNegocios: ${perfil.clienteDe.map((c) => c.nombreComercial).join(', ')}`);
  await responder(ctx, partes.length ? partes.join('\n\n') : T.sinMenu);
}

/** Comandos del personal del negocio (administrador, empleado o domiciliario). */
const COMANDOS_PERSONAL = new Set([
  'pedidos', 'despacho', 'catalogo', 'categoria_nueva', 'categorias', 'producto_nuevo', 'registrar_pedido', 'solicitudes', 'personal', 'historial', 'reportes',
  'accesos', 'zonas', 'horario', 'festivos', 'datos', 'consulta_estado', 'servicios', 'disponible', 'no_disponible',
]);

/** Envía la lista de comandos y el botón de menú del chat solo si cambiaron desde la última vez. */
async function actualizarMenu(ctx: Ctx, s: Servicios): Promise<void> {
  if (!ctx.chat || ctx.chat.type !== 'private') return;
  const perfil = await s.perfil(idDe(ctx));
  if (!perfil.usuarioId) return;
  const comandos = comandosDe(perfil);
  const boton = botonMenuDe(perfil);
  const huella = huellaMenu(comandos, boton);
  if ((await s.menuHuella.leer(idDe(ctx))) === huella) return;
  await aplicarMenu(ctx.api, ctx.chat.id, comandos, boton);
  await s.menuHuella.guardar(idDe(ctx), huella);
}

export function crearBot(token: string, s: Servicios, opciones: OpcionesBot = {}): Bot {
  const bot = new Bot(token, { botInfo: opciones.botInfo, client: opciones.client });
  const pasos = new Pasos();

  // Solo chats privados: el bot no atiende grupos (los datos de cada persona no se muestran a terceros).
  bot.use(async (ctx, next) => {
    if (ctx.chat && ctx.chat.type !== 'private') return;
    if (!ctx.from) return;
    // La cuenta de DUENO_TELEGRAM_ID queda como dueña con cualquier mensaje (para las demás no consulta la base).
    await s.asegurarDueno(idDe(ctx), nombreCuentaDe(ctx));
    await next();
    // Después de atender: la lista de comandos y el botón de menú siguen los papeles que la persona tenga ahora.
    await actualizarMenu(ctx, s).catch((e) => s.registro.error('no se pudo actualizar el menú del chat', { causa: (e as Error)?.message }));
  });

  // SPEC-001 BR-017: quien quedó suspendido y no tiene otro papel activo recibe el aviso al usar una opción del personal.
  bot.use(async (ctx, next) => {
    const comando = ctx.message?.text?.match(/^\/([a-z_]+)/)?.[1];
    if (!comando || !COMANDOS_PERSONAL.has(comando)) return next();
    const perfil = await s.perfil(idDe(ctx));
    if (!perfil.vinculos.length && (await s.suspendidos(idDe(ctx))).length) return void (await responder(ctx, T.accesoSuspendido));
    await next();
  });

  // Responde el «cargando» de cada botón aunque el handler falle.
  bot.on('callback_query', async (ctx, next) => {
    try {
      await next();
    } finally {
      await ctx.answerCallbackQuery().catch(() => undefined);
    }
  });

  bot.command('start', async (ctx) => {
    const codigo = typeof ctx.match === 'string' ? ctx.match.trim() : '';
    if (codigo) return entrarConCodigo(ctx, s, codigo);
    await s.sesiones.terminar(idDe(ctx));
    await menu(ctx, s);
  });

  bot.command(['menu', 'ayuda', 'help'], async (ctx) => {
    await s.sesiones.terminar(idDe(ctx));
    await menu(ctx, s);
  });

  bot.command('cancelar', async (ctx) => {
    await s.sesiones.terminar(idDe(ctx));
    await ctx.reply(T.cancelado, SIN_TECLADO);
  });

  bot.callbackQuery('x', async (ctx) => {
    await s.sesiones.terminar(idDe(ctx));
    await ctx.reply(T.sinCambios, SIN_TECLADO);
  });
  bot.callbackQuery('xa', async (ctx) => {
    await s.sesiones.terminar(idDe(ctx));
    await ctx.reply(T.noAceptado, SIN_TECLADO);
  });

  registrarFlujosDeRegistro(bot, s, pasos);
  registrarAdministracion(bot, s, pasos);
  registrarPedidos(bot, s, pasos);
  registrarDomiciliario(bot, s, pasos);
  registrarPrivacidad(bot, s, pasos);

  // ---- Mensajes que dependen del paso de la conversación ----
  bot.on('message:contact', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    const paso = sesion.flujo ? pasos.contacto.get(sesion.flujo) : undefined;
    if (!paso) return responder(ctx, T.generico);
    const c = ctx.message.contact;
    await paso(ctx, s, sesion, { telefono: telefonoDe(c.phone_number), telegramIdDelContacto: c.user_id ? String(c.user_id) : '' });
  });

  bot.on('message:location', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    const l = ctx.message.location;
    const ubicacion = { lat: l.latitude, lng: l.longitude, enVivo: !!l.live_period, vivoHasta: vivoHasta(ctx.message.date, l.live_period) };
    const paso = sesion.flujo ? pasos.ubicacion.get(sesion.flujo) : undefined;
    if (paso && !ubicacion.enVivo) return paso(ctx, s, sesion, ubicacion);
    // Ubicación del domiciliario (en vivo o no): el servicio decide si sirve para salir «en camino».
    const perfil = await s.perfil(idDe(ctx));
    if (!perfil.vinculos.some((v) => v.rol === 'DOMICILIARIO')) return responder(ctx, T.generico);
    await s.seguimiento.recibirUbicacion(idDe(ctx), ubicacion);
    if (!ubicacion.enVivo) return responder(ctx, T.ubicacionNoEnVivo);
    // Con un pedido «recogido» se ofrece salir «en camino» de una vez, sin volver a /servicios.
    const recogidos = (await s.despacho.serviciosDe(idDe(ctx))).filter((x) => x.estado === 'RECOGIDO' && x.asignacion === 'ACEPTADA');
    await responder(ctx, {
      texto: recogidos.length ? `${T.ubicacionRecibida} Ya puedes salir con el pedido:` : T.ubicacionRecibida,
      botones: recogidos.map((x) => [{ texto: `En camino: pedido ${x.numero}`, accion: `dC:${x.pedidoId}` }]),
    });
  });

  // Cada actualización de la ubicación en tiempo real llega como mensaje editado.
  bot.on('edited_message:location', async (ctx) => {
    const l = ctx.editedMessage.location;
    const perfil = await s.perfil(idDe(ctx));
    if (!perfil.vinculos.some((v) => v.rol === 'DOMICILIARIO')) return;
    // Al detenerla, Telegram envía una última edición sin «live_period»: la transmisión queda inactiva.
    await s.seguimiento.recibirUbicacion(idDe(ctx), {
      lat: l.latitude, lng: l.longitude, enVivo: !!l.live_period, vivoHasta: vivoHasta(ctx.editedMessage.date, l.live_period),
    });
  });

  bot.on('message:photo', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    const paso = sesion.flujo ? pasos.foto.get(sesion.flujo) : undefined;
    if (!paso) return responder(ctx, T.generico);
    const fotos = ctx.message.photo;
    await paso(ctx, s, sesion, fotos[fotos.length - 1].file_id);
  });

  bot.on('message:text', async (ctx) => {
    const texto = ctx.message.text;
    if (texto.startsWith('/')) return responder(ctx, T.generico);
    const sesion = await s.sesiones.leer(idDe(ctx));
    const paso = sesion.flujo ? pasos.texto.get(sesion.flujo) : undefined;
    if (paso) return paso(ctx, s, sesion, texto);
    if (esCodigoDeAcceso(texto)) return entrarConCodigo(ctx, s, texto);
    if (/^\s*ver estado\s*$/i.test(texto) && pasos.verEstado) return pasos.verEstado(ctx);
    await responder(ctx, T.generico);
  });

  bot.on('callback_query:data', (ctx) => responder(ctx, T.generico));
  bot.on('message', (ctx) => responder(ctx, T.generico));

  bot.catch(async (err) => {
    s.registro.error('error en el bot', { causa: err.error instanceof Error ? err.error.message : String(err.error) });
    await err.ctx.reply(T.error).catch(() => undefined);
  });

  return bot;
}
