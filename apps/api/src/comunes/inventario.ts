/**
 * Inventario por producto (SPEC-003 v1.3 BR-011, SPEC-004 v1.4 RF-020 y RF-021, SPEC-006 v1.5 RF-063, SPEC-009 v1.3 BR-010).
 * Las unidades se apartan con un UPDATE condicional (disponibles >= cantidad) dentro de la transacción del pedido, así dos
 * pedidos no pueden apartar la misma última unidad (DEC-E64, ADR-009). Cada pedido cambia su inventario una sola vez.
 */
import { Prisma, PrismaClient } from '@prisma/client';

type Tx = Prisma.TransactionClient;

/** Unidades que no alcanzaron: se informa al cliente o al personal cuántas quedan. */
export class InventarioInsuficiente extends Error {
  constructor(readonly nombre: string, readonly quedan: number) {
    super(`Solo ${quedan === 1 ? 'queda 1' : `quedan ${quedan}`} de ${nombre}.`);
  }
}

/** Suma las cantidades por producto (el carrito puede repetir un producto en varias líneas). */
export function porProducto(lineas: { productoId: string | null; cantidad: number }[]): Map<string, number> {
  const total = new Map<string, number>();
  for (const l of lineas) if (l.productoId) total.set(l.productoId, (total.get(l.productoId) ?? 0) + l.cantidad);
  return total;
}

/** Revisa sin apartar si alcanzan las unidades (cotización y validación del carrito, TC-224). */
export async function revisarDisponibles(db: PrismaClient | Tx, negocioId: string, lineas: { productoId: string | null; cantidad: number }[]): Promise<InventarioInsuficiente | null> {
  for (const [productoId, cantidad] of porProducto(lineas)) {
    const p = await db.producto.findFirst({ where: { id: productoId, negocioId } });
    if (p && p.cantidadDisponible < cantidad) return new InventarioInsuficiente(p.nombre, p.cantidadDisponible);
  }
  return null;
}

/**
 * Aparta las unidades dentro de la transacción del pedido; si alguna no alcanza lanza InventarioInsuficiente para que la
 * transacción se deshaga entera (todo o nada, TC-228).
 */
export async function apartar(tx: Tx, negocioId: string, lineas: { productoId: string | null; cantidad: number }[]): Promise<void> {
  for (const [productoId, cantidad] of porProducto(lineas)) {
    const r = await tx.producto.updateMany({
      where: { id: productoId, negocioId, cantidadDisponible: { gte: cantidad } },
      data: { cantidadDisponible: { decrement: cantidad }, cantidadApartada: { increment: cantidad } },
    });
    if (!r.count) {
      const p = await tx.producto.findUnique({ where: { id: productoId } });
      throw new InventarioInsuficiente(p?.nombre ?? 'un producto', p?.cantidadDisponible ?? 0);
    }
  }
}

/**
 * Cierra el inventario de un pedido que tenía unidades apartadas: «descontar» al entregarse o terminar con novedad;
 * «devolver» al rechazarse o cancelarse. Los pedidos anteriores al inventario (NINGUNO) no cambian nada.
 */
export async function cerrarInventario(db: PrismaClient | Tx, pedidoId: string, accion: 'descontar' | 'devolver'): Promise<void> {
  const paso = async (tx: Tx) => {
    const marcado = await tx.pedido.updateMany({
      where: { id: pedidoId, inventario: 'APARTADO' }, data: { inventario: accion === 'descontar' ? 'DESCONTADO' : 'DEVUELTO' },
    });
    if (!marcado.count) return;
    const detalles = await tx.detallePedido.findMany({ where: { pedidoId, productoId: { not: null } } });
    for (const [productoId, cantidad] of porProducto(detalles)) {
      await tx.producto.update({
        where: { id: productoId },
        data: accion === 'descontar'
          ? { cantidadApartada: { decrement: cantidad } }
          : { cantidadApartada: { decrement: cantidad }, cantidadDisponible: { increment: cantidad } },
      });
    }
  };
  if ('$transaction' in db) await (db as PrismaClient).$transaction(paso);
  else await paso(db as Tx);
}
