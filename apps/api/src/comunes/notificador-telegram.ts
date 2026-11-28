/** Puerto Notificador sobre la Bot API de Telegram: cada aviso sale de una plantilla fija. */
import { Api, InlineKeyboard } from 'grammy';
import { Notificador, Registro } from './contrato';
import { MensajeBot, aviso } from '../bot/plantillas';

export function teclado(mensaje: MensajeBot): InlineKeyboard | undefined {
  if (!mensaje.botones?.length) return undefined;
  const k = new InlineKeyboard();
  mensaje.botones.forEach((fila, i) => {
    fila.forEach((b) => (b.miniApp ? k.webApp(b.texto, b.miniApp) : k.text(b.texto, b.accion)));
    if (i < mensaje.botones!.length - 1) k.row();
  });
  return k;
}

export class NotificadorTelegram implements Notificador {
  constructor(private readonly api: Api, private readonly registro: Registro) {}

  async enviar(telegramId: string, plantilla: string, datos: Record<string, string> = {}): Promise<void> {
    const mensaje = aviso(plantilla, datos);
    if (!mensaje) {
      this.registro.error('plantilla de aviso desconocida', { plantilla });
      return;
    }
    try {
      await this.api.sendMessage(telegramId, mensaje.texto, { reply_markup: teclado(mensaje) });
    } catch (e) {
      // Un aviso que no llega (p. ej. la persona bloqueó el bot) no deshace la operación ya confirmada.
      this.registro.error('no se pudo enviar el aviso', { plantilla, causa: (e as Error).message });
    }
  }
}
