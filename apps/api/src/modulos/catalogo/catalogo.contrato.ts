/**
 * Contrato del módulo catalogo (SPEC-003 v1.2, incremento 1: REQ-005).
 * El contrato se escribió en S3; la implementación la hizo el asistente sin cambiar firmas ni códigos.
 */
import { PrismaClient } from '@prisma/client';
import { Notificador, Registro, Resultado } from '../../comunes/contrato';
import { esClienteDe, esPersonal } from '../../comunes/acceso';
import { fallo, formatoPesos, normalizar, ok, okVacio, vacio } from '../../comunes/util';

/** SPEC-003 RF-013, TC-221: entero de 0 a CANTIDAD_MAXIMA. */
const cantidadValida = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= CANTIDAD_MAXIMA;

export const ErrorCatalogo = {
  SIN_PERMISO: 'SIN_PERMISO',
  NOMBRE_DUPLICADO: 'NOMBRE_DUPLICADO',
  PRECIO_INVALIDO: 'PRECIO_INVALIDO',
  DATO_OBLIGATORIO: 'DATO_OBLIGATORIO',
  CATEGORIA_CON_PRODUCTOS: 'CATEGORIA_CON_PRODUCTOS',
  CONFIRMACION_REQUERIDA: 'CONFIRMACION_REQUERIDA',
  NO_ENCONTRADO: 'NO_ENCONTRADO',
  CANTIDAD_INVALIDA: 'CANTIDAD_INVALIDA',
} as const;

/** SPEC-003 RF-013, TC-221: máximo de unidades por producto aprobado por Camila. */
export const CANTIDAD_MAXIMA = 100_000;

export type Canal = 'CHAT' | 'MINIAPP';
export type EstadoProducto = 'ACTIVO' | 'AGOTADO' | 'DESACTIVADO';

export interface ProductoNuevo {
  categoriaId: string;
  nombre: string;
  precio: number;
  /** SPEC-003 RF-013: unidades disponibles para vender, obligatoria (entero de 0 a CANTIDAD_MAXIMA). */
  cantidad: number;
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
  /** Presente (true) si el producto tiene foto; la foto se pide aparte (imagenDeProducto). */
  conImagen?: boolean;
  /** SPEC-003 RF-016: si está disponible, cuántas unidades se pueden pedir como máximo. */
  maximo?: number;
}

/** SPEC-003 RF-014, RF-017: inventario que ve el personal. */
export interface InventarioProducto {
  cantidadDisponible: number;
  cantidadApartada: number;
  /** false: el producto aún no tiene cantidad registrada (DEC-E127). */
  cantidadRegistrada: boolean;
}

/** Origen de la foto de un producto (ADR-007): file_id de Telegram si se subió por el bot, o URL pública si por la Mini App. */
export type ImagenProducto = { fileId: string } | { url: string };

export class CatalogoServicio {
  constructor(
    protected readonly prisma: PrismaClient,
    protected readonly notificador: Notificador,
    protected readonly registro: Registro,
  ) {}

  /** Solo el administrador y los empleados del negocio gestionan el catálogo (AC-005, AC-006). */
  private async soloPersonal(actorTelegramId: string, negocioId: string) {
    if (!(await esPersonal(this.prisma, actorTelegramId, negocioId))) {
      return fallo(ErrorCatalogo.SIN_PERMISO, 'Solo el personal del negocio puede gestionar el catálogo.');
    }
    return null;
  }

  private async producto(negocioId: string, productoId: string) {
    return this.prisma.producto.findFirst({ where: { id: productoId, negocioId } });
  }

  private noEncontrado() {
    return fallo(ErrorCatalogo.NO_ENCONTRADO, 'El producto no existe en tu negocio.');
  }

  private async nombreOcupado(negocioId: string, nombre: string, exceptoId?: string): Promise<boolean> {
    const existente = await this.prisma.producto.findUnique({
      where: { negocioId_nombreNormalizado: { negocioId, nombreNormalizado: normalizar(nombre) } },
    });
    return !!existente && existente.id !== exceptoId;
  }

