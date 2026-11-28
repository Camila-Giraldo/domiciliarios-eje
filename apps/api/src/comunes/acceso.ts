/** Consultas de identidad y permisos compartidas por los módulos (contexto 3.2: el permiso se valida en el sistema). */
import { PrismaClient, Rol } from '@prisma/client';

type Cliente = Pick<PrismaClient, 'usuario' | 'vinculacionPersonal' | 'clienteNegocio'>;

export async function esDueno(prisma: Cliente, telegramId: string): Promise<boolean> {
  const u = await prisma.usuario.findUnique({ where: { telegramId } });
  return !!u?.esDuenoPlataforma;
}

/** Prioridad cuando una cuenta tiene varios papeles en el mismo negocio (DEC-E03 lo permite). */
export const PRIORIDAD_ROL: Rol[] = ['ADMIN', 'EMPLEADO', 'DOMICILIARIO'];

/** Papeles activos del usuario en el negocio, del de más permisos al de menos. */
export async function rolesEn(prisma: Cliente, telegramId: string, negocioId: string): Promise<Rol[]> {
  const v = await prisma.vinculacionPersonal.findMany({ where: { negocioId, estado: 'ACTIVA', usuario: { telegramId } } });
  return PRIORIDAD_ROL.filter((rol) => v.some((x) => x.rol === rol));
}

/** Papel principal del usuario en el negocio (el de más permisos), o null si no tiene vínculo activo. */
export async function rolEn(prisma: Cliente, telegramId: string, negocioId: string): Promise<Rol | null> {
  return (await rolesEn(prisma, telegramId, negocioId))[0] ?? null;
}

/** true si la persona tiene alguno de esos papeles activos en el negocio. */
export async function esPersonal(prisma: Cliente, telegramId: string, negocioId: string, roles: Rol[] = ['ADMIN', 'EMPLEADO']) {
  return (await rolesEn(prisma, telegramId, negocioId)).some((rol) => roles.includes(rol));
}

export async function esClienteDe(prisma: Cliente, telegramId: string, negocioId: string): Promise<boolean> {
  const u = await prisma.usuario.findUnique({ where: { telegramId } });
  if (!u) return false;
  return !!(await prisma.clienteNegocio.findUnique({ where: { negocioId_usuarioId: { negocioId, usuarioId: u.id } } }));
}

/** Telegram ID del personal activo del negocio con los roles pedidos (para avisos). */
export async function personalDe(prisma: Cliente, negocioId: string, roles: Rol[]): Promise<string[]> {
  const v = await prisma.vinculacionPersonal.findMany({
    where: { negocioId, estado: 'ACTIVA', rol: { in: roles } },
    include: { usuario: true },
  });
  return [...new Set(v.map((x) => x.usuario.telegramId))];
}
