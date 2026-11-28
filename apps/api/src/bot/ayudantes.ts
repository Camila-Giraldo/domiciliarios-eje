/** Piezas comunes de los handlers: responder con plantillas, pedir confirmación y leer datos de Telegram. */
import { Context, InlineKeyboard, Keyboard } from 'grammy';
import { Rol } from '@prisma/client';
import { Resultado } from '../comunes/contrato';
import { teclado } from '../comunes/notificador-telegram';
import { Boton, MensajeBot, T } from './plantillas';
import { Servicios } from './servicios';

export type Ctx = Context;

export function idDe(ctx: Ctx): string {
  return String(ctx.from!.id);
}

export function nombreCuentaDe(ctx: Ctx): string {
  const f = ctx.from!;
  return [f.first_name, f.last_name].filter(Boolean).join(' ').trim() || f.username || 'Usuario';
}

export async function responder(ctx: Ctx, mensaje: MensajeBot | string): Promise<void> {
  const m = typeof mensaje === 'string' ? { texto: mensaje } : mensaje;
  await ctx.reply(m.texto, { reply_markup: teclado(m) });
}

export function botones(...filas: Boton[][]): Boton[][] {
  return filas.filter((f) => f.length);
}

/** Muestra el resultado de un servicio: el mensaje de rechazo tal como lo redacta el backend, o el texto de éxito. */
export async function informar<T>(ctx: Ctx, r: Resultado<T>, exito: string = T.hecho): Promise<boolean> {
  if (!r.ok) {
    await responder(ctx, r.mensaje);
    return false;
  }
  await responder(ctx, exito);
  return true;
}

/** Botones Sí / No para confirmar una acción: «Sí» repite la acción con el prefijo «!» (confirmada). */
export function pedirConfirmacion(ctx: Ctx, texto: string, accion: string): Promise<void> {
  return responder(ctx, { texto, botones: [[{ texto: T.si, accion: `!${accion}` }, { texto: T.no, accion: 'x' }]] });
}

export function tecladoContacto(): Keyboard {
  return new Keyboard().requestContact(T.botonContacto).resized().oneTime();
}

export function tecladoUbicacion(): Keyboard {
  return new Keyboard().requestLocation(T.botonUbicacion).resized().oneTime();
}

export const SIN_TECLADO = { reply_markup: { remove_keyboard: true as const } };

/** Botones de aceptación de un texto legal: el texto completo se envía en el mismo mensaje (lectura previa, RF-025). */
export async function mostrarTextoLegal(ctx: Ctx, texto: string, accionAceptar: string): Promise<void> {
  await ctx.reply(texto, {
    reply_markup: new InlineKeyboard().text(T.aceptar, accionAceptar).row().text(T.noAcepto, 'xa'),
  });
}

/** Teléfono tal como lo entrega el botón nativo de contacto, con el prefijo internacional. */
export function telefonoDe(numero: string): string {
  const limpio = numero.replace(/[^\d+]/g, '');
  return limpio.startsWith('+') ? limpio : `+${limpio}`;
}

/** Negocio del personal con el que trabaja la persona: el elegido en la sesión o el primero de sus vínculos. */
export async function negocioDelPersonal(s: Servicios, telegramId: string, roles: Rol[]): Promise<string | null> {
  const perfil = await s.perfil(telegramId);
  const vinculos = perfil.vinculos.filter((v) => roles.includes(v.rol));
  const sesion = await s.sesiones.leer(telegramId);
  return (vinculos.find((v) => v.negocioId === sesion.negocioId) ?? vinculos[0])?.negocioId ?? null;
}

/**
 * Botón que abre la Mini App en el negocio indicado (MINIAPP_URL, HTTPS). Sin la variable configurada no se ofrece,
 * así el bot sigue funcionando solo por chat. «modo» dice con qué papel se abre: quien es personal y también cliente
 * del mismo negocio pide como cliente desde «Hacer un pedido» y gestiona desde /catalogo. El backend valida el papel.
 */
export function botonMiniApp(negocioId: string, modo: 'cliente' | 'personal'): Boton[] {
  const base = process.env.MINIAPP_URL?.trim();
  if (!base || !base.startsWith('https://')) return [];
  const url = new URL(base);
  url.searchParams.set('negocio', negocioId);
  url.searchParams.set('modo', modo);
  return [{ texto: T.abrirMiniApp, accion: 'miniapp', miniApp: url.toString() }];
}

/** Texto que sigue al comando: «/tope 3» → «3». */
export function argumento(ctx: Ctx): string {
  return typeof ctx.match === 'string' ? ctx.match.trim() : '';
}

export const ESTADOS: Record<string, string> = {
  RECIBIDO: 'recibido',
  EN_PREPARACION: 'en preparación',
  LISTO_PARA_RECOGER: 'listo para recoger',
  RECOGIDO: 'recogido',
  EN_CAMINO: 'en camino',
  ENTREGADO: 'entregado',
  CON_NOVEDAD: 'con novedad',
  CANCELADO: 'cancelado',
  RECHAZADO: 'rechazado',
};


/** «08:00-20:00» → horario; «cerrado» → null; otro texto → undefined (formato inválido). */
export function leerHorario(texto: string): { apertura: string; cierre: string } | null | undefined {
  const t = texto.trim().toLowerCase();
  if (t === 'cerrado') return null;
  const m = t.match(/^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
  if (!m) return undefined;
  const dos = (h: string) => (h.length === 4 ? `0${h}` : h);
  return { apertura: dos(m[1]), cierre: dos(m[2]) };
}

export const NOMBRES_DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Día escrito por la persona («lun», «Lunes», «mié»…) → 0 a 6 (0 = domingo); undefined si no lo reconoce. */
function leerDia(texto: string): number | undefined {
  const t = texto.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 3);
  return ({ dom: 0, lun: 1, mar: 2, mie: 3, jue: 4, vie: 5, sab: 6 } as Record<string, number>)[t];
}

/**
 * Días de un comando de horario: «lun», «lun a vie», «lun-vie», «lun, mie y vie», «sab a lun» (cruza el domingo)
 * o «todos». Devuelve undefined si alguna parte no se entiende.
 */
export function leerDias(texto: string): number[] | undefined {
  const t = texto.trim().toLowerCase();
  if (['todos', 'todos los dias', 'todos los días', 'toda la semana'].includes(t)) return [1, 2, 3, 4, 5, 6, 0];
  const dias: number[] = [];
  for (const parte of t.split(/\s*(?:,|\by\b)\s*/).filter(Boolean)) {
    const rango = parte.match(/^(\S+)\s*(?:\ba\b|-)\s*(\S+)$/);
    if (rango) {
      const desde = leerDia(rango[1]);
      const hasta = leerDia(rango[2]);
      if (desde === undefined || hasta === undefined) return undefined;
      for (let d = desde; ; d = (d + 1) % 7) {
        dias.push(d);
        if (d === hasta) break;
      }
    } else {
      const dia = leerDia(parte);
      if (dia === undefined) return undefined;
      dias.push(dia);
    }
  }
  return dias.length ? [...new Set(dias)] : undefined;
}
