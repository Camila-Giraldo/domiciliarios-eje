/** Puerto UbicacionesChat sobre la Bot API (ADR-005): un pin que se mueve en cada chat autorizado. */
import { Api } from 'grammy';
import { UbicacionesChat } from '../modulos/seguimiento/seguimiento.contrato';

/** Máximo documentado sin ser indefinido (24 h): cubre cualquier entrega (ADR-005). */
const DURACION_S = 86400;

export class UbicacionesTelegram implements UbicacionesChat {
  constructor(private readonly api: Api) {}

  async iniciar(chatTelegramId: string, lat: number, lng: number): Promise<number | null> {
    const m = await this.api.sendLocation(chatTelegramId, lat, lng, { live_period: DURACION_S });
    return m.message_id;
  }

  async actualizar(chatTelegramId: string, messageId: number, lat: number, lng: number): Promise<void> {
    await this.api.editMessageLiveLocation(chatTelegramId, messageId, lat, lng);
  }

  async detener(chatTelegramId: string, messageId: number): Promise<void> {
    await this.api.stopMessageLiveLocation(chatTelegramId, messageId);
  }
}
