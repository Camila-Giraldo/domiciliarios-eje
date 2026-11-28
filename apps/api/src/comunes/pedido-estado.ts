/** Cambios de estado del pedido compartidos por pedidos, despacho y seguimiento (DEC-E64: UPDATE condicional). */
import { EstadoPedido, Prisma, PrismaClient } from '@prisma/client';

type Tx = Prisma.TransactionClient;

/** Estados en los que el pedido ya terminó: nadie más ve los datos del cliente (SPEC-005 RF-010). */
export const ESTADOS_FINALES: EstadoPedido[] = ['ENTREGADO', 'CON_NOVEDAD', 'CANCELADO', 'RECHAZADO'];

/** Número corto del pedido para los avisos (los 6 primeros caracteres del identificador). */
export function numeroPedido(pedidoId: string): string {
  return pedidoId.slice(0, 6).toUpperCase();
}

/** Toma un candado de la transacción para serializar operaciones sobre la misma clave. */
export async function bloquear(tx: Tx, clave: string): Promise<void> {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${clave}))::text AS bloqueo`;
}

/**
 * Cambia el estado solo si el pedido sigue en uno de los permitidos y deja la trazabilidad con el responsable.
 * Devuelve false si otro cambio llegó primero.
 */
export async function cambiarEstadoPedido(
  db: PrismaClient | Tx,
  pedidoId: string,
  desde: EstadoPedido[],
  hacia: EstadoPedido,
  actorTelegramId: string,
  ahora: Date,
  extra: Prisma.PedidoUpdateManyMutationInput & { motivo?: string } = {},
): Promise<boolean> {
  const { motivo, ...datos } = extra;
  const paso = async (tx: Tx) => {
    const actual = await tx.pedido.findUniqueOrThrow({ where: { id: pedidoId } });
    const r = await tx.pedido.updateMany({ where: { id: pedidoId, estado: { in: desde } }, data: { estado: hacia, ...datos } });
    if (!r.count) return false;
    await tx.trazabilidadEstadoPedido.create({
      data: { pedidoId, estadoAnterior: actual.estado, estadoNuevo: hacia, actorTelegramId, motivo: motivo ?? null, fechaHora: ahora },
    });
    return true;
  };
  return '$transaction' in db ? (db as PrismaClient).$transaction(paso) : paso(db as Tx);
}