  /** RF-007, AC-008. */
  async crearCategoria(actorTelegramId: string, negocioId: string, nombre: string, canal: Canal): Promise<Resultado<{ categoriaId: string }>> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (vacio(nombre)) return fallo(ErrorCatalogo.DATO_OBLIGATORIO, 'Escribe el nombre de la categoría.');
    const nombreNormalizado = normalizar(nombre);
    if (await this.prisma.categoriaProducto.findUnique({ where: { negocioId_nombreNormalizado: { negocioId, nombreNormalizado } } })) {
      return fallo(ErrorCatalogo.NOMBRE_DUPLICADO, 'Ya existe una categoría con ese nombre.');
    }
    const c = await this.prisma.categoriaProducto.create({ data: { negocioId, nombre: nombre.trim(), nombreNormalizado } });
    this.registro.info('categoría creada', { negocioId, canal });
    return ok({ categoriaId: c.id });
  }

  /** RF-012, AC-014: solo categorías vacías. */
  async eliminarCategoria(actorTelegramId: string, negocioId: string, categoriaId: string, confirmado: boolean): Promise<Resultado> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const categoria = await this.prisma.categoriaProducto.findFirst({ where: { id: categoriaId, negocioId } });
    if (!categoria) return fallo(ErrorCatalogo.NO_ENCONTRADO, 'La categoría no existe en tu negocio.');
    if (await this.prisma.producto.count({ where: { categoriaId } })) {
      return fallo(ErrorCatalogo.CATEGORIA_CON_PRODUCTOS, 'Solo puedes eliminar una categoría sin productos; muévelos a otra categoría primero.');
    }
    if (!confirmado) return fallo(ErrorCatalogo.CONFIRMACION_REQUERIDA, `¿Confirmas eliminar la categoría ${categoria.nombre}?`);
    await this.prisma.categoriaProducto.delete({ where: { id: categoriaId } });
    return okVacio();
  }

  /** RF-001, RF-010, AC-001, AC-012, AC-015. */
  async registrarProducto(actorTelegramId: string, negocioId: string, producto: ProductoNuevo, canal: Canal): Promise<Resultado<{ productoId: string }>> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (vacio(producto.nombre) || vacio(producto.categoriaId)) return fallo(ErrorCatalogo.DATO_OBLIGATORIO, 'El nombre, el precio y la categoría son obligatorios.');
    if (!Number.isInteger(producto.precio) || producto.precio < 0) return fallo(ErrorCatalogo.PRECIO_INVALIDO, 'El precio debe ser un entero mayor o igual a $0.');
    if (!cantidadValida(producto.cantidad)) return this.cantidadInvalida();
    if (!(await this.prisma.categoriaProducto.findFirst({ where: { id: producto.categoriaId, negocioId } }))) {
      return fallo(ErrorCatalogo.NO_ENCONTRADO, 'La categoría no existe en tu negocio.');
    }
    if (await this.nombreOcupado(negocioId, producto.nombre)) {
      return fallo(ErrorCatalogo.NOMBRE_DUPLICADO, 'Ya existe un producto con ese nombre (aunque esté desactivado); reactívalo o usa otro nombre.');
    }
    const p = await this.prisma.producto.create({
      data: {
        negocioId, categoriaId: producto.categoriaId, nombre: producto.nombre.trim(), nombreNormalizado: normalizar(producto.nombre),
        precio: producto.precio, descripcion: producto.descripcion?.trim() || null, imagenFileId: producto.imagenFileId ?? null, imagenUrl: producto.imagenUrl ?? null,
        cantidadDisponible: producto.cantidad, cantidadRegistrada: true,
      },
    });
    this.registro.info('producto registrado', { negocioId, canal });
    return ok({ productoId: p.id });
  }

  /** RF-002, AC-002, AC-003. */
  async modificarPrecio(
    actorTelegramId: string,
    negocioId: string,
    productoId: string,
    precio: number,
    confirmado: boolean,
  ): Promise<Resultado<PasoConfirmacion<{ precioActual: number; precioNuevo: number }>>> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (!Number.isInteger(precio) || precio < 0) return fallo(ErrorCatalogo.PRECIO_INVALIDO, 'El precio debe ser un entero mayor o igual a $0.');
    const actual = await this.producto(negocioId, productoId);
    if (!actual) return this.noEncontrado();
    if (!confirmado) return ok({ requiereConfirmacion: true as const, resumen: { precioActual: actual.precio, precioNuevo: precio } });
    await this.prisma.producto.update({ where: { id: productoId }, data: { precio } });
    await this.notificador.enviar(actorTelegramId, 'precio_actualizado', { producto: actual.nombre, precio: formatoPesos(precio) });
    return ok({ requiereConfirmacion: false as const, aplicado: true as const });
  }

  /** RF-003, RF-008, AC-004, AC-009, AC-010. */
  async cambiarEstado(
    actorTelegramId: string,
    negocioId: string,
    productoId: string,
    estado: EstadoProducto,
    confirmado: boolean,
  ): Promise<Resultado<PasoConfirmacion<{ estadoActual: EstadoProducto; estadoNuevo: EstadoProducto }>>> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const actual = await this.producto(negocioId, productoId);
    if (!actual) return this.noEncontrado();
    if (!confirmado) return ok({ requiereConfirmacion: true as const, resumen: { estadoActual: actual.estado, estadoNuevo: estado } });
    await this.prisma.producto.update({ where: { id: productoId }, data: { estado } });
    return ok({ requiereConfirmacion: false as const, aplicado: true as const });
  }

  /** RF-011, AC-013. */
  async modificarProducto(
    actorTelegramId: string,
    negocioId: string,
    productoId: string,
    cambios: CambiosProducto,
    confirmado: boolean,
  ): Promise<Resultado<PasoConfirmacion<CambiosProducto>>> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const actual = await this.producto(negocioId, productoId);
    if (!actual) return this.noEncontrado();
    if (cambios.nombre !== undefined) {
      if (vacio(cambios.nombre)) return fallo(ErrorCatalogo.DATO_OBLIGATORIO, 'El nombre no puede quedar vacío.');
      if (await this.nombreOcupado(negocioId, cambios.nombre, productoId)) return fallo(ErrorCatalogo.NOMBRE_DUPLICADO, 'Ya existe un producto con ese nombre.');
    }
    if (cambios.categoriaId !== undefined && !(await this.prisma.categoriaProducto.findFirst({ where: { id: cambios.categoriaId, negocioId } }))) {
      return fallo(ErrorCatalogo.NO_ENCONTRADO, 'La categoría no existe en tu negocio.');
    }
    if (!confirmado) return ok({ requiereConfirmacion: true as const, resumen: cambios });
    await this.prisma.producto.update({
      where: { id: productoId },
      data: {
        ...(cambios.nombre !== undefined ? { nombre: cambios.nombre.trim(), nombreNormalizado: normalizar(cambios.nombre) } : {}),
        ...(cambios.descripcion !== undefined ? { descripcion: cambios.descripcion.trim() || null } : {}),
        ...(cambios.imagenFileId !== undefined ? { imagenFileId: cambios.imagenFileId } : {}),
        ...(cambios.imagenUrl !== undefined ? { imagenUrl: cambios.imagenUrl } : {}),
        ...(cambios.categoriaId !== undefined ? { categoriaId: cambios.categoriaId } : {}),
      },
    });
    return ok({ requiereConfirmacion: false as const, aplicado: true as const });
  }

  private async vista(negocioId: string, incluirDesactivados: boolean) {
    const productos = await this.prisma.producto.findMany({
      where: { negocioId, ...(incluirDesactivados ? {} : { estado: { not: 'DESACTIVADO' as const } }) },
      include: { categoria: true },
      orderBy: [{ categoria: { nombre: 'asc' } }, { nombre: 'asc' }],
    });
    return productos.map((p) => ({
      productoId: p.id,
      categoria: p.categoria.nombre,
      nombre: p.nombre,
      precio: p.precio,
      ...(p.descripcion ? { descripcion: p.descripcion } : {}),
      // RF-015, BR-012: se puede pedir si está activo y tiene unidades; el agotado a mano prevalece.
      disponible: p.estado === 'ACTIVO' && p.cantidadDisponible > 0,
      ...(p.estado === 'ACTIVO' && p.cantidadDisponible > 0 ? { maximo: p.cantidadDisponible } : {}),
      ...(p.imagenFileId || p.imagenUrl ? { conImagen: true } : {}),
      estado: p.estado as EstadoProducto,
      cantidadDisponible: p.cantidadDisponible, cantidadApartada: p.cantidadApartada, cantidadRegistrada: p.cantidadRegistrada,
    }));
  }

  /**
   * Consulta para la Mini App (B2/B3): de dónde sale la foto del producto. La ven el personal del negocio y sus clientes;
   * a un cliente no se le entrega la de un producto desactivado (no lo ve en el catálogo, AC-004).
   */
  async imagenDeProducto(actorTelegramId: string, negocioId: string, productoId: string): Promise<Resultado<ImagenProducto>> {
    const esDelPersonal = await esPersonal(this.prisma, actorTelegramId, negocioId);
    if (!esDelPersonal && !(await esClienteDe(this.prisma, actorTelegramId, negocioId))) {
      return fallo(ErrorCatalogo.SIN_PERMISO, 'Ingresa con el enlace o el código del negocio para ver su catálogo.');
    }
    const p = await this.producto(negocioId, productoId);
    if (!p || (!esDelPersonal && p.estado === 'DESACTIVADO') || (!p.imagenFileId && !p.imagenUrl)) {
      return fallo(ErrorCatalogo.NO_ENCONTRADO, 'El producto no tiene foto.');
    }
    return ok(p.imagenUrl ? { url: p.imagenUrl } : { fileId: p.imagenFileId! });
  }

  /** RF-004, RF-009, AC-007, AC-011: lo que ve un cliente del negocio (sin desactivados). El canal no cambia el contenido. */
  async catalogoParaCliente(clienteTelegramId: string, negocioId: string, canal: Canal): Promise<Resultado<ProductoParaCliente[]>> {
    const puede = (await esClienteDe(this.prisma, clienteTelegramId, negocioId)) || (await esPersonal(this.prisma, clienteTelegramId, negocioId));
    if (!puede) return fallo(ErrorCatalogo.SIN_PERMISO, 'Ingresa con el enlace o el código del negocio para ver su catálogo.');
    const productos = await this.vista(negocioId, false);
    return ok(productos.map(({ estado: _estado, cantidadDisponible: _d, cantidadApartada: _a, cantidadRegistrada: _r, ...p }) => p));
  }

  /** RF-005, RF-006, AC-006, AC-011: lo que ve el personal del negocio (incluye desactivados). */
  /** SPEC-003 RF-013, RF-014, AC-017: fija las unidades disponibles (no toca las apartadas), con confirmación previa. */
  async cambiarCantidad(
    actorTelegramId: string,
    negocioId: string,
    productoId: string,
    cantidad: number,
    confirmado: boolean,
  ): Promise<Resultado<PasoConfirmacion<{ cantidadActual: number; cantidadNueva: number; apartadas: number }>>> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    if (!cantidadValida(cantidad)) return this.cantidadInvalida();
    const actual = await this.producto(negocioId, productoId);
    if (!actual) return this.noEncontrado();
    if (!confirmado) {
      return ok({ requiereConfirmacion: true as const, resumen: { cantidadActual: actual.cantidadDisponible, cantidadNueva: cantidad, apartadas: actual.cantidadApartada } });
    }
    // Solo se fijan las disponibles; las apartadas por pedidos en curso no se tocan (RF-014).
    await this.prisma.producto.update({ where: { id: productoId }, data: { cantidadDisponible: cantidad, cantidadRegistrada: true } });
    this.registro.info('cantidad de producto actualizada', { negocioId, productoId });
    return ok({ requiereConfirmacion: false as const, aplicado: true as const });
  }

  private cantidadInvalida() {
    return fallo(ErrorCatalogo.CANTIDAD_INVALIDA, `Escribe la cantidad de unidades disponibles: un número entero de 0 a ${CANTIDAD_MAXIMA.toLocaleString('es-CO')}.`);
  }

  async catalogoParaPersonal(actorTelegramId: string, negocioId: string, canal: Canal): Promise<Resultado<(ProductoParaCliente & { estado: EstadoProducto } & InventarioProducto)[]>> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    return ok(await this.vista(negocioId, true));
  }

  /** Consulta para el bot y la Mini App (B2): categorías del negocio con su número de productos. */
  async listarCategorias(actorTelegramId: string, negocioId: string): Promise<Resultado<{ categoriaId: string; nombre: string; productos: number }[]>> {
    const sinPermiso = await this.soloPersonal(actorTelegramId, negocioId);
    if (sinPermiso) return sinPermiso;
    const categorias = await this.prisma.categoriaProducto.findMany({
      where: { negocioId }, include: { _count: { select: { productos: true } } }, orderBy: { nombre: 'asc' },
    });
    return ok(categorias.map((c) => ({ categoriaId: c.id, nombre: c.nombre, productos: c._count.productos })));
  }
}
