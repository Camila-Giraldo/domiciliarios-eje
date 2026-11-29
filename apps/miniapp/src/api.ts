/**
 * Cliente tipado de la API (apps/api/src/http/controladores.ts). Todas las pantallas usan estas funciones;
 * el token de sesión vive solo en memoria (ADR-008) y no se guarda ningún dato personal en el navegador.
 */

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export type Rol = 'ADMIN' | 'EMPLEADO' | 'DOMICILIARIO' | 'CLIENTE';
export type EstadoProducto = 'ACTIVO' | 'AGOTADO' | 'DESACTIVADO';

export interface Sesion {
  sub: string;
  usuario_id: string | null;
  telegram_id: string;
  negocio_id: string | null;
  rol: Rol | null;
}

export interface Perfil {
  usuarioId: string | null;
  esDueno: boolean;
  vinculos: { negocioId: string; nombreComercial: string; rol: Rol; disponible: boolean }[];
  clienteDe: { negocioId: string; nombreComercial: string }[];
}

export interface Producto {
  productoId: string;
  categoria: string;
  nombre: string;
  precio: number;
  descripcion?: string;
  disponible: boolean;
  conImagen?: boolean;
  /** SPEC-003 RF-016: unidades que se pueden pedir como máximo (si está disponible). */
  maximo?: number;
}

/** Foto del producto como dirección local (blob:) del navegador; la pide con el token de sesión. */
export async function imagenProducto(negocioId: string, productoId: string, version = 0): Promise<string> {
  // «v» cambia cuando se sube una foto nueva: evita mostrar la anterior guardada en el navegador.
  const r = await fetch(`${BASE}/api/miniapp/negocios/${encodeURIComponent(negocioId)}/productos/${encodeURIComponent(productoId)}/imagen?v=${version}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!r.ok) throw new ErrorApi('SIN_IMAGEN', 'Foto no disponible', r.status);
  return URL.createObjectURL(await r.blob());
}

export type ProductoPersonal = Producto & { estado: EstadoProducto; cantidadDisponible: number; cantidadApartada: number; cantidadRegistrada: boolean };

export interface Zona {
  zonaId: string;
  nombreBarrio: string;
  tarifa: number;
}

export interface FormaPago {
  formaPagoId: string;
  nombre: string;
  tipo: string;
}

export interface Categoria {
  categoriaId: string;
  nombre: string;
  productos: number;
}

export interface Cotizacion {
  subtotal: number;
  tarifa: number;
  total: number;
}

export interface Punto {
  lat: number;
  lng: number;
}

export interface VistaSeguimiento {
  pedidoId: string;
  numero: string;
  estado: string;
  finalizado: boolean;
  domiciliario?: Punto & { recibidaEn: string; senalInterrumpida: boolean };
  entrega?: Punto;
}

export interface DomiciliarioEnRuta {
  nombreCuenta: string;
  pedidoId: string;
  numero: string;
  posicion: (Punto & { recibidaEn: string }) | null;
  senalInterrumpida: boolean;
}

export type Paso<T> = { requiereConfirmacion: true; resumen: T } | { requiereConfirmacion: false; aplicado: true };

/** Rechazo de la API con el mensaje redactado por el backend para la persona. */
export class ErrorApi extends Error {
  constructor(readonly codigo: string, mensaje: string, readonly estado: number) {
    super(mensaje);
  }
}

let token: string | null = null;

async function llamar<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const respuesta = await fetch(`${BASE}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new ErrorApi(datos.error ?? 'ERROR', datos.mensaje ?? 'No se pudo completar la operación. Intenta de nuevo.', respuesta.status);
  }
  return (datos.valor ?? datos) as T;
}

export async function iniciarSesion(initData: string, negocioId?: string, rol?: 'CLIENTE' | 'DOMICILIARIO'): Promise<{ sesion: Sesion; perfil: Perfil }> {
  const r = await llamar<{ token: string; sesion: Sesion; perfil: Perfil }>('POST', '/api/auth/telegram-miniapp', { initData, negocioId, rol });
  token = r.token;
  return { sesion: r.sesion, perfil: r.perfil };
}

const n = (negocioId: string) => `/api/miniapp/negocios/${encodeURIComponent(negocioId)}`;

