/**
 * /privacidad (SPEC-008, incremento 2): el titular ve sus datos y la copia de sus autorizaciones, radica consultas y
 * reclamos y completa los que le piden subsanar; el Responsable (administrador del negocio o dueño de la plataforma)
 * los tramita. Permisos, plazos y efectos los decide PrivacidadServicio.
 */
import { Bot } from 'grammy';
import { Ambito, ObjetoReclamo, ResumenTramite } from '../../modulos/privacidad/privacidad.contrato';
import { Ctx, SIN_TECLADO, idDe, informar, pedirConfirmacion, responder, tecladoContacto } from '../ayudantes';
import { Boton, T } from '../plantillas';
import { Pasos } from '../pasos';
import { Servicios } from '../servicios';

const OBJETOS: Record<string, { objeto: ObjetoReclamo; texto: string }> = {
  CN: { objeto: 'CORRECCION_NOMBRE', texto: 'Corregir mi nombre' },
  CT: { objeto: 'CORRECCION_TELEFONO', texto: 'Corregir mi teléfono' },
  SU: { objeto: 'SUPRESION', texto: 'Suprimir mis datos' },
  RE: { objeto: 'REVOCACION', texto: 'Revocar mi autorización' },
  RU: { objeto: 'REVOCACION_UBICACION', texto: 'Revocar el uso de mi ubicación' },
};

const NOMBRE_TIPO_AUT: Record<string, string> = {
  GENERAL_PLATAFORMA: 'Tratamiento de datos (plataforma)',
  TERMINOS_Y_TRANSMISION: 'Términos y transmisión',
  UBICACION_DOMICILIARIO: 'Uso de la ubicación',
  CLIENTE_NEGOCIO: 'Tratamiento de datos',
};

const NOMBRE_ESTADO: Record<string, string> = {
  REGISTRADO: 'registrado', EN_TRAMITE: 'en trámite', REQUIERE_SUBSANACION: 'debes completarlo', APROBADO_DIFERIDO: 'aprobado, se aplica al terminar tu pedido',
  RESUELTO: 'resuelto', RESPONDIDO: 'respondido', NEGADO: 'negado', DESISTIDO: 'desistido',
};

const fecha = (d: Date) => d.toISOString().slice(0, 16).replace('T', ' ');

/** «n:<negocioId>» o «p» (plataforma) ↔ ámbito del trámite. */
const ambitoDe = (codigo: string): Ambito => (codigo === 'p' ? { plataforma: true } : { negocioId: codigo.slice(2) });

