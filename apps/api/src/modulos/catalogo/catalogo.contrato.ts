/**
 * Contrato del módulo catalogo (SPEC-003 v1.2, incremento 1: REQ-005).
 * Escrito en S3; cada método lanza NoImplementado hasta que lo implementen los agentes B.
 */
import { PrismaClient } from '@prisma/client';
import { NoImplementado, Notificador, Registro, Resultado } from '../../comunes/contrato';

export const ErrorCatalogo = {
  SIN_PERMISO: 'SIN_PERMISO',
  NOMBRE_DUPLICADO: 'NOMBRE_DUPLICADO',
  PRECIO_INVALIDO: 'PRECIO_INVALIDO',
  DATO_OBLIGATORIO: 'DATO_OBLIGATORIO',
  CATEGORIA_CON_PRODUCTOS: 'CATEGORIA_CON_PRODUCTOS',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
} as const;

export type Canal = 'CHAT' | 'MINIAPP';
export type EstadoProducto = 'ACTIVO' | 'AGOTADO' | 'DESACTIVADO';

export interface ProductoNuevo {
  categoriaId: string;
  nombre: string;
  precio: number;
  descripcion?: string;
  imagenFileId?: string;
  imagenUrl?: string;
}

export interface CambiosProducto {
  nombre?: string;
  descripcion?: string;
  imagenFileId?: string;
  imagenUrl?: string;
  categoriaId?: string;
}

/** Respuesta en dos pasos: sin confirmar devuelve lo que se va a cambiar; confirmado lo aplica. */
export type PasoConfirmacion<T> = { requiereConfirmacion: true; resumen: T } | { requiereConfirmacion: false; aplicado: true };

export interface ProductoParaCliente {
  productoId: string;
  categoria: string;
  nombre: string;
  precio: number;
  descripcion?: string;
  /** false si está agotado: se ve, pero no se puede pedir. */
  disponible: boolean;
}

export class CatalogoServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly registro: Registro,
  ) {}

  /** RF-007, AC-008. */
  async crearCategoria(actorTelegramId: string, negocioId: string, nombre: string, canal: Canal): Promise<Resultado<{ categoriaId: string }>> {
    throw new NoImplementado('CatalogoServicio.crearCategoria');
  }

  /** RF-012, AC-014: solo categorías vacías. */
  async eliminarCategoria(actorTelegramId: string, negocioId: string, categoriaId: string, confirmado: boolean): Promise<Resultado> {
    throw new NoImplementado('CatalogoServicio.eliminarCategoria');
  }

  /** RF-001, RF-010, AC-001, AC-012, AC-015. */
  async registrarProducto(actorTelegramId: string, negocioId: string, producto: ProductoNuevo, canal: Canal): Promise<Resultado<{ productoId: string }>> {
    throw new NoImplementado('CatalogoServicio.registrarProducto');
  }

  /** RF-002, AC-002, AC-003. */
  async modificarPrecio(
    actorTelegramId: string,
    negocioId: string,
    productoId: string,
    precio: number,
    confirmado: boolean,
  ): Promise<Resultado<PasoConfirmacion<{ precioActual: number; precioNuevo: number }>>> {
    throw new NoImplementado('CatalogoServicio.modificarPrecio');
  }

  /** RF-003, RF-008, AC-004, AC-009, AC-010. */
  async cambiarEstado(
    actorTelegramId: string,
    negocioId: string,
    productoId: string,
    estado: EstadoProducto,
    confirmado: boolean,
  ): Promise<Resultado<PasoConfirmacion<{ estadoActual: EstadoProducto; estadoNuevo: EstadoProducto }>>> {
    throw new NoImplementado('CatalogoServicio.cambiarEstado');
  }

  /** RF-011, AC-013. */
  async modificarProducto(
    actorTelegramId: string,
    negocioId: string,
    productoId: string,
    cambios: CambiosProducto,
    confirmado: boolean,
  ): Promise<Resultado<PasoConfirmacion<CambiosProducto>>> {
    throw new NoImplementado('CatalogoServicio.modificarProducto');
  }

  /** RF-004, RF-009, AC-007, AC-011: lo que ve un cliente del negocio (sin desactivados). */
  async catalogoParaCliente(clienteTelegramId: string, negocioId: string, canal: Canal): Promise<Resultado<ProductoParaCliente[]>> {
    throw new NoImplementado('CatalogoServicio.catalogoParaCliente');
  }

  /** RF-005, RF-006, AC-006, AC-011: lo que ve el personal del negocio (incluye desactivados). */
  async catalogoParaPersonal(actorTelegramId: string, negocioId: string, canal: Canal): Promise<Resultado<(ProductoParaCliente & { estado: EstadoProducto })[]>> {
    throw new NoImplementado('CatalogoServicio.catalogoParaPersonal');
  }
}