export const api = {
  catalogoCliente: (negocioId: string) => llamar<Producto[]>('GET', `${n(negocioId)}/catalogo`),
  catalogoPersonal: (negocioId: string) => llamar<ProductoPersonal[]>('GET', `${n(negocioId)}/catalogo?vista=personal`),
  categorias: (negocioId: string) => llamar<Categoria[]>('GET', `${n(negocioId)}/categorias`),
  crearCategoria: (negocioId: string, nombre: string) => llamar<{ categoriaId: string }>('POST', `${n(negocioId)}/categorias`, { nombre }),
  crearProducto: (negocioId: string, p: { categoriaId: string; nombre: string; precio: number; cantidad: number; descripcion?: string }) =>
    llamar<{ productoId: string }>('POST', `${n(negocioId)}/productos`, p),
  cambiarPrecio: (negocioId: string, productoId: string, precio: number, confirmado: boolean) =>
    llamar<Paso<{ precioActual: number; precioNuevo: number }>>('PATCH', `${n(negocioId)}/productos/${productoId}/precio`, { precio, confirmado }),
  cambiarCantidad: (negocioId: string, productoId: string, cantidad: number, confirmado: boolean) =>
    llamar<Paso<{ cantidadActual: number; cantidadNueva: number; apartadas: number }>>('PATCH', `${n(negocioId)}/productos/${productoId}/cantidad`, { cantidad, confirmado }),
  cambiarEstado: (negocioId: string, productoId: string, estado: EstadoProducto, confirmado: boolean) =>
    llamar<Paso<{ estadoActual: EstadoProducto; estadoNuevo: EstadoProducto }>>('PATCH', `${n(negocioId)}/productos/${productoId}/estado`, { estado, confirmado }),
  subirFoto: (negocioId: string, productoId: string, imagenBase64: string, confirmado: boolean) =>
    llamar<Paso<never> | { requiereConfirmacion: true }>('POST', `${n(negocioId)}/productos/${productoId}/imagen`, { imagenBase64, confirmado }),
  zonas: (negocioId: string) => llamar<Zona[]>('GET', `${n(negocioId)}/zonas`),
  seguimiento: (pedidoId: string) => llamar<VistaSeguimiento>('GET', `/api/miniapp/pedidos/${encodeURIComponent(pedidoId)}/seguimiento`),
  ruta: (pedidoId: string) => llamar<{ origen: Punto & { recibidaEn: string }; destino: Punto }>('GET', `/api/miniapp/pedidos/${encodeURIComponent(pedidoId)}/ruta`),
  monitoreo: (negocioId: string) => llamar<DomiciliarioEnRuta[]>('GET', `${n(negocioId)}/monitoreo`),
  formasPago: (negocioId: string) => llamar<FormaPago[]>('GET', `${n(negocioId)}/formas-pago`),
  iniciarPedido: (negocioId: string) => llamar<void>('POST', `${n(negocioId)}/pedidos/inicio`),
  cotizar: (negocioId: string, items: { productoId: string; cantidad: number }[], zonaId: string) =>
    llamar<Cotizacion>('POST', `${n(negocioId)}/cotizacion`, { items, zonaId }),
  continuarEnChat: (
    negocioId: string,
    pedido: { items: { productoId: string; cantidad: number }[]; zonaId: string; direccion: string; referencias?: string; formaPagoId: string },
  ) => llamar<Cotizacion>('POST', `${n(negocioId)}/pedidos/continuar-en-chat`, pedido),
  // SPEC-009: pedidos que registra el personal del negocio.
  datosRegistro: (negocioId: string) => llamar<DatosRegistro>('GET', `${n(negocioId)}/registro-pedido`),
  cotizarPedidoNegocio: (negocioId: string, pedido: PedidoNegocio) => llamar<Cotizacion>('POST', `${n(negocioId)}/pedidos-negocio/cotizacion`, pedido),
  registrarPedidoNegocio: (negocioId: string, pedido: PedidoNegocio) =>
    llamar<{ tipo: 'CREADO'; pedidoId: string; numero: string }>('POST', `${n(negocioId)}/pedidos-negocio`, { pedido, confirmado: true }),
};

const consulta = (filtros: Record<string, string | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(filtros)) if (v) q.set(k, v);
  return q.toString();
};

