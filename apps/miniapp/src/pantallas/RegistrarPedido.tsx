/**
 * Personal del negocio: registra un pedido que llegó por otro canal (SPEC-009 REQ-015). El backend valida todo, calcula
 * el total y guarda el pedido directamente «en preparación»; la Mini App solo arma el formulario y marca el punto.
 */
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Cotizacion, DatosRegistro, ErrorApi, PedidoNegocio, Punto, api, pesos } from '../api';
import { Aviso, Cargando, MensajeError } from '../componentes';

const SelectorPunto = lazy(() => import('../mapa').then((m) => ({ default: m.SelectorPunto })));

const mensajeDe = (e: unknown) => (e instanceof ErrorApi ? e.message : 'No se pudo conectar. Intenta de nuevo.');

interface ItemLibre {
  id: number;
  descripcion: string;
  valor: string;
}

export function RegistrarPedido({ negocioId }: { negocioId: string }) {
  const [datos, setDatos] = useState<DatosRegistro | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tipo, setTipo] = useState<'DOMICILIO' | 'LOCAL'>('DOMICILIO');
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [libres, setLibres] = useState<ItemLibre[]>([]);
  const [formaPagoId, setFormaPagoId] = useState('');
  const [zonaId, setZonaId] = useState('');
  const [direccion, setDireccion] = useState('');
  const [referencias, setReferencias] = useState('');
  const [telefono, setTelefono] = useState('');
  const [punto, setPunto] = useState<Punto | null>(null);
  const [autoriza, setAutoriza] = useState(false);
  const [verAviso, setVerAviso] = useState(false);
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [creado, setCreado] = useState<string | null>(null);

  useEffect(() => {
    api.datosRegistro(negocioId).then(setDatos).catch((e) => setError(mensajeDe(e)));
  }, [negocioId]);

  const aDomicilio = tipo === 'DOMICILIO';
  const items = useMemo<PedidoNegocio['items']>(() => [
    ...Object.entries(cantidades).map(([productoId, cantidad]) => ({ productoId, cantidad })),
    ...libres.filter((l) => l.descripcion.trim() && Number(l.valor) > 0).map((l) => ({ descripcion: l.descripcion.trim(), valor: Math.round(Number(l.valor)) })),
  ], [cantidades, libres]);

  const pedido: PedidoNegocio = {
    tipo, items, formaPagoId, autorizacionDatos: autoriza,
    ...(aDomicilio ? { zonaId, direccion, referencias: referencias || undefined, punto: punto ?? undefined } : {}),
    ...(telefono.trim() ? { telefono: telefono.trim() } : {}),
  };
  const conDatos = !!telefono.trim() || (aDomicilio && !!direccion.trim());

  // El total lo calcula el backend cada vez que cambia el consumo o la zona.
  const claveTotal = JSON.stringify([tipo, items, aDomicilio ? zonaId : '']);
  useEffect(() => {
    if (!items.length) return setCotizacion(null);
    let vigente = true;
    api.cotizarPedidoNegocio(negocioId, pedido)
      .then((c) => vigente && setCotizacion(c))
      .catch(() => vigente && setCotizacion(null));
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveTotal, negocioId]);

  const falta = !items.length ? 'Agrega al menos un producto o un valor libre'
    : !formaPagoId ? 'Elige la forma de pago'
      : aDomicilio && !zonaId ? 'Elige la zona'
        : aDomicilio && !direccion.trim() ? 'Escribe la dirección'
          : aDomicilio && !telefono.trim() ? 'Escribe el teléfono del cliente'
            : aDomicilio && !punto ? 'Falta marcar el punto de entrega'
              : conDatos && !autoriza ? 'Marca la casilla de autorización del cliente'
                : null;

  if (error && !datos) return <Aviso texto={error} />;
  if (!datos) return <Cargando />;
  if (creado) return <Aviso texto={creado} />;

  const cambiar = (productoId: string, delta: number) =>
    setCantidades((c) => {
      const cantidad = (c[productoId] ?? 0) + delta;
      const nuevo = { ...c };
      if (cantidad > 0) nuevo[productoId] = cantidad;
      else delete nuevo[productoId];
      return nuevo;
    });

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      const r = await api.registrarPedidoNegocio(negocioId, pedido);
      setCreado(`Pedido ${r.numero} registrado «en preparación». Lo ves en /pedidos del bot.`);
    } catch (e) {
      setError(mensajeDe(e));
      setConfirmando(false);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main className="pantalla con-barra">
      <h1>Registrar pedido</h1>
      <fieldset className="fila" aria-label="Tipo de pedido">
        <label><input type="radio" name="tipo" checked={aDomicilio} onChange={() => setTipo('DOMICILIO')} /> A domicilio</label>
        <label><input type="radio" name="tipo" checked={!aDomicilio} onChange={() => setTipo('LOCAL')} /> En el local</label>
      </fieldset>

      <h2>Productos</h2>
      {datos.productos.map((p) => (
        <div key={p.productoId} className={`producto${p.disponible ? '' : ' agotado'}`}>
          <div className="datos"><strong>{p.nombre}</strong><small>{p.disponible ? pesos(p.precio) : 'Agotado'}</small></div>
          {p.disponible && (
            <div className="cantidad">
              <button type="button" aria-label={`Quitar ${p.nombre}`} disabled={!cantidades[p.productoId]} onClick={() => cambiar(p.productoId, -1)}>−</button>
              <span>{cantidades[p.productoId] ?? 0}</span>
              <button type="button" aria-label={`Agregar ${p.nombre}`} data-testid={`mas-${p.productoId}`} onClick={() => cambiar(p.productoId, 1)}>+</button>
            </div>
          )}
        </div>
      ))}

      <h2>Valores libres</h2>
      {libres.map((l) => (
        <div key={l.id} className="fila">
          <input aria-label="Descripción del valor libre" maxLength={80} placeholder="Descripción" value={l.descripcion}
            onChange={(e) => setLibres((ls) => ls.map((x) => (x.id === l.id ? { ...x, descripcion: e.target.value } : x)))} />
          <input aria-label="Valor en pesos" inputMode="numeric" placeholder="Valor" value={l.valor}
            onChange={(e) => setLibres((ls) => ls.map((x) => (x.id === l.id ? { ...x, valor: e.target.value.replace(/\D/g, '') } : x)))} />
          <button type="button" className="boton secundario" onClick={() => setLibres((ls) => ls.filter((x) => x.id !== l.id))}>Quitar</button>
        </div>
      ))}
      <button type="button" className="enlace" onClick={() => setLibres((ls) => [...ls, { id: Date.now(), descripcion: '', valor: '' }])}>+ Agregar un valor libre</button>

      <div className="formulario">
        <label>Forma de pago
          <select value={formaPagoId} onChange={(e) => setFormaPagoId(e.target.value)}>
            <option value="">Elige…</option>
            {datos.formasPago.map((f) => <option key={f.formaPagoId} value={f.formaPagoId}>{f.nombre}</option>)}
          </select>
        </label>
        {aDomicilio && (
          <>
            <label>Zona
              <select value={zonaId} onChange={(e) => setZonaId(e.target.value)}>
                <option value="">Elige…</option>
                {datos.zonas.map((z) => <option key={z.zonaId} value={z.zonaId}>{z.nombre} · {pesos(z.tarifa)}</option>)}
              </select>
            </label>
            <label>Dirección<input value={direccion} onChange={(e) => setDireccion(e.target.value)} autoComplete="off" /></label>
            <label>Referencias (opcional)<input value={referencias} onChange={(e) => setReferencias(e.target.value)} autoComplete="off" /></label>
          </>
        )}
        <label>Teléfono del cliente{aDomicilio ? '' : ' (opcional)'}
          <input value={telefono} onChange={(e) => setTelefono(e.target.value)} inputMode="tel" autoComplete="off" />
        </label>
        {aDomicilio && (
          <Suspense fallback={<p className="nota">Cargando el mapa…</p>}>
            <SelectorPunto punto={punto} alElegir={setPunto} />
          </Suspense>
        )}
        {conDatos && (
          <div>
            <label className="fila">
              <input type="checkbox" checked={autoriza} onChange={(e) => setAutoriza(e.target.checked)} style={{ width: 'auto' }} />
              El cliente autorizó el tratamiento de sus datos: le leí el aviso (versión {datos.aviso.version})
            </label>
            <button type="button" className="enlace" onClick={() => setVerAviso((v) => !v)}>{verAviso ? 'Ocultar el aviso' : 'Leer el aviso'}</button>
            {verAviso && <p className="nota">{datos.aviso.texto}</p>}
          </div>
        )}
      </div>

      <MensajeError texto={error} />
      <div className="barra">
        <p data-testid="total">
          {cotizacion ? `Total ${pesos(cotizacion.total)}${cotizacion.tarifa ? ` (domicilio ${pesos(cotizacion.tarifa)})` : ''}` : 'Total —'}
        </p>
        {falta && <p className="nota">{falta}</p>}
        <button className="boton bloque" disabled={!!falta || guardando} onClick={() => setConfirmando(true)}>Guardar</button>
      </div>

      {confirmando && (
        <div className="fondo" role="dialog" aria-modal="true">
          <div className="dialogo">
            <p>¿Registrar el pedido {aDomicilio ? 'a domicilio' : 'en el local'} por {cotizacion ? pesos(cotizacion.total) : '—'}? Quedará «en preparación».</p>
            <div className="fila">
              <button className="boton secundario" onClick={() => setConfirmando(false)}>Volver</button>
              <button className="boton" disabled={guardando} onClick={() => void guardar()}>Confirmar</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
