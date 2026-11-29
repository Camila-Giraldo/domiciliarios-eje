/**
 * Administrador y empleados: la misma gestión del catálogo que en el chat (SPEC-003 RF-009, AC-011): categorías,
 * productos, precio y estado, cada cambio importante con confirmación previa (resumen que devuelve el backend).
 */
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Categoria, ErrorApi, EstadoProducto, ProductoPersonal, api, pesos } from '../api';
import { Cargando, Confirmacion, FotoProducto, MensajeError, porCategoria } from '../componentes';
import { reducirFoto } from '../fotos';

const NOMBRE_ESTADO: Record<EstadoProducto, string> = { ACTIVO: 'activo', AGOTADO: 'agotado', DESACTIVADO: 'desactivado' };
const mensajeDe = (e: unknown) => (e instanceof ErrorApi || e instanceof Error ? e.message : 'No se pudo conectar. Intenta de nuevo.');

type Pendiente = { texto: string; vistaPrevia?: string; aplicar: () => Promise<unknown>; exito?: string };

export function GestionCatalogo({ negocioId }: { negocioId: string }) {
  const [productos, setProductos] = useState<ProductoPersonal[] | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [precios, setPrecios] = useState<Record<string, string>>({});
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  /** Sube al cambiar una foto, para volver a pedirla y no mostrar la anterior guardada en el navegador. */
  const [versionFotos, setVersionFotos] = useState(0);

  const recargar = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([api.catalogoPersonal(negocioId), api.categorias(negocioId)]);
      setProductos(p);
      setCategorias(c);
    } catch (e) {
      setError(mensajeDe(e));
    }
  }, [negocioId]);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  /** Ejecuta un cambio y recarga; devuelve false si el backend lo rechazó (el formulario conserva lo escrito). */
  async function hacer(accion: () => Promise<unknown>, exito: string): Promise<boolean> {
    setError(null);
    setAviso(null);
    try {
      await accion();
      setAviso(exito);
      await recargar();
      return true;
    } catch (e) {
      setError(mensajeDe(e));
      return false;
    }
  }

  async function pedirPrecio(p: ProductoPersonal) {
    const precio = Number((precios[p.productoId] ?? '').replace(/[$.\s]/g, ''));
    setError(null);
    try {
      const r = await api.cambiarPrecio(negocioId, p.productoId, precio, false);
      if (r.requiereConfirmacion) {
        setPendiente({
          texto: `El precio de ${p.nombre} pasará de ${pesos(r.resumen.precioActual)} a ${pesos(r.resumen.precioNuevo)}. ¿Confirmas?`,
          aplicar: () => api.cambiarPrecio(negocioId, p.productoId, precio, true),
        });
      }
    } catch (e) {
      setError(mensajeDe(e));
    }
  }

  /** SPEC-003 RF-013, RF-014: cambia las unidades disponibles con confirmación; las apartadas no se tocan. */
  async function pedirCantidad(p: ProductoPersonal) {
    const texto = (cantidades[p.productoId] ?? '').replace(/[.\s]/g, '');
    const cantidad = /^\d+$/.test(texto) ? Number(texto) : Number.NaN;
    setError(null);
    try {
      const r = await api.cambiarCantidad(negocioId, p.productoId, cantidad, false);
      if (r.requiereConfirmacion) {
        setPendiente({
          texto: `Las unidades disponibles de ${p.nombre} pasarán de ${r.resumen.cantidadActual} a ${r.resumen.cantidadNueva} (apartadas por pedidos en curso: ${r.resumen.apartadas}). ¿Confirmas?`,
          exito: 'Cantidad actualizada.',
          aplicar: () => api.cambiarCantidad(negocioId, p.productoId, cantidad, true),
        });
      }
    } catch (e) {
      setError(mensajeDe(e));
    }
  }

  /** DEC-E111: reduce la foto en el celular, la valida en el servidor y muestra la vista previa para confirmar. */
  async function pedirFoto(p: ProductoPersonal, archivo: File | undefined) {
    if (!archivo) return;
    setError(null);
    setAviso(null);
    try {
      const foto = await reducirFoto(archivo);
      await api.subirFoto(negocioId, p.productoId, foto.base64, false);
      setPendiente({
        texto: `¿Confirmas esta foto para ${p.nombre}?`,
        vistaPrevia: foto.vistaPrevia,
        exito: 'Foto guardada. También te llegó al chat del bot.',
        aplicar: async () => {
          await api.subirFoto(negocioId, p.productoId, foto.base64, true);
          setVersionFotos((v) => v + 1);
        },
      });
    } catch (e) {
      setError(mensajeDe(e));
    }
  }

  async function pedirEstado(p: ProductoPersonal, estado: EstadoProducto) {
    setError(null);
    try {
      const r = await api.cambiarEstado(negocioId, p.productoId, estado, false);
      if (r.requiereConfirmacion) {
        setPendiente({
          texto: `${p.nombre} pasará de ${NOMBRE_ESTADO[r.resumen.estadoActual]} a ${NOMBRE_ESTADO[r.resumen.estadoNuevo]}. ¿Confirmas?`,
          aplicar: () => api.cambiarEstado(negocioId, p.productoId, estado, true),
        });
      }
    } catch (e) {
      setError(mensajeDe(e));
    }
  }

  if (!productos) return error ? <main className="pantalla"><MensajeError texto={error} /></main> : <Cargando />;

  return (
    <main className="pantalla">
      <h1>Catálogo del negocio</h1>
      <MensajeError texto={error} />
      {aviso && <p className="exito" role="status" data-testid="exito">{aviso}</p>}

      <NuevaCategoria alCrear={(nombre) => hacer(() => api.crearCategoria(negocioId, nombre), 'Categoría creada.')} />
      {categorias.length > 0 && (
        <NuevoProducto categorias={categorias} alCrear={(p) => hacer(() => api.crearProducto(negocioId, p), 'Producto registrado como activo.')} />
      )}

      {productos.some((p) => !p.cantidadRegistrada && p.estado !== 'DESACTIVADO') && (
        <p className="aviso-cerrado" data-testid="sin-cantidad">
          Productos sin cantidad registrada: {productos.filter((p) => !p.cantidadRegistrada && p.estado !== 'DESACTIVADO').map((p) => p.nombre).join(', ')}. Mientras tanto se ven agotados.
        </p>
      )}
      {!productos.length && <p>El catálogo está vacío.</p>}
      {porCategoria(productos).map(([categoria, lista]) => (
        <section key={categoria}>
          <h2>{categoria}</h2>
          {lista.map((p) => (
            <article key={p.productoId} className="producto gestion" data-testid={`gestion-${p.nombre}`}>
              <div className="encabezado">
                <FotoProducto negocioId={negocioId} productoId={p.productoId} nombre={p.nombre} conImagen={p.conImagen} version={versionFotos} />
                <div className="datos">
                  <strong>{p.nombre}</strong>
                  <span>{pesos(p.precio)} · {NOMBRE_ESTADO[p.estado]}</span>
                  <small>{p.cantidadRegistrada ? `${p.cantidadDisponible} disponibles · ${p.cantidadApartada} apartadas` : 'Sin cantidad registrada'}</small>
                  {!p.conImagen && <small>Sin foto.</small>}
                </div>
              </div>
              <div className="fila">
                <label className="boton secundario subir-foto">
                  {p.conImagen ? 'Cambiar foto' : 'Subir foto'}
                  <input
                    type="file" accept="image/*" hidden data-testid={`subir-foto-${p.nombre}`}
                    onChange={(e) => { void pedirFoto(p, e.target.files?.[0]); e.target.value = ''; }}
                  />
                </label>
              </div>
              <div className="fila">
                <input
                  aria-label={`Nuevo precio de ${p.nombre}`} inputMode="numeric" placeholder="Nuevo precio"
                  value={precios[p.productoId] ?? ''} onChange={(e) => setPrecios({ ...precios, [p.productoId]: e.target.value })}
                />
                <button className="boton secundario" onClick={() => void pedirPrecio(p)} disabled={!precios[p.productoId]}>Cambiar precio</button>
              </div>
              <div className="fila">
                <input
                  aria-label={`Unidades disponibles de ${p.nombre}`} inputMode="numeric" placeholder="Unidades disponibles" data-testid={`cantidad-${p.nombre}`}
                  value={cantidades[p.productoId] ?? ''} onChange={(e) => setCantidades({ ...cantidades, [p.productoId]: e.target.value })}
                />
                <button className="boton secundario" data-testid={`guardar-cantidad-${p.nombre}`} onClick={() => void pedirCantidad(p)} disabled={!cantidades[p.productoId]}>Cambiar cantidad</button>
              </div>
              <div className="fila">
                {(['ACTIVO', 'AGOTADO', 'DESACTIVADO'] as const).filter((e) => e !== p.estado).map((e) => (
                  <button key={e} className="boton secundario" onClick={() => void pedirEstado(p, e)}>
                    {{ ACTIVO: 'Activar', AGOTADO: 'Marcar agotado', DESACTIVADO: 'Desactivar' }[e]}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </section>
      ))}

      {pendiente && (
        <Confirmacion
          texto={
            <>
              {pendiente.vistaPrevia && <img className="vista-previa" src={pendiente.vistaPrevia} alt="Vista previa de la foto" data-testid="vista-previa" />}
              {pendiente.texto}
            </>
          }
          alCancelar={() => setPendiente(null)}
          alConfirmar={() => {
            const p = pendiente;
            setPendiente(null);
            void hacer(p.aplicar, p.exito ?? 'Cambio aplicado.');
          }}
        />
      )}
    </main>
  );
}

function NuevaCategoria({ alCrear }: { alCrear: (nombre: string) => Promise<boolean> }) {
  const [nombre, setNombre] = useState('');
  return (
    <form className="formulario compacto" onSubmit={(e: FormEvent) => { e.preventDefault(); void alCrear(nombre.trim()).then((ok) => ok && setNombre('')); }}>
      <label>
        Nueva categoría
        <input required maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} data-testid="nueva-categoria" />
      </label>
      <button className="boton secundario" type="submit">Crear categoría</button>
    </form>
  );
}

function NuevoProducto({ categorias, alCrear }: {
  categorias: Categoria[];
  alCrear: (p: { categoriaId: string; nombre: string; precio: number; cantidad: number; descripcion?: string }) => Promise<boolean>;
}) {
  const [categoriaId, setCategoriaId] = useState(categorias[0]?.categoriaId ?? '');
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [descripcion, setDescripcion] = useState('');
  return (
    <form
      className="formulario compacto"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void alCrear({
          categoriaId, nombre: nombre.trim(), precio: Number(precio.replace(/[$.\s]/g, '')), cantidad: Number(cantidad.replace(/[.\s]/g, '')), descripcion: descripcion.trim() || undefined,
        }).then((ok) => { if (ok) { setNombre(''); setPrecio(''); setCantidad(''); setDescripcion(''); } });
      }}
    >
      <h2>Nuevo producto</h2>
      <label>
        Categoría
        <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} data-testid="producto-categoria">
          {categorias.map((c) => <option key={c.categoriaId} value={c.categoriaId}>{c.nombre}</option>)}
        </select>
      </label>
      <label>Nombre<input required maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} data-testid="producto-nombre" /></label>
      <label>Precio<input required inputMode="numeric" value={precio} onChange={(e) => setPrecio(e.target.value)} data-testid="producto-precio" /></label>
      <label>Unidades disponibles<input required inputMode="numeric" pattern="[0-9.\s]+" value={cantidad} onChange={(e) => setCantidad(e.target.value)} data-testid="producto-cantidad" /></label>
      <label>Descripción (opcional)<input maxLength={200} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} /></label>
      <button className="boton" type="submit" data-testid="crear-producto">Registrar producto</button>
    </form>
  );
}
