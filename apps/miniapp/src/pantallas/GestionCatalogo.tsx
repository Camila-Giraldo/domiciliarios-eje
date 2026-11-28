/**
 * Administrador y empleados: la misma gestión del catálogo que en el chat (SPEC-003 RF-009, AC-011): categorías,
 * productos, precio y estado, cada cambio importante con confirmación previa (resumen que devuelve el backend).
 */
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Categoria, ErrorApi, EstadoProducto, ProductoPersonal, api, pesos } from '../api';
import { Cargando, Confirmacion, FotoProducto, MensajeError, porCategoria } from '../componentes';

const NOMBRE_ESTADO: Record<EstadoProducto, string> = { ACTIVO: 'activo', AGOTADO: 'agotado', DESACTIVADO: 'desactivado' };
const mensajeDe = (e: unknown) => (e instanceof ErrorApi ? e.message : 'No se pudo conectar. Intenta de nuevo.');

type Pendiente = { texto: string; aplicar: () => Promise<unknown> };

export function GestionCatalogo({ negocioId }: { negocioId: string }) {
  const [productos, setProductos] = useState<ProductoPersonal[] | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [precios, setPrecios] = useState<Record<string, string>>({});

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

      {!productos.length && <p>El catálogo está vacío.</p>}
      {porCategoria(productos).map(([categoria, lista]) => (
        <section key={categoria}>
          <h2>{categoria}</h2>
          {lista.map((p) => (
            <article key={p.productoId} className="producto gestion" data-testid={`gestion-${p.nombre}`}>
              <div className="encabezado">
                <FotoProducto negocioId={negocioId} productoId={p.productoId} nombre={p.nombre} conImagen={p.conImagen} />
                <div className="datos">
                  <strong>{p.nombre}</strong>
                  <span>{pesos(p.precio)} · {NOMBRE_ESTADO[p.estado]}</span>
                  {!p.conImagen && <small>Sin foto: agrégala desde el chat con /catalogo → Foto.</small>}
                </div>
              </div>
              <div className="fila">
                <input
                  aria-label={`Nuevo precio de ${p.nombre}`} inputMode="numeric" placeholder="Nuevo precio"
                  value={precios[p.productoId] ?? ''} onChange={(e) => setPrecios({ ...precios, [p.productoId]: e.target.value })}
                />
                <button className="boton secundario" onClick={() => void pedirPrecio(p)} disabled={!precios[p.productoId]}>Cambiar precio</button>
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
          texto={pendiente.texto}
          alCancelar={() => setPendiente(null)}
          alConfirmar={() => {
            const p = pendiente;
            setPendiente(null);
            void hacer(p.aplicar, 'Cambio aplicado.');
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
  alCrear: (p: { categoriaId: string; nombre: string; precio: number; descripcion?: string }) => Promise<boolean>;
}) {
  const [categoriaId, setCategoriaId] = useState(categorias[0]?.categoriaId ?? '');
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [descripcion, setDescripcion] = useState('');
  return (
    <form
      className="formulario compacto"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void alCrear({ categoriaId, nombre: nombre.trim(), precio: Number(precio.replace(/[$.\s]/g, '')), descripcion: descripcion.trim() || undefined })
          .then((ok) => { if (ok) { setNombre(''); setPrecio(''); setDescripcion(''); } });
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
      <label>Descripción (opcional)<input maxLength={200} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} /></label>
      <button className="boton" type="submit" data-testid="crear-producto">Registrar producto</button>
    </form>
  );
}
