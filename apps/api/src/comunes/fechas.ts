/**
 * Fechas de plazos legales en Colombia (SPEC-008 BR-007, BR-009, DEC-E104): días hábiles de lunes a viernes sin los
 * festivos de la lista de la plataforma. El día de recibo no cuenta. Todas las fechas son AAAA-MM-DD en hora de Colombia.
 */
import { PrismaClient, Prisma } from '@prisma/client';
import { enColombia } from './util';

type Db = PrismaClient | Prisma.TransactionClient;

const aFecha = (texto: string) => new Date(`${texto}T12:00:00Z`);
const aTexto = (d: Date) => d.toISOString().slice(0, 10);

/** Fecha de hoy (AAAA-MM-DD) en Colombia. */
export function hoyEnColombia(momento: Date): string {
  return enColombia(momento).fecha;
}

/** Suma n días hábiles a una fecha, sin contarla, saltando sábados, domingos y festivos de la lista. */
export async function sumarDiasHabiles(db: Db, desde: string, dias: number): Promise<string> {
  const festivos = new Set((await db.festivo.findMany({ select: { fecha: true } })).map((f) => f.fecha));
  const d = aFecha(desde);
  let contados = 0;
  while (contados < dias) {
    d.setUTCDate(d.getUTCDate() + 1);
    const semana = d.getUTCDay();
    if (semana !== 0 && semana !== 6 && !festivos.has(aTexto(d))) contados++;
  }
  return aTexto(d);
}

/** Suma meses calendario (2026-12-01 + 2 = 2027-02-01); si el día no existe, queda en el último del mes. */
export function sumarMeses(desde: string, meses: number): string {
  const [a, m, dia] = desde.split('-').map(Number);
  const destino = new Date(Date.UTC(a, m - 1 + meses, 1, 12));
  const ultimo = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0, 12)).getUTCDate();
  destino.setUTCDate(Math.min(dia, ultimo));
  return aTexto(destino);
}

export function sumarAnios(desde: string, anios: number): string {
  return sumarMeses(desde, anios * 12);
}

/** Instante de una fecha de recibo (mediodía de Colombia), para trámites recibidos por correo. */
export function instanteDe(fecha: string): Date {
  return new Date(`${fecha}T12:00:00-05:00`);
}