/** SPEC-007 y SPEC-006 REQ-020: historial, trazabilidad, reportes y recorridos (solo lectura). */
export const consultas = {
  opciones: (negocioId: string) => llamar<OpcionesFiltro>('GET', `${n(negocioId)}/historial/opciones`),
  historial: (negocioId: string, f: Record<string, string | undefined>) =>
    llamar<{ desde: string; hasta: string; pedidos: FilaHistorial[] }>('GET', `${n(negocioId)}/historial?${consulta(f)}`),
  trazabilidad: (negocioId: string, pedidoId: string) => llamar<Trazabilidad>('GET', `${n(negocioId)}/pedidos/${encodeURIComponent(pedidoId)}/trazabilidad`),
  estados: (negocioId: string, r: Rango) => llamar<ReporteEstados>('GET', `${n(negocioId)}/reportes/estados?${consulta({ ...r })}`),
  zonas: (negocioId: string, r: Rango) => llamar<ReporteZonas>('GET', `${n(negocioId)}/reportes/zonas?${consulta({ ...r })}`),
  ventas: (negocioId: string, r: Rango) => llamar<ReporteVentas>('GET', `${n(negocioId)}/reportes/ventas?${consulta({ ...r })}`),
  recorrido: (pedidoId: string) => llamar<Recorrido>('GET', `/api/miniapp/pedidos/${encodeURIComponent(pedidoId)}/recorrido`),
};

export interface Rango { desde: string; hasta: string }
export type Conteo = Record<string, number>;
export interface OpcionesFiltro { zonas: { zonaId: string; nombre: string }[]; domiciliarios: { telegramId: string; nombre: string }[] }
export interface FilaHistorial {
  pedidoId: string; numero: string; creadoEn: string; estado: string; origen: 'BOT' | 'NEGOCIO_DOMICILIO' | 'NEGOCIO_LOCAL';
  cliente: string; zona: string | null; domiciliario: string | null; total: number;
  confirmacion: Confirmacion; confirmacionEn: string | null;
}
export type Confirmacion = 'CONFIRMADO' | 'NO_RECIBIDO' | 'SIN_CONFIRMAR' | 'NO_APLICA';
export interface Trazabilidad {
  pedidoId: string; numero: string; estado: string; origen: FilaHistorial['origen']; cliente: string; zona: string | null; total: number; cobradoConfirmado: boolean;
  confirmacion: Confirmacion; confirmacionEn: string | null;
  eventos: { fechaHora: string; estadoAnterior: string | null; estado: string; responsable: string; motivo: string | null }[];
}
export interface ReporteEstados { desde: string; hasta: string; total: number; porEstado: Conteo; porDia?: { fecha: string; total: number; porEstado: Conteo }[] }
export interface ReporteZonas { desde: string; hasta: string; zonas: { zonaId: string; nombre: string; entregados: number; valorTarifas: number; otrosEstados: Conteo }[] }
export interface ReporteVentas {
  desde: string; hasta: string; totalUnidades: number; noEntregados: Conteo; aviso?: string;
  productos: { productoId: string; nombre: string; unidades: number; valor: number; desactivado: boolean }[];
}
export interface Recorrido {
  pedidoId: string; numero: string; estadoFinal: string; finalizadoEn: string; responsable: string; disponible: boolean;
  puntos: (Punto & { fechaHora: string })[]; entrega: Punto | null; aviso?: string;
}

/** Formulario del pedido del negocio (SPEC-009): productos del catálogo o valores libres, y datos de entrega. */
export interface PedidoNegocio {
  tipo: 'DOMICILIO' | 'LOCAL';
  items: ({ productoId: string; cantidad: number } | { descripcion: string; valor: number })[];
  formaPagoId: string;
  zonaId?: string;
  direccion?: string;
  referencias?: string;
  telefono?: string;
  punto?: Punto;
  autorizacionDatos: boolean;
}

export interface DatosRegistro {
  productos: { productoId: string; nombre: string; precio: number; disponible: boolean }[];
  zonas: { zonaId: string; nombre: string; tarifa: number }[];
  formasPago: { formaPagoId: string; nombre: string }[];
  aviso: { version: string; texto: string };
}

export function pesos(valor: number): string {
  return '$' + valor.toLocaleString('es-CO').replace(/,/g, '.');
}
