/**
 * Registro de negocio (SPEC-001 REQ-001), vinculación de personal (REQ-002) y registro del cliente (SPEC-004 REQ-006).
 * Orden de cada flujo: textos legales completos → datos → contacto nativo. El contacto es el último paso,
 * así el teléfono personal pasa directo al servicio y nunca queda en la sesión.
 */
import { Bot } from 'grammy';
import { Ctx, SIN_TECLADO, botonMiniApp, idDe, mostrarTextoLegal, nombreCuentaDe, responder, tecladoContacto } from '../ayudantes';
import { T } from '../plantillas';
import { Pasos } from '../pasos';
import { Servicios } from '../servicios';

const PATRON_CODIGO = /^(PER|CLI)-[0-9A-F]{10}$/i;

export function esCodigoDeAcceso(texto: string): boolean {
  return PATRON_CODIGO.test(texto.trim());
}

const aceptacion = (version: string) => ({ leyoTextoCompleto: true, mayorDeEdad: true, aceptaTratamiento: true, versionTexto: version });

/** Entrada por enlace, QR o código escrito (RF-001 de SPEC-004, RF-009 de SPEC-001). */
export async function entrarConCodigo(ctx: Ctx, s: Servicios, codigo: string): Promise<void> {
  const id = idDe(ctx);
  const limpio = codigo.trim().toUpperCase();
  // Se dice a qué negocio lleva el código antes de cualquier paso, para que la persona sepa a dónde se une.
  const negocio = await s.identidad.negocioDeAcceso(limpio);
  const nombre = negocio ? `«${negocio.nombreComercial}» (${negocio.ciudad})` : 'el negocio';
  if (limpio.startsWith('CLI-')) {
    const r = await s.pedidos.ingresarComoCliente(id, limpio);
    if (!r.ok) return responder(ctx, r.mensaje);
    await s.sesiones.guardar(id, { negocioId: r.valor.negocioId });
    if (!r.valor.requiereRegistro) {
      await s.sesiones.terminar(id);
      return responder(ctx, {
        texto: `Bienvenido de nuevo a ${nombre}. ¿Hacemos un pedido?`,
        botones: [[{ texto: 'Hacer un pedido', accion: 'cP' }, ...botonMiniApp(r.valor.negocioId, 'cliente')]],
      });
    }
    await responder(ctx, `Vas a registrarte como cliente de ${nombre}.`);
    const texto = await s.pedidos.textoAutorizacionCliente(r.valor.negocioId);
    await s.sesiones.guardar(id, { flujo: 'registro_cliente', paso: 'autorizacion', datos: { codigo: limpio, version: texto.version } });
    return mostrarTextoLegal(ctx, texto.texto, 'cl:g');
  }
  if (limpio.startsWith('PER-')) {
    await s.sesiones.guardar(id, { flujo: 'vinculacion', paso: 'rol', datos: { codigo: limpio } });
    return responder(ctx, {
      texto: negocio ? `Vas a unirte al personal de ${nombre}. ¿Cuál será tu papel?` : T.elegirRol,
      botones: [[{ texto: T.rolEmpleado, accion: 'vi:E' }, { texto: T.rolDomiciliario, accion: 'vi:D' }]],
    });
  }
  return responder(ctx, T.codigoInvalido);
}

