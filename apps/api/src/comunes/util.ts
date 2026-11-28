/** Utilidades compartidas por los módulos. */
import { randomBytes } from 'crypto';
import { Resultado } from './contrato';

export function ok<T>(valor: T): Resultado<T> {
  return { ok: true, valor };
}

export function okVacio(): Resultado {
  return { ok: true, valor: undefined };
}

export function fallo(error: string, mensaje: string): { ok: false; error: string; mensaje: string } {
  return { ok: false, error, mensaje };
}

/** Normaliza nombres para comparar duplicados: minúsculas, sin puntuación ni espacios repetidos. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFC')
    .toLowerCase()
    .replace(/[.,;:!¡?¿'"()\-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function vacio(texto: string | undefined | null): boolean {
  return !texto || texto.trim().length === 0;
}

/** Código corto para accesos (enlace, QR y código). */
export function generarCodigo(prefijo: string): string {
  return `${prefijo}-${randomBytes(5).toString('hex').toUpperCase()}`;
}

export function enlaceBot(codigo: string): string {
  const bot = process.env.TELEGRAM_BOT_USUARIO || 'DomiciliariosEjeBot';
  return `https://t.me/${bot}?start=${codigo}`;
}

export const HORA_MS = 3_600_000;
export const MINUTO_MS = 60_000;

/** Fecha y hora de un instante en Colombia (UTC-5, sin horario de verano). */
export function enColombia(momento: Date): { fecha: string; hora: string; diaSemana: number; minutos: number } {
  const local = new Date(momento.getTime() - 5 * HORA_MS);
  const fecha = local.toISOString().slice(0, 10);
  const hora = local.toISOString().slice(11, 16);
  return { fecha, hora, diaSemana: local.getUTCDay(), minutos: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

export function minutosDe(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function formatoPesos(valor: number): string {
  return '$' + valor.toLocaleString('es-CO').replace(/,/g, '.');
}
