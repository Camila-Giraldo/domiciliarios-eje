/**
 * Cliente: consulta el catálogo (SPEC-003 AC-007, AC-011) y arma el pedido (SPEC-004 RF-004). El punto de entrega
 * se envía con el pin nativo en el chat (DEC-E110): al terminar, la Mini App entrega el pedido al bot y se cierra.
 * Totales, cobertura y mínimos los calcula el backend.
 */
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Cotizacion, ErrorApi, FormaPago, Producto, Zona, api, pesos } from '../api';
import { Aviso, Cargando, FotoProducto, MensajeError, porCategoria } from '../componentes';
import { cerrar } from '../telegram';

type Paso = 'catalogo' | 'entrega' | 'enviado';

const mensajeDe = (e: unknown) => (e instanceof ErrorApi ? e.message : 'No se pudo conectar. Intenta de nuevo.');

export function PedidoCliente({ negocioId }: { negocioId: string }) {
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [cerrado, setCerrado] = useState<string | null>(null);
  const [carrito, setCarrito] = useState<Record<string, number>>({});
  const [paso, setPaso] = useState<Paso>('catalogo');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.catalogoCliente(negocioId).then(setProductos).catch((e) => setError(mensajeDe(e)));
    // Suscripción y horario se revisan al empezar, como en el chat (SPEC-004 RF-006, RF-007).
    api.iniciarPedido(negocioId).catch((e) => setCerrado(mensajeDe(e)));
  }, [negocioId]);

  const unidades = useMemo(() => Object.values(carrito).reduce((a, b) => a + b, 0), [carrito]);
  const items = Object.entries(carrito).map(([productoId, cantidad]) => ({ productoId, cantidad }));

  const cambiar = (productoId: string, delta: number) =>
    setCarrito((c) => {
      const cantidad = (c[productoId] ?? 0) + delta;
      const nuevo = { ...c };
      if (cantidad > 0) nuevo[productoId] = cantidad;
      else delete nuevo[productoId];
      return nuevo;
    });

  if (error && !productos) return <Aviso texto={error} />;
  if (!productos) return <Cargando />;
  if (paso === 'enviado') {
    return <Aviso texto="Listo. Vuelve al chat del bot y toca «Enviar punto de entrega» para ver el resumen y confirmar tu pedido." />;
  }
  if (paso === 'entrega') {
    return <Entrega negocioId={negocioId} items={items} alVolver={() => setPaso('catalogo')} alEnviar={() => { setPaso('enviado'); cerrar(); }} />;
  }

  return (
    <main className="pantalla con-barra">
      <h1>Catálogo</h1>
      {cerrado && <p className="aviso-cerrado" data-testid="cerrado">{cerrado}</p>}
      {!productos.length && <p>El negocio aún no tiene productos disponibles.</p>}
      {porCategoria(productos).map(([categoria, lista]) => (
        <section key={categoria}>
          <h2>{categoria}</h2>
          {lista.map((p) => (
            <article key={p.productoId} className={`producto${p.disponible ? '' : ' agotado'}`} data-testid={`producto-${p.nombre}`}>
              <FotoProducto negocioId={negocioId} productoId={p.productoId} nombre={p.nombre} conImagen={p.conImagen} />
              <div className="datos">
                <strong>{p.nombre}</strong>
                {p.descripcion && <small>{p.descripcion}</small>}
                <span>{p.disponible ? pesos(p.precio) : 'Agotado'}</span>
                {p.disponible && p.maximo !== undefined && (carrito[p.productoId] ?? 0) >= p.maximo && <small data-testid={`quedan-${p.nombre}`}>Quedan {p.maximo}</small>}
              </div>
              {p.disponible && (
                <div className="cantidad">
                  <button aria-label={`Quitar ${p.nombre}`} disabled={!carrito[p.productoId]} onClick={() => cambiar(p.productoId, -1)}>−</button>
                  <span data-testid={`cantidad-${p.nombre}`}>{carrito[p.productoId] ?? 0}</span>
                  <button aria-label={`Agregar ${p.nombre}`} disabled={(carrito[p.productoId] ?? 0) >= (p.maximo ?? Number.POSITIVE_INFINITY)} onClick={() => cambiar(p.productoId, 1)}>+</button>
                </div>
              )}
            </article>
          ))}
        </section>
      ))}
      <footer className="barra">
        <button className="boton bloque" disabled={!unidades || !!cerrado} onClick={() => setPaso('entrega')} data-testid="continuar">
          {unidades ? `Continuar con ${unidades} ${unidades === 1 ? 'producto' : 'productos'}` : 'Agrega productos'}
        </button>
      </footer>
    </main>
  );
}

