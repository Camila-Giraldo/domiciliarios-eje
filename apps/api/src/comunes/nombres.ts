/** Nombre visible de quien hizo algo (trazabilidad, historial y recorridos). Nunca devuelve el ID de Telegram. */
import { PrismaClient } from '@prisma/client';

export const NOMBRE_DUENO = 'Dueño de la plataforma';
export const NOMBRE_SUPRIMIDO = 'Titular suprimido';

/** Nombres de varias cuentas a la vez; el dueño de la plataforma aparece como tal (SPEC-007 CL-003). */
export async function nombresDe(prisma: Pick<PrismaClient, 'usuario'>, telegramIds: (string | null | undefined)[]): Promise<Map<string, string>> {
  const ids = [...new Set(telegramIds.filter((x): x is string => !!x))];
  const usuarios = ids.length ? await prisma.usuario.findMany({ where: { telegramId: { in: ids } } }) : [];
  const nombres = new Map<string, string>();
  for (const u of usuarios) nombres.set(u.telegramId, u.esDuenoPlataforma ? NOMBRE_DUENO : u.nombreCuenta);
  for (const id of ids) if (!nombres.has(id)) nombres.set(id, NOMBRE_SUPRIMIDO);
  return nombres;
}
