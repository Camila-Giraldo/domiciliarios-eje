/** Consultas de identidad y permisos compartidas por los módulos (contexto 3.2: el permiso se valida en el sistema). */
import { PrismaClient, Rol } from '@prisma/client';

type Cliente = Pick<PrismaClient, 'usuario' | 'vinculacionPersonal' | 'clienteNegocio'>;

export async function esDueno(prisma: Cliente, telegramId: string): Promise<boolean> {
  const u = await prisma.usuario.findUnique({ where: { telegramId } });
  return !!u?.esDuenoPlataforma;
}

/** Rol activo del usuario en el negocio, o null si no tiene vínculo activo. */
export async function rolEn(prisma: Cliente, telegramId: string, negocioId: string): Promise<Rol | null> {
  const v = await prisma.vinculacionPersonal.findFirst({
    where: { negocioId, estado: 'ACTIVA', usuario: { telegramId } },
  });
  return v?.rol ?? null;
}

export async function esPersonal(prisma: Cliente, telegramId: string, negocioId: string, roles: Rol[] = ['ADMIN', 'EMPLEADO']) {
  const rol = await rolEn(prisma, telegramId, negocioId);
  return rol !== null && roles.includes(rol);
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
  return v.map((x) => x.usuario.telegramId);
}
