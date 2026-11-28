/** Estado de la conversación guardado en PostgreSQL: el webhook corre en Vercel sin memoria entre llamadas. */
import { Prisma, PrismaClient } from '@prisma/client';
import { Reloj } from '../comunes/contrato';
import { MINUTO_MS } from '../comunes/util';

/** Una conversación sin actividad durante este tiempo se descarta (borradores incluidos). */
const VIGENCIA_MS = 30 * MINUTO_MS;

export interface Sesion {
  flujo: string | null;
  paso: string | null;
  datos: Record<string, any>;
  /** Negocio con el que la persona está trabajando (cliente de varios negocios o personal). */
  negocioId: string | null;
}

const VACIA: Sesion = { flujo: null, paso: null, datos: {}, negocioId: null };

export class SesionesBot {
  constructor(private readonly prisma: PrismaClient, private readonly reloj: Reloj) {}

  async leer(telegramId: string): Promise<Sesion> {
    const s = await this.prisma.sesionBot.findUnique({ where: { telegramId } });
    if (!s) return { ...VACIA, datos: {} };
    const vencida = this.reloj.ahora().getTime() - s.actualizadaEn.getTime() > VIGENCIA_MS;
    return {
      flujo: vencida ? null : s.flujo,
      paso: vencida ? null : s.paso,
      datos: vencida ? {} : ((s.datos as Record<string, any>) ?? {}),
      negocioId: s.negocioId,
    };
  }

  async guardar(telegramId: string, cambios: Partial<Sesion>): Promise<Sesion> {
    const actual = await this.leer(telegramId);
    const nueva = { ...actual, ...cambios };
    const datos = {
      flujo: nueva.flujo, paso: nueva.paso, datos: nueva.datos as Prisma.InputJsonValue, negocioId: nueva.negocioId, actualizadaEn: this.reloj.ahora(),
    };
    await this.prisma.sesionBot.upsert({ where: { telegramId }, update: datos, create: { telegramId, ...datos } });
    return nueva;
  }

  /** Termina el flujo y borra sus borradores; conserva el negocio elegido. */
  async terminar(telegramId: string): Promise<void> {
    await this.guardar(telegramId, { flujo: null, paso: null, datos: {} });
  }
}