export function registrarPrivacidad(bot: Bot, s: Servicios, pasos: Pasos): void {
  /** Ámbitos en los que la persona es titular: cada negocio donde es cliente y la plataforma si es o fue personal. */
  async function ambitosDe(id: string): Promise<Boton[][]> {
    const perfil = await s.perfil(id);
    const filas: Boton[][] = perfil.clienteDe.map((c) => [{ texto: `Con ${c.nombreComercial} (como cliente)`, accion: `n:${c.negocioId}` }]);
    const datos = await s.privacidad.consultarMisDatos(id);
    const esPersonal = datos.ok && (datos.valor.vinculos.length > 0 || datos.valor.autorizaciones.some((a) => a.tipo !== 'CLIENTE_NEGOCIO'));
    if (esPersonal) filas.push([{ texto: 'Con la plataforma (como personal o administrador)', accion: 'p' }]);
    return filas;
  }

  bot.command('privacidad', async (ctx) => {
    const id = idDe(ctx);
    await s.sesiones.terminar(id);
    const perfil = await s.perfil(id);
    const filas: Boton[][] = [
      [{ texto: 'Ver mis datos', accion: 'yD' }, { texto: 'Mis trámites', accion: 'yM' }],
      [{ texto: 'Hacer una consulta', accion: 'yQ' }, { texto: 'Hacer un reclamo', accion: 'yR' }],
    ];
    for (const v of perfil.vinculos.filter((x) => x.rol === 'ADMIN')) {
      filas.push([{ texto: `Trámites de ${v.nombreComercial}`, accion: `yL:n:${v.negocioId}` }]);
      filas.push([{ texto: `Registrar trámite recibido por correo (${v.nombreComercial})`, accion: `yE:${v.negocioId}` }]);
    }
    if (perfil.esDueno) filas.push([{ texto: 'Trámites de la plataforma', accion: 'yL:p' }]);
    await responder(ctx, {
      texto: 'Privacidad y tus datos personales. Consultar tus datos es gratis. Las consultas se responden en 10 días hábiles y los reclamos en 15.',
      botones: filas,
    });
  });

  // ---------- Titular: datos y copias ----------
  bot.callbackQuery('yD', async (ctx) => {
    const r = await s.privacidad.consultarMisDatos(idDe(ctx));
    if (!r.ok) return responder(ctx, r.mensaje);
    const v = r.valor;
    const partes = [
      `Nombre: ${v.nombreCuenta}`,
      `Teléfono: ${v.telefono ?? 'sin registrar'}`,
      ...(v.negociosCliente.length ? [`Cliente de: ${v.negociosCliente.map((c) => c.nombreComercial).join(', ')}`] : []),
      ...(v.vinculos.length ? [`Personal de: ${v.vinculos.map((x) => `${x.nombreComercial} (${x.rol.toLowerCase()}, ${x.estado.toLowerCase()})`).join(', ')}`] : []),
      ...(v.pedidos.length ? [`Pedidos: ${v.pedidos.map((p) => `${p.numero} ${p.negocio} ${fecha(p.fecha)}${p.direccion ? ` · ${p.direccion}` : ''}`).join('\n')}`] : []),
      ...(v.marcas.length ? [`Reclamo en trámite: ${v.marcas.map((m) => m.codigo).join(', ')}`] : []),
      'Autorizaciones aceptadas (toca una para recibir la copia exacta):',
    ];
    await responder(ctx, {
      texto: partes.join('\n'),
      botones: v.autorizaciones.map((a) => [{
        texto: `${NOMBRE_TIPO_AUT[a.tipo]}${a.negocio ? ` · ${a.negocio}` : ''} · ${a.version} · ${fecha(a.fechaAceptacion)}${a.revocada ? ' (revocada)' : ''}`,
        accion: `yC:${a.autorizacionId}`,
      }]),
    });
  });

  bot.callbackQuery(/^yC:(.+)$/, async (ctx) => {
    const r = await s.privacidad.copiaAutorizacion(idDe(ctx), ctx.match[1]);
    if (!r.ok) return responder(ctx, r.mensaje);
    await responder(ctx, `Copia de la autorización que aceptaste el ${fecha(r.valor.fechaAceptacion)} (versión ${r.valor.version}):\n\n${r.valor.texto}`);
  });

  // ---------- Titular: consulta o reclamo ----------
  async function elegirAmbito(ctx: Ctx, tipo: 'Q' | 'R') {
    const filas = await ambitosDe(idDe(ctx));
    if (!filas.length) return responder(ctx, 'No tenemos datos tuyos registrados.');
    if (filas.length === 1) return continuarConAmbito(ctx, tipo, filas[0][0].accion);
    await responder(ctx, { texto: '¿Ante quién es tu trámite?', botones: filas.map((f) => f.map((b) => ({ ...b, accion: `y${tipo}:${b.accion}` }))) });
  }

  async function continuarConAmbito(ctx: Ctx, tipo: 'Q' | 'R', ambito: string) {
    if (tipo === 'Q') {
      await s.sesiones.guardar(idDe(ctx), { flujo: 'privacidad', paso: 'descripcion', datos: { tipo: 'CONSULTA', ambito } });
      return responder(ctx, 'Escribe tu consulta sobre el uso de tus datos.');
    }
    await s.sesiones.guardar(idDe(ctx), { flujo: 'privacidad', paso: 'objeto', datos: { tipo: 'RECLAMO', ambito } });
    const opciones = Object.entries(OBJETOS).filter(([k]) => k !== 'RU' || ambito === 'p');
    await responder(ctx, { texto: '¿Qué quieres pedir?', botones: opciones.map(([k, o]) => [{ texto: o.texto, accion: `yO:${k}` }]) });
  }

  bot.callbackQuery('yQ', (ctx) => elegirAmbito(ctx, 'Q'));
  bot.callbackQuery('yR', (ctx) => elegirAmbito(ctx, 'R'));
  bot.callbackQuery(/^y([QR]):(p|n:.+)$/, (ctx) => continuarConAmbito(ctx, ctx.match[1] as 'Q' | 'R', ctx.match[2]));

  bot.callbackQuery(/^yO:(CN|CT|SU|RE|RU)$/, async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'privacidad' || sesion.paso !== 'objeto') return responder(ctx, T.generico);
    const clave = ctx.match[1];
    await s.sesiones.guardar(idDe(ctx), { paso: clave === 'CN' ? 'nombre' : 'descripcion', datos: { ...sesion.datos, objeto: OBJETOS[clave].objeto } });
    await responder(ctx, clave === 'CN' ? 'Escribe tu nombre correcto.' : 'Describe brevemente tu reclamo.');
  });

  async function radicar(ctx: Ctx, datos: Record<string, any>, contacto?: { telefono: string; telegramIdDelContacto: string }) {
    const r = await s.privacidad.radicar({
      titularTelegramId: idDe(ctx), ambito: ambitoDe(datos.ambito), tipo: datos.tipo, objeto: datos.objeto,
      descripcion: datos.descripcion, valorNuevo: datos.valorNuevo,
      contacto: contacto ? { viaBotonNativo: true, ...contacto } : undefined,
    });
    await s.sesiones.terminar(idDe(ctx));
    // Si se radicó, el servicio ya envió el acuse con el código («tramite_recibido»).
    if (!r.ok) await ctx.reply(r.mensaje, SIN_TECLADO);
    else if (contacto) await ctx.reply(T.hecho, SIN_TECLADO);
  }

  pasos.texto.set('privacidad', async (ctx, s2, sesion, texto) => {
    if (sesion.paso === 'nombre') {
      await s2.sesiones.guardar(idDe(ctx), { paso: 'descripcion', datos: { ...sesion.datos, valorNuevo: texto.trim() } });
      return responder(ctx, 'Describe brevemente tu reclamo.');
    }
    if (sesion.paso === 'descripcion') {
      const datos: Record<string, any> = { ...sesion.datos, descripcion: texto.trim() };
      if (datos.objeto === 'CORRECCION_TELEFONO') {
        // El teléfono nuevo es el último paso: pasa directo al servicio y no queda en la sesión (DEC-E115).
        await s2.sesiones.guardar(idDe(ctx), { paso: 'contacto', datos });
        return void (await ctx.reply('Comparte tu número nuevo con el botón «Compartir mi teléfono».', { reply_markup: tecladoContacto() }));
      }
      return radicar(ctx, datos);
    }
    if (sesion.paso === 'contacto') {
      return void (await ctx.reply('Comparte tu número con el botón de Telegram; no se acepta escrito a mano.', { reply_markup: tecladoContacto() }));
    }
    if (sesion.paso === 'subsanacion') {
      const r = await s2.privacidad.responderSubsanacion(idDe(ctx), sesion.datos.tramiteId, texto);
      await s2.sesiones.terminar(idDe(ctx));
      return void (await informar(ctx, r, 'Listo: tu reclamo volvió a estar en trámite.'));
    }
    await responder(ctx, T.generico);
  });

  pasos.contacto.set('privacidad', async (ctx, _s2, sesion, contacto) => {
    if (sesion.paso !== 'contacto') return responder(ctx, T.generico);
    await radicar(ctx, sesion.datos, contacto);
  });

  // ---------- Titular: sus trámites ----------
  bot.callbackQuery('yM', async (ctx) => {
    const lista = await s.privacidad.misTramites(idDe(ctx));
    if (!lista.length) return responder(ctx, 'No tienes trámites de datos personales.');
    for (const t of lista.slice(-10)) {
      await responder(ctx, {
        texto: `${t.codigo}: ${t.tipo === 'CONSULTA' ? 'consulta' : 'reclamo'} · ${NOMBRE_ESTADO[t.estado]} · fecha límite ${t.fechaLimite}`,
        botones: t.estado === 'REQUIERE_SUBSANACION' ? [[{ texto: 'Completar el reclamo', accion: `yS:${t.tramiteId}` }]] : [],
      });
    }
  });

  bot.callbackQuery(/^yS:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'privacidad', paso: 'subsanacion', datos: { tramiteId: ctx.match[1] } });
    await responder(ctx, 'Escribe la información que te pidieron para completar el reclamo.');
  });

  // ---------- Responsable: tramitar ----------
  const linea = (t: ResumenTramite) =>
    `${t.codigo} · ${t.tipo === 'CONSULTA' ? 'consulta' : 'reclamo'}${t.canal === 'CORREO' ? ' (por correo)' : ''} · ${NOMBRE_ESTADO[t.estado]} · fecha límite ${t.fechaLimite}${t.marcaActiva ? ' · reclamo en trámite' : ''}`;

  bot.callbackQuery(/^yL:(p|n:.+)$/, async (ctx) => {
    const r = await s.privacidad.listarTramites(idDe(ctx), ambitoDe(ctx.match[1]));
    if (!r.ok) return responder(ctx, r.mensaje);
    if (!r.valor.length) return responder(ctx, 'No hay trámites de datos personales.');
    for (const t of r.valor.slice(-15)) await responder(ctx, { texto: linea(t), botones: [[{ texto: 'Ver', accion: `yV:${t.tramiteId}` }]] });
  });

  bot.callbackQuery(/^yV:(.+)$/, async (ctx) => {
    const r = await s.privacidad.verTramite(idDe(ctx), ctx.match[1]);
    if (!r.ok) return responder(ctx, r.mensaje);
    const { tramite: t, titular } = r.valor;
    const partes = [linea(t), `«${t.descripcion}»`, ...(t.valorNuevo ? [`Valor nuevo: ${t.valorNuevo}`] : [])];
    if (titular) {
      partes.push(`Titular: ${titular.nombreCuenta} · ${titular.telefono ?? 'sin teléfono'}`);
      if (titular.vinculos.length) partes.push(`Vínculos: ${titular.vinculos.map((v) => `${v.nombreComercial} (${v.rol.toLowerCase()})`).join(', ')}`);
    } else if (t.canal === 'CORREO') partes.push('Recibido por correo: responde al titular por ese medio.');
    const b: Boton[] = [];
    const id = t.tramiteId;
    if (t.tipo === 'RECLAMO' && t.estado === 'EN_TRAMITE') b.push({ texto: 'Aprobar', accion: `yAp:${id}` }, { texto: 'Negar', accion: `yNe:${id}` }, { texto: 'Pedir subsanación', accion: `ySu:${id}` });
    if (t.tipo === 'CONSULTA' && t.estado === 'REGISTRADO') b.push({ texto: 'Responder', accion: `yRe:${id}` });
    if (['REGISTRADO', 'EN_TRAMITE', 'REQUIERE_SUBSANACION'].includes(t.estado) && !t.prorrogado) b.push({ texto: 'Prórroga', accion: `yPr:${id}` });
    await responder(ctx, { texto: partes.join('\n'), botones: [b.slice(0, 2), b.slice(2)] });
  });

  bot.callbackQuery(/^(!?)yAp:(.+)$/, async (ctx) => {
    const r = await s.privacidad.aprobar(idDe(ctx), ctx.match[2], { confirmado: ctx.match[1] === '!' });
    if (!r.ok && r.error === 'CONFIRMACION_REQUERIDA') return pedirConfirmacion(ctx, r.mensaje, `yAp:${ctx.match[2]}`);
    if (!r.ok) return responder(ctx, r.mensaje);
    await responder(ctx, r.valor.estado === 'RESUELTO' ? 'Reclamo aprobado y aplicado; se avisó al titular.' : 'Reclamo aprobado: se aplicará cuando termine el pedido o servicio en curso.');
  });

  /** Acciones que piden un texto al Responsable: negar (motivo), prórroga (motivo), subsanación (motivo), responder consulta. */
  const PREGUNTAS: Record<string, string> = {
    Ne: 'Escribe el motivo por el que niegas el reclamo (lo verá el titular).',
    Pr: 'Escribe el motivo de la prórroga (lo verá el titular).',
    Su: 'Escribe qué le falta al reclamo (lo verá el titular).',
    Re: 'Escribe la respuesta a la consulta.',
  };
  bot.callbackQuery(/^y(Ne|Pr|Su|Re):(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'privacidad_responsable', paso: ctx.match[1], datos: { tramiteId: ctx.match[2] } });
    await responder(ctx, PREGUNTAS[ctx.match[1]]);
  });

  pasos.texto.set('privacidad_responsable', async (ctx, s2, sesion, texto) => {
    const id = sesion.datos.tramiteId;
    const actor = idDe(ctx);
    if (sesion.paso === 'Ne') {
      await s2.sesiones.guardar(actor, { paso: 'confirmar', datos: { ...sesion.datos, motivo: texto.trim() } });
      return pedirConfirmacion(ctx, `¿Confirmas negar el reclamo con el motivo «${texto.trim()}»?`, 'yNz');
    }
    await s2.sesiones.terminar(actor);
    if (sesion.paso === 'Pr') {
      const r = await s2.privacidad.solicitarProrroga(actor, id, texto);
      return void (await informar(ctx, r, r.ok ? `Prórroga registrada; nueva fecha límite ${r.valor.fechaLimite}. Se avisó al titular.` : undefined));
    }
    if (sesion.paso === 'Su') return void (await informar(ctx, await s2.privacidad.requerirSubsanacion(actor, id, texto), 'Se pidió al titular completar el reclamo.'));
    if (sesion.paso === 'Re') return void (await informar(ctx, await s2.privacidad.responderConsulta(actor, id, texto), 'Respuesta enviada al titular.'));
    await responder(ctx, T.generico);
  });

  bot.callbackQuery('!yNz', async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'privacidad_responsable' || !sesion.datos.motivo) return responder(ctx, T.generico);
    const r = await s.privacidad.negar(idDe(ctx), sesion.datos.tramiteId, sesion.datos.motivo, { confirmado: true });
    await s.sesiones.terminar(idDe(ctx));
    await informar(ctx, r, 'Reclamo negado; se avisó al titular con el motivo.');
  });

  // ---------- Administrador: trámite recibido por correo (RF-020) ----------
  bot.callbackQuery(/^yE:(.+)$/, async (ctx) => {
    await s.sesiones.guardar(idDe(ctx), { flujo: 'privacidad_correo', paso: 'nombre', datos: { negocioId: ctx.match[1] } });
    await responder(ctx, 'Escribe el nombre de la persona que envió el correo.');
  });

  pasos.texto.set('privacidad_correo', async (ctx, s2, sesion, texto) => {
    const actor = idDe(ctx);
    const d = sesion.datos;
    if (sesion.paso === 'nombre') {
      await s2.sesiones.guardar(actor, { paso: 'correo', datos: { ...d, nombre: texto.trim() } });
      return responder(ctx, 'Escribe el correo desde el que escribió.');
    }
    if (sesion.paso === 'correo') {
      await s2.sesiones.guardar(actor, { paso: 'tipo', datos: { ...d, correo: texto.trim() } });
      return responder(ctx, {
        texto: '¿Es una consulta o un reclamo?',
        botones: [[{ texto: 'Consulta', accion: 'yT:Q' }], ...Object.entries(OBJETOS).filter(([k]) => k !== 'RU').map(([k, o]) => [{ texto: `Reclamo: ${o.texto.toLowerCase()}`, accion: `yT:${k}` }])],
      });
    }
    if (sesion.paso === 'descripcion') {
      await s2.sesiones.guardar(actor, { paso: 'fecha', datos: { ...d, descripcion: texto.trim() } });
      return responder(ctx, '¿Qué día llegó el correo? Escríbelo así: AAAA-MM-DD.');
    }
    if (sesion.paso === 'fecha') {
      const r = await s2.privacidad.registrarPorCorreo(actor, d.negocioId, {
        nombre: d.nombre, correo: d.correo, tipo: d.tipo, objeto: d.objeto, descripcion: d.descripcion, fechaRecibo: texto.trim(),
      });
      if (r.ok) await s2.sesiones.terminar(actor);
      return void (await informar(ctx, r, r.ok ? `Trámite ${r.valor.codigo} registrado. Fecha límite de respuesta: ${r.valor.fechaLimite}. Responde a la persona por correo.` : undefined));
    }
    await responder(ctx, T.generico);
  });

  bot.callbackQuery(/^yT:(Q|CN|CT|SU|RE)$/, async (ctx) => {
    const sesion = await s.sesiones.leer(idDe(ctx));
    if (sesion.flujo !== 'privacidad_correo' || sesion.paso !== 'tipo') return responder(ctx, T.generico);
    const clave = ctx.match[1];
    const datos = clave === 'Q' ? { tipo: 'CONSULTA' } : { tipo: 'RECLAMO', objeto: OBJETOS[clave].objeto };
    await s.sesiones.guardar(idDe(ctx), { paso: 'descripcion', datos: { ...sesion.datos, ...datos } });
    await responder(ctx, 'Copia el contenido del correo (la consulta o el reclamo).');
  });
}