function Entrega({ negocioId, items, alVolver, alEnviar }: {
  negocioId: string;
  items: { productoId: string; cantidad: number }[];
  alVolver: () => void;
  alEnviar: () => void;
}) {
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [formas, setFormas] = useState<FormaPago[]>([]);
  const [zonaId, setZonaId] = useState('');
  const [direccion, setDireccion] = useState('');
  const [referencias, setReferencias] = useState('');
  const [formaPagoId, setFormaPagoId] = useState('');
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api.zonas(negocioId).then(setZonas).catch((e) => setError(mensajeDe(e)));
    api.formasPago(negocioId).then(setFormas).catch((e) => setError(mensajeDe(e)));
  }, [negocioId]);

  useEffect(() => {
    setCotizacion(null);
    if (!zonaId) return;
    api.cotizar(negocioId, items, zonaId).then((c) => { setCotizacion(c); setError(null); }).catch((e) => setError(mensajeDe(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zonaId, negocioId]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await api.continuarEnChat(negocioId, { items, zonaId, direccion, referencias: referencias || undefined, formaPagoId });
      alEnviar();
    } catch (err) {
      setError(mensajeDe(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="pantalla">
      <button className="enlace" onClick={alVolver}>← Volver al catálogo</button>
      <h1>Entrega</h1>
      <form onSubmit={enviar} className="formulario">
        <label>
          Barrio
          <select required value={zonaId} onChange={(e) => setZonaId(e.target.value)} data-testid="zona">
            <option value="">Elige el barrio</option>
            {zonas.map((z) => <option key={z.zonaId} value={z.zonaId}>{`${z.nombreBarrio} (domicilio ${pesos(z.tarifa)})`}</option>)}
          </select>
        </label>
        <label>
          Dirección
          <input required maxLength={200} value={direccion} onChange={(e) => setDireccion(e.target.value)} data-testid="direccion" />
        </label>
        <label>
          Referencias (opcional)
          <input maxLength={200} value={referencias} onChange={(e) => setReferencias(e.target.value)} placeholder="Por ejemplo, casa azul" data-testid="referencias" />
        </label>
        <label>
          Forma de pago
          <select required value={formaPagoId} onChange={(e) => setFormaPagoId(e.target.value)} data-testid="pago">
            <option value="">Elige cómo pagar</option>
            {formas.map((f) => <option key={f.formaPagoId} value={f.formaPagoId}>{f.nombre}</option>)}
          </select>
        </label>
        {cotizacion && (
          <dl className="totales" data-testid="totales">
            <dt>Productos</dt><dd>{pesos(cotizacion.subtotal)}</dd>
            <dt>Domicilio</dt><dd>{pesos(cotizacion.tarifa)}</dd>
            <dt>Total</dt><dd><strong>{pesos(cotizacion.total)}</strong></dd>
          </dl>
        )}
        <MensajeError texto={error} />
        <p className="nota">El punto exacto de entrega lo compartes en el chat con el botón de ubicación de Telegram; allí verás el resumen y confirmarás.</p>
        <button className="boton bloque" type="submit" disabled={enviando || !cotizacion} data-testid="continuar-chat">
          {enviando ? 'Enviando…' : 'Continuar en el chat'}
        </button>
      </form>
    </main>
  );
}
