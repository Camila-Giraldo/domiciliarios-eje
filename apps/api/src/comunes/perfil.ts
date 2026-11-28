/** Perfil de una cuenta de Telegram: qué papeles tiene y en qué negocios (para el menú del bot y la Mini App). */
import { PrismaClient, Rol } from '@prisma/client';

export interface Perfil {
  esDueno: boolean;
  vinculos: { negocioId: string; nombreComercial: string; rol: Rol; disponible: boolean }[];
  clienteDe: { negocioId: string; nombreComercial: string }[];
}

export async function perfilDe(prisma: PrismaClient, telegramId: string): Promise<Perfil> {
  const usuario = await prisma.usuario.findUnique({ where: { telegramId } });
  if (!usuario) return { esDueno: false, vinculos: [], clienteDe: [] };
  const vinculos = await prisma.vinculacionPersonal.findMany({
    where: { usuarioId: usuario.id, estado: 'ACTIVA' }, include: { negocio: true }, orderBy: { negocio: { nombreComercial: 'asc' } },
  });
  const clientes = await prisma.clienteNegocio.findMany({ where: { usuarioId: usuario.id } });
  const negocios = await prisma.negocio.findMany({ where: { id: { in: clientes.map((c) => c.negocioId) } }, orderBy: { nombreComercial: 'asc' } });
  return {
    esDueno: usuario.esDuenoPlataforma,
    vinculos: vinculos.map((v) => ({ negocioId: v.negocioId, nombreComercial: v.negocio.nombreComercial, rol: v.rol, disponible: v.disponible })),
    clienteDe: negocios.map((n) => ({ negocioId: n.id, nombreComercial: n.nombreComercial })),
  };
}

/**
 * Marca como dueño de la plataforma la cuenta configurada en DUENO_TELEGRAM_ID (arranque del sistema).
 * Solo crea o actualiza esa cuenta; ninguna otra puede volverse dueña desde el bot.
 */
export async function asegurarDueno(prisma: PrismaClient, telegramId: string, nombreCuenta: string): Promise<void> {
  const dueno = process.env.DUENO_TELEGRAM_ID?.trim();
  if (!dueno || dueno !== telegramId) return;
  await prisma.usuario.upsert({
    where: { telegramId }, update: { esDuenoPlataforma: true }, create: { telegramId, nombreCuenta, esDuenoPlataforma: true },
  });
}
