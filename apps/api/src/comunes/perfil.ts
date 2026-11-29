/** Perfil de una cuenta de Telegram: qué papeles tiene y en qué negocios (para el menú del bot y la Mini App). */
import { PrismaClient, Rol } from '@prisma/client';
import { PRIORIDAD_ROL } from './acceso';

export interface Perfil {
  usuarioId: string | null;
  esDueno: boolean;
  vinculos: { negocioId: string; nombreComercial: string; rol: Rol; disponible: boolean }[];
  clienteDe: { negocioId: string; nombreComercial: string }[];
}

export async function perfilDe(prisma: PrismaClient, telegramId: string): Promise<Perfil> {
  const usuario = await prisma.usuario.findUnique({ where: { telegramId } });
  if (!usuario) return { usuarioId: null, esDueno: false, vinculos: [], clienteDe: [] };
  const vinculos = await prisma.vinculacionPersonal.findMany({
    where: { usuarioId: usuario.id, estado: 'ACTIVA' }, include: { negocio: true }, orderBy: { negocio: { nombreComercial: 'asc' } },
  });
  const clientes = await prisma.clienteNegocio.findMany({ where: { usuarioId: usuario.id } });
  const negocios = await prisma.negocio.findMany({ where: { id: { in: clientes.map((c) => c.negocioId) } }, orderBy: { nombreComercial: 'asc' } });
  return {
    usuarioId: usuario.id,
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

/** Papeles suspendidos de la cuenta (SPEC-001 BR-017): el bot avisa que su acceso está suspendido. */
export async function suspendidosDe(prisma: PrismaClient, telegramId: string): Promise<{ negocioId: string; rol: Rol }[]> {
  const v = await prisma.vinculacionPersonal.findMany({ where: { estado: 'SUSPENDIDA', usuario: { telegramId } } });
  return v.map((x) => ({ negocioId: x.negocioId, rol: x.rol }));
}

export type RolSesion = 'ADMIN' | 'EMPLEADO' | 'DOMICILIARIO' | 'CLIENTE';

/** Negocios y papeles con los que la persona puede abrir la Mini App (el papel de personal va antes que el de cliente). */
export function contextosDe(perfil: Perfil): { negocioId: string; rol: RolSesion }[] {
  const vistos = new Set<string>();
  const contextos: { negocioId: string; rol: RolSesion }[] = [];
  // Con varios papeles en el mismo negocio se usa el de más permisos (ADMIN, EMPLEADO, DOMICILIARIO).
  const ordenados = [...perfil.vinculos].sort((a, b) => PRIORIDAD_ROL.indexOf(a.rol) - PRIORIDAD_ROL.indexOf(b.rol));
  for (const v of ordenados) {
    if (!vistos.has(v.negocioId)) contextos.push({ negocioId: v.negocioId, rol: v.rol });
    vistos.add(v.negocioId);
  }
  for (const c of perfil.clienteDe) {
    if (!vistos.has(c.negocioId)) contextos.push({ negocioId: c.negocioId, rol: 'CLIENTE' });
    vistos.add(c.negocioId);
  }
  return contextos;
}
