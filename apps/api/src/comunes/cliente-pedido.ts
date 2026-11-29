/** A qué cliente del bot se le avisa de un pedido (SPEC-009 RF-006, DEC-E93, DEC-E120). */
import { PrismaClient } from '@prisma/client';

type Cliente = Pick<PrismaClient, 'clienteNegocio' | 'usuario'>;

/**
 * El cliente del pedido si lo hizo por el bot; en un pedido del negocio, el cliente del bot de ese negocio cuyo teléfono
 * verificado coincide con el del pedido (solo recibe avisos y el mapa, no lo maneja como suyo). Sin coincidencia, nadie.
 */
export async function clienteParaAvisos(
  prisma: Cliente,
  p: { negocioId: string; clienteTelegramId: string | null; telefonoContacto: string | null },
): Promise<string | null> {
  if (p.clienteTelegramId) return p.clienteTelegramId;
  if (!p.telefonoContacto) return null;
  const cliente = await prisma.clienteNegocio.findFirst({ where: { negocioId: p.negocioId, telefonoVerificado: p.telefonoContacto } });
  if (!cliente) return null;
  return (await prisma.usuario.findUnique({ where: { id: cliente.usuarioId } }))?.telegramId ?? null;
}

/** Teléfono escrito por el personal en formato internacional: «300 000 0099» → «+573000000099». null si no es válido. */
export function telefonoInternacional(texto: string | undefined | null): string | null {
  const limpio = (texto ?? '').trim();
  const digitos = limpio.replace(/\D/g, '');
  if (limpio.startsWith('+')) return digitos.length >= 10 && digitos.length <= 15 ? `+${digitos}` : null;
  if (digitos.length === 10 && digitos.startsWith('3')) return `+57${digitos}`;
  if (digitos.length === 12 && digitos.startsWith('57')) return `+${digitos}`;
  return null;
}