export function registrarFlujosDeRegistro(bot: Bot, s: Servicios, pasos: Pasos): void {
  // ---- Registro de negocio ----
  bot.command('registrar_negocio', async (ctx) => {
    const texto = await s.identidad.textoAutorizacion('GENERAL_PLATAFORMA');
    await s.sesiones.guardar(idDe(ctx), { flujo: 'registro_negocio', paso: 'general', datos: { version: texto.version, negocio: {} } });
    await mostrarTextoLegal(ctx, texto.texto, 'rg:g');
  });

  bot.callbackQuery('rg:g', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'registro_negocio') return responder(ctx, T.generico);
    const texto = await s.identidad.textoAutorizacion('TERMINOS_Y_TRANSMISION');
    await s.sesiones.guardar(idDe(ctx), { paso: 'terminos' });
    await mostrarTextoLegal(ctx, texto.texto, 'rg:t');
  });

  bot.callbackQuery('rg:t', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'registro_negocio') return responder(ctx, T.generico);
    await s.sesiones.guardar(idDe(ctx), { paso: 'nombreComercial', datos: { ...sesion.datos, terminos: true } });
    await responder(ctx, T.pedirNombreNegocio);
  });

  const siguiente: Record<string, [string, string]> = {
    nombreComercial: ['ciudad', T.pedirCiudad],
    ciudad: ['direccionFisica', T.pedirDireccionNegocio],
    direccionFisica: ['telefonoContacto', T.pedirTelefonoNegocio],
    telefonoContacto: ['correoHabeasData', T.pedirCorreo],
    correoHabeasData: ['contacto', T.pedirContacto],
  };
  pasos.texto.set('registro_negocio', async (ctx, s2, sesion, texto) => {
    const paso = sesion.paso ?? '';
    if (!siguiente[paso]) return responder(ctx, paso === 'contacto' ? T.pedirContacto : T.generico);
    const [proximo, pregunta] = siguiente[paso];
    await s2.sesiones.guardar(idDe(ctx), { paso: proximo, datos: { ...sesion.datos, negocio: { ...sesion.datos.negocio, [paso]: texto.trim() } } });
    if (proximo === 'contacto') return void (await ctx.reply(pregunta, { reply_markup: tecladoContacto() }));
    await responder(ctx, pregunta);
  });

  pasos.contacto.set('registro_negocio', async (ctx, s2, sesion, contacto) => {
    if (sesion.paso !== 'contacto') return responder(ctx, T.generico);
    const r = await s2.identidad.solicitarRegistroNegocio({
      telegramId: idDe(ctx), nombreCuenta: nombreCuentaDe(ctx),
      contacto: { viaBotonNativo: true, ...contacto },
      autorizacion: aceptacion(sesion.datos.version), aceptaTerminosYTransmision: !!sesion.datos.terminos,
      negocio: sesion.datos.negocio,
    });
    await s2.sesiones.terminar(idDe(ctx));
    // Si fue aceptada, el servicio ya avisó con la plantilla «solicitud_negocio_recibida».
    if (!r.ok) await ctx.reply(r.mensaje, SIN_TECLADO);
    else await ctx.reply(T.hecho, SIN_TECLADO);
  });

  // ---- Vinculación de personal ----
  bot.callbackQuery(/^vi:([ED])$/, async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'vinculacion') return responder(ctx, T.generico);
    const rol = ctx.match[1] === 'D' ? 'DOMICILIARIO' : 'EMPLEADO';
    const texto = await s.identidad.textoAutorizacion('GENERAL_PLATAFORMA');
    await s.sesiones.guardar(idDe(ctx), { paso: 'general', datos: { ...sesion.datos, rol, version: texto.version } });
    await mostrarTextoLegal(ctx, texto.texto, 'vi:g');
  });

  bot.callbackQuery('vi:g', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'vinculacion') return responder(ctx, T.generico);
    if (sesion.datos.rol === 'DOMICILIARIO') {
      const texto = await s.identidad.textoAutorizacion('UBICACION_DOMICILIARIO');
      await s.sesiones.guardar(idDe(ctx), { paso: 'ubicacion', datos: { ...sesion.datos, versionUbicacion: texto.version } });
      return mostrarTextoLegal(ctx, texto.texto, 'vi:u');
    }
    await s.sesiones.guardar(idDe(ctx), { paso: 'contacto' });
    await ctx.reply(T.pedirContacto, { reply_markup: tecladoContacto() });
  });

  bot.callbackQuery('vi:u', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'vinculacion') return responder(ctx, T.generico);
    await s.sesiones.guardar(idDe(ctx), { paso: 'contacto', datos: { ...sesion.datos, ubicacion: true } });
    await ctx.reply(T.pedirContacto, { reply_markup: tecladoContacto() });
  });

  pasos.contacto.set('vinculacion', async (ctx, s2, sesion, contacto) => {
    if (sesion.paso !== 'contacto') return responder(ctx, T.generico);
    const r = await s2.identidad.solicitarVinculacion({
      telegramId: idDe(ctx), nombreCuenta: nombreCuentaDe(ctx), contacto: { viaBotonNativo: true, ...contacto },
      codigoAcceso: sesion.datos.codigo, rol: sesion.datos.rol, autorizacion: aceptacion(sesion.datos.version),
      consentimientoUbicacion: sesion.datos.ubicacion ? { acepta: true, versionTexto: sesion.datos.versionUbicacion } : undefined,
    });
    await s2.sesiones.terminar(idDe(ctx));
    await ctx.reply(r.ok ? T.hecho : r.mensaje, SIN_TECLADO);
  });

  // ---- Registro del cliente en un negocio ----
  bot.callbackQuery('cl:g', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'registro_cliente') return responder(ctx, T.generico);
    await s.sesiones.guardar(idDe(ctx), { paso: 'contacto' });
    await ctx.reply(T.pedirContacto, { reply_markup: tecladoContacto() });
  });

  pasos.contacto.set('registro_cliente', async (ctx, s2, sesion, contacto) => {
    if (sesion.paso !== 'contacto') return responder(ctx, T.generico);
    const r = await s2.pedidos.registrarCliente({
      telegramId: idDe(ctx), nombreCuenta: nombreCuentaDe(ctx), codigoAcceso: sesion.datos.codigo,
      autorizacion: aceptacion(sesion.datos.version), contacto: { viaBotonNativo: true, ...contacto },
    });
    await s2.sesiones.terminar(idDe(ctx));
    if (!r.ok) return void (await ctx.reply(r.mensaje, SIN_TECLADO));
    await ctx.reply('Quedaste registrado como cliente del negocio.', SIN_TECLADO);
    await responder(ctx, { texto: '¿Hacemos un pedido?', botones: [[{ texto: 'Hacer un pedido', accion: 'cP' }, ...botonMiniApp(r.valor.negocioId, 'cliente')]] });
  });

  // Texto escrito cuando se espera el botón de contacto: el servicio rechaza el número escrito a mano (AC-003).
  for (const flujo of ['registro_negocio', 'vinculacion', 'registro_cliente']) {
    const previo = pasos.texto.get(flujo);
    pasos.texto.set(flujo, async (ctx, s2, sesion, texto) => {
      if (sesion.paso === 'contacto') {
        return void (await ctx.reply('Comparte tu número con el botón de Telegram; no se acepta escrito a mano.', { reply_markup: tecladoContacto() }));
      }
      if (previo) return previo(ctx, s2, sesion, texto);
      await responder(ctx, T.generico);
    });
  }
}
