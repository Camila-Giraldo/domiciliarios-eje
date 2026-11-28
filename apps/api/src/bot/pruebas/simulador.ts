/**
 * Simulador de Telegram para las pruebas del bot (B2): construye updates sintéticos y captura cada llamada a la Bot API
 * sin salir a la red. Solo datos sintéticos.
 */
import { Bot } from 'grammy';
import { PrismaClient } from '@prisma/client';
import { RegistroEspia, RelojFijo } from '../../modulos/identidad/pruebas/apoyo';
import { armarDependencias } from '../../http/aplicacion';
import { Dependencias } from '../../http/controladores';

export const ENTORNO_PRUEBA = {
  tokenBot: '123456:TOKEN-DE-PRUEBA',
  secretoWebhook: 'secreto-webhook-prueba',
  secretoCron: 'secreto-cron-prueba',
  secretoJwt: 'secreto-jwt-prueba',
};

export const BOT_INFO = {
  id: 123456, is_bot: true as const, first_name: 'Domiciliarios Eje', username: 'DomiciliariosEjeBot',
  can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false,
  can_connect_to_business: false, has_main_web_app: false, has_topics_enabled: false, allows_users_to_create_topics: false,
};

export interface Llamada {
  metodo: string;
  datos: Record<string, any>;
}

export class Simulador {
  readonly llamadas: Llamada[] = [];
  readonly deps: Dependencias;
  readonly registro = new RegistroEspia();
  readonly reloj: RelojFijo;
  private siguienteId = 1000;
  private siguienteUpdate = 1;

  constructor(prisma: PrismaClient, momento = '2026-12-01T10:00:00-05:00') {
    this.reloj = new RelojFijo(new Date(momento));
    this.deps = armarDependencias({ prisma, reloj: this.reloj, registro: this.registro, entorno: ENTORNO_PRUEBA, bot: { botInfo: BOT_INFO as never } });
    this.deps.bot.api.config.use(async (_prev, metodo, datos) => {
      this.llamadas.push({ metodo, datos: datos as Record<string, any> });
      const chat = { id: Number((datos as any).chat_id ?? 0), type: 'private' };
      const resultado = metodo === 'sendMessage'
        ? { message_id: this.siguienteId++, date: 0, chat, text: (datos as any).text }
        : metodo === 'getFile'
          ? { file_id: (datos as any).file_id, file_unique_id: 'u1', file_path: `photos/${(datos as any).file_id}.jpg` }
          : metodo === 'sendLocation'
            ? { message_id: this.siguienteId++, date: 0, chat, location: { latitude: (datos as any).latitude, longitude: (datos as any).longitude } }
          : metodo === 'sendPhoto'
            ? {
              message_id: this.siguienteId++, date: 0, chat, caption: (datos as any).caption,
              photo: [{ file_id: 'foto-subida-chica', file_unique_id: 'c', width: 90, height: 90 }, { file_id: 'foto-subida', file_unique_id: 'g', width: 1280, height: 960 }],
            }
            : true;
      return { ok: true, result: resultado } as never;
    });
  }

  get bot(): Bot {
    return this.deps.bot;
  }

  private usuario(id: string, nombre = `Persona ${id}`) {
    return { id: Number(id), is_bot: false, first_name: nombre };
  }

  private mensaje(id: string, extra: Record<string, unknown>, nombre?: string) {
    return {
      message_id: this.siguienteId++, date: Math.floor(this.reloj.ahora().getTime() / 1000),
      chat: { id: Number(id), type: 'private', first_name: nombre ?? `Persona ${id}` }, from: this.usuario(id, nombre), ...extra,
    };
  }

  async update(cuerpo: Record<string, unknown>): Promise<void> {
    await this.bot.handleUpdate({ update_id: this.siguienteUpdate++, ...cuerpo } as never);
  }

  async texto(id: string, texto: string, nombre?: string): Promise<void> {
    const entidades = texto.startsWith('/') ? [{ type: 'bot_command', offset: 0, length: texto.split(' ')[0].length }] : undefined;
    await this.update({ message: this.mensaje(id, { text: texto, entities: entidades }, nombre) });
  }

  async boton(id: string, accion: string): Promise<void> {
    await this.update({
      callback_query: { id: String(this.siguienteId++), from: this.usuario(id), chat_instance: 'c', data: accion, message: this.mensaje(id, { text: '…' }) },
    });
  }

  async contacto(id: string, telefono: string, deQuien = id, nombre?: string): Promise<void> {
    await this.update({ message: this.mensaje(id, { contact: { phone_number: telefono, first_name: 'Contacto', user_id: Number(deQuien) } }, nombre) });
  }

  async foto(id: string, fileId: string): Promise<void> {
    await this.update({
      message: this.mensaje(id, { photo: [{ file_id: `${fileId}-chica`, file_unique_id: 'a', width: 90, height: 90 }, { file_id: fileId, file_unique_id: 'b', width: 800, height: 800 }] }),
    });
  }

  /** Actualización de una ubicación en tiempo real: Telegram la entrega como mensaje editado. */
  async ubicacionEditada(id: string, lat: number, lng: number): Promise<void> {
    await this.update({ edited_message: { ...this.mensaje(id, { location: { latitude: lat, longitude: lng, live_period: 900 } }), edit_date: 1 } });
  }

  /** Llamadas a la Bot API con ese método (p. ej. «sendLocation»), en orden. */
  metodo(nombre: string): Record<string, any>[] {
    return this.llamadas.filter((l) => l.metodo === nombre).map((l) => l.datos);
  }

  async ubicacion(id: string, lat: number, lng: number, enVivo = false): Promise<void> {
    await this.update({ message: this.mensaje(id, { location: { latitude: lat, longitude: lng, ...(enVivo ? { live_period: 900 } : {}) } }) });
  }

  /** Mensajes enviados a un chat, en orden. */
  enviados(id: string): { texto: string; acciones: string[] }[] {
    return this.llamadas
      .filter((l) => l.metodo === 'sendMessage' && String(l.datos.chat_id) === id)
      .map((l) => ({
        texto: String(l.datos.text),
        acciones: (l.datos.reply_markup?.inline_keyboard ?? []).flat().map((b: { callback_data: string }) => b.callback_data),
      }));
  }

  ultimo(id: string): { texto: string; acciones: string[] } {
    const lista = this.enviados(id);
    if (!lista.length) throw new Error(`No se envió nada al chat ${id}`);
    return lista[lista.length - 1];
  }

  /** Primera acción de los mensajes a ese chat que empieza con el prefijo (p. ej. «pC:»). */
  accion(id: string, prefijo: string): string {
    const todas = this.enviados(id).flatMap((m) => m.acciones).filter((a) => a.startsWith(prefijo));
    if (!todas.length) throw new Error(`No hay botón ${prefijo} para ${id}`);
    return todas[todas.length - 1];
  }

  /** Toca un botón y, si el bot pide confirmación, toca «Sí». */
  async botonConfirmado(id: string, accion: string): Promise<void> {
    await this.boton(id, accion);
    const ultimo = this.ultimo(id);
    if (ultimo.acciones.includes(`!${accion}`)) await this.boton(id, `!${accion}`);
  }

  limpiar(): void {
    this.llamadas.length = 0;
  }
}
