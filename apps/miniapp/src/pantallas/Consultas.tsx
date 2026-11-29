/**
 * Personal del negocio: historial filtrable y trazabilidad (administrador y empleado) y reportes (solo administrador),
 * SPEC-007 REQ-018 y REQ-019; recorrido de un pedido terminado (solo administrador, SPEC-006 REQ-020).
 * Todo lo calcula y lo autoriza el backend; aquí solo se muestran los datos.
 */
import { lazy, Suspense, useEffect, useState } from 'react';
import { Conteo, ErrorApi, FilaHistorial, OpcionesFiltro, Rango, Recorrido, ReporteEstados, ReporteVentas, ReporteZonas, Trazabilidad, consultas, pesos } from '../api';
import { Aviso, Cargando, MensajeError } from '../componentes';
import { horaColombia } from '../mapa';

const Mapa = lazy(() => import('../mapa').then((m) => ({ default: m.Mapa })));

const mensajeDe = (e: unknown) => (e instanceof ErrorApi ? e.message : 'No se pudo conectar. Intenta de nuevo.');

export const NOMBRES_ESTADO: Record<string, string> = {
  RECIBIDO: 'Recibido', EN_PREPARACION: 'En preparación', LISTO_PARA_RECOGER: 'Listo para recoger', RECOGIDO: 'Recogido',
  EN_CAMINO: 'En camino', ENTREGADO: 'Entregado', CON_NOVEDAD: 'Con novedad', CANCELADO: 'Cancelado', RECHAZADO: 'Rechazado',
};
const NOMBRES_ORIGEN: Record<string, string> = { BOT: 'Cliente por el bot', NEGOCIO_DOMICILIO: 'Negocio, a domicilio', NEGOCIO_LOCAL: 'Negocio, en el local' };
const FINALES = ['ENTREGADO', 'CON_NOVEDAD', 'CANCELADO', 'RECHAZADO'];
/** SPEC-007 RF-010: confirmación del cliente de un pedido entregado. */
const NOMBRES_CONFIRMACION: Record<string, string> = {
  CONFIRMADO: 'confirmado por el cliente', NO_RECIBIDO: 'el cliente dice que no lo recibió', SIN_CONFIRMAR: 'sin confirmar por el cliente', NO_APLICA: 'no aplica',
};
const textoConfirmacion = (c: string, en: string | null) => `${NOMBRES_CONFIRMACION[c] ?? c}${en ? ` (${fechaColombia(en)} ${horaColombia(en)})` : ''}`;

/** Fecha de hoy en Colombia (UTC-5), AAAA-MM-DD. */
const hoy = () => new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10);
const fechaColombia = (iso: string) => new Date(new Date(iso).getTime() - 5 * 3600_000).toISOString().slice(0, 10);
const conteo = (c: Conteo) => Object.entries(c).map(([estado, n]) => `${NOMBRES_ESTADO[estado] ?? estado}: ${n}`).join(' · ');

type Pestana = 'historial' | 'reportes';

export function Consultas({ negocioId, esAdmin, inicial }: { negocioId: string; esAdmin: boolean; inicial: Pestana }) {
  const [pestana, setPestana] = useState<Pestana>(esAdmin ? inicial : 'historial');
  return (
    <main className="pantalla">
      <div className="fila" role="tablist">
        <button role="tab" aria-selected={pestana === 'historial'} className={`boton ${pestana === 'historial' ? '' : 'secundario'}`} onClick={() => setPestana('historial')}>Historial</button>
        {esAdmin && (
          <button role="tab" aria-selected={pestana === 'reportes'} className={`boton ${pestana === 'reportes' ? '' : 'secundario'}`} onClick={() => setPestana('reportes')}>Reportes</button>
        )}
      </div>
      {pestana === 'historial' ? <Historial negocioId={negocioId} esAdmin={esAdmin} /> : <Reportes negocioId={negocioId} />}
    </main>
  );
}

function Fechas({ rango, alCambiar }: { rango: Rango; alCambiar: (r: Rango) => void }) {
  return (
    <div className="fila">
      <label>Desde<input type="date" value={rango.desde} onChange={(e) => alCambiar({ ...rango, desde: e.target.value })} /></label>
      <label>Hasta<input type="date" value={rango.hasta} onChange={(e) => alCambiar({ ...rango, hasta: e.target.value })} /></label>
    </div>
  );
}

function Historial({ negocioId, esAdmin }: { negocioId: string; esAdmin: boolean }) {
  const [rango, setRango] = useState<Rango>({ desde: hoy(), hasta: hoy() });
  const [estado, setEstado] = useState('');
  const [origen, setOrigen] = useState('');
  const [zona, setZona] = useState('');
  const [domiciliario, setDomiciliario] = useState('');
  const [opciones, setOpciones] = useState<OpcionesFiltro | null>(null);
  const [filas, setFilas] = useState<FilaHistorial[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<string | null>(null);

  useEffect(() => {
    consultas.opciones(negocioId).then(setOpciones).catch(() => setOpciones({ zonas: [], domiciliarios: [] }));
  }, [negocioId]);

  useEffect(() => {
    let vigente = true;
    setError(null);
    consultas.historial(negocioId, { desde: rango.desde, hasta: rango.hasta, estado, origen, zona, domiciliario })
      .then((r) => vigente && setFilas(r.pedidos))
      .catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [negocioId, rango.desde, rango.hasta, estado, origen, zona, domiciliario]);

  if (abierto) return <DetallePedido negocioId={negocioId} pedidoId={abierto} esAdmin={esAdmin} alVolver={() => setAbierto(null)} />;

  return (
    <section>
      <h1>Historial</h1>
      <Fechas rango={rango} alCambiar={setRango} />
      <div className="formulario">
        <label>Estado
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(NOMBRES_ESTADO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Origen
          <select value={origen} onChange={(e) => setOrigen(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(NOMBRES_ORIGEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Zona
          <select value={zona} onChange={(e) => setZona(e.target.value)}>
            <option value="">Todas</option>
            {opciones?.zonas.map((z) => <option key={z.zonaId} value={z.zonaId}>{z.nombre}</option>)}
          </select>
        </label>
        <label>Domiciliario
          <select value={domiciliario} onChange={(e) => setDomiciliario(e.target.value)}>
            <option value="">Todos</option>
            {opciones?.domiciliarios.map((d) => <option key={d.telegramId} value={d.telegramId}>{d.nombre}</option>)}
          </select>
        </label>
      </div>
      <MensajeError texto={error} />
      {!filas && !error && <p className="nota">Cargando…</p>}
      {filas && !filas.length && <p className="nota">No hay pedidos con esos filtros.</p>}
      {filas?.map((f) => (
        <button key={f.pedidoId} className="producto bloque" style={{ width: '100%', textAlign: 'left', border: 0 }} data-testid="fila-historial" onClick={() => setAbierto(f.pedidoId)}>
          <div className="datos">
            <strong>Pedido {f.numero} · {NOMBRES_ESTADO[f.estado] ?? f.estado}</strong>
            <small>{fechaColombia(f.creadoEn)} {horaColombia(f.creadoEn)} · {NOMBRES_ORIGEN[f.origen]}{f.zona ? ` · ${f.zona}` : ''}</small>
            <small>{f.cliente}{f.domiciliario ? ` · ${f.domiciliario}` : ''}</small>
            {f.estado === 'ENTREGADO' && f.confirmacion !== 'NO_APLICA' && <small data-testid="confirmacion">{textoConfirmacion(f.confirmacion, f.confirmacionEn)}</small>}
          </div>
          <span>{pesos(f.total)}</span>
        </button>
      ))}
    </section>
  );
}

function DetallePedido({ negocioId, pedidoId, esAdmin, alVolver }: { negocioId: string; pedidoId: string; esAdmin: boolean; alVolver: () => void }) {
  const [t, setT] = useState<Trazabilidad | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verRecorrido, setVerRecorrido] = useState(false);

  useEffect(() => {
    consultas.trazabilidad(negocioId, pedidoId).then(setT).catch((e) => setError(mensajeDe(e)));
  }, [negocioId, pedidoId]);

  if (error) return <section><button className="enlace" onClick={alVolver}>← Volver</button><MensajeError texto={error} /></section>;
  if (!t) return <Cargando />;
  return (
    <section>
      <button className="enlace" onClick={alVolver}>← Volver al historial</button>
      <h1>Pedido {t.numero}</h1>
      <p className="nota">{NOMBRES_ESTADO[t.estado]} · {NOMBRES_ORIGEN[t.origen]}{t.zona ? ` · ${t.zona}` : ''} · {t.cliente} · {pesos(t.total)}</p>
      {t.estado === 'ENTREGADO' && <p className="nota">Cobro confirmado al entregar: {t.cobradoConfirmado ? 'sí' : 'no aplica o no'}</p>}
      {t.estado === 'ENTREGADO' && <p className="nota">Recibido: {textoConfirmacion(t.confirmacion, t.confirmacionEn)}</p>}
      <ol className="leyenda">
        {t.eventos.map((e, i) => (
          <li key={i} data-testid="evento">
            <strong>{NOMBRES_ESTADO[e.estado] ?? e.estado}</strong> · {fechaColombia(e.fechaHora)} {horaColombia(e.fechaHora)} · {e.responsable}
            {e.motivo ? <div className="nota">{e.motivo}</div> : null}
          </li>
        ))}
      </ol>
      {esAdmin && FINALES.includes(t.estado) && !verRecorrido && (
        <button className="boton secundario" onClick={() => setVerRecorrido(true)}>Ver recorrido</button>
      )}
      {verRecorrido && <RecorridoPedido pedidoId={pedidoId} />}
    </section>
  );
}

function RecorridoPedido({ pedidoId }: { pedidoId: string }) {
  const [r, setR] = useState<Recorrido | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    consultas.recorrido(pedidoId).then(setR).catch((e) => setError(mensajeDe(e)));
  }, [pedidoId]);
  if (error) return <MensajeError texto={error} />;
  if (!r) return <p className="nota">Cargando el recorrido…</p>;
  if (!r.disponible) return <Aviso texto={r.aviso ?? 'El recorrido ya no está disponible.'} />;
  const marcas = [
    ...(r.puntos.length ? [{ id: 'fin', tipo: 'domiciliario' as const, etiqueta: 'Último punto', ...r.puntos[r.puntos.length - 1] }] : []),
    ...(r.entrega ? [{ id: 'entrega', tipo: 'entrega' as const, etiqueta: 'Punto de entrega', ...r.entrega }] : []),
  ];
  return (
    <div>
      <h2>Recorrido</h2>
      <Suspense fallback={<p className="nota">Cargando el mapa…</p>}>
        <Mapa marcas={marcas} ruta={r.puntos.map((x) => [x.lng, x.lat] as [number, number])} />
      </Suspense>
      <p className="nota" data-testid="puntos-recorrido">{r.puntos.length} puntos, de {horaColombia(r.puntos[0]?.fechaHora ?? r.finalizadoEn)} a {horaColombia(r.finalizadoEn)}.</p>
    </div>
  );
}

function Reportes({ negocioId }: { negocioId: string }) {
  const [rango, setRango] = useState<Rango>({ desde: hoy(), hasta: hoy() });
  const [estados, setEstados] = useState<ReporteEstados | null>(null);
  const [zonas, setZonas] = useState<ReporteZonas | null>(null);
  const [ventas, setVentas] = useState<ReporteVentas | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    setError(null);
    Promise.all([consultas.estados(negocioId, rango), consultas.zonas(negocioId, rango), consultas.ventas(negocioId, rango)])
      .then(([e, z, v]) => { if (vigente) { setEstados(e); setZonas(z); setVentas(v); } })
      .catch((e) => vigente && setError(mensajeDe(e)));
    return () => { vigente = false; };
  }, [negocioId, rango.desde, rango.hasta]);

  return (
    <section>
      <h1>Reportes</h1>
      <Fechas rango={rango} alCambiar={setRango} />
      <MensajeError texto={error} />
      {!estados && !error && <p className="nota">Cargando…</p>}
      {estados && (
        <div data-testid="reporte-estados">
          <h2>Pedidos por estado</h2>
          <p>Total: {estados.total}</p>
          <p className="nota">{conteo(estados.porEstado) || 'Sin pedidos en el período.'}</p>
          {estados.porDia?.map((d) => (
            <p key={d.fecha} className="nota" data-testid="dia">{d.fecha}: {d.total} — {conteo(d.porEstado)}</p>
          ))}
        </div>
      )}
      {zonas && (
        <div data-testid="reporte-zonas">
          <h2>Domicilios por zona (solo entregados suman)</h2>
          {!zonas.zonas.length && <p className="nota">Sin pedidos a domicilio en el período.</p>}
          {zonas.zonas.map((z) => (
            <p key={z.zonaId}>
              <strong>{z.nombre}</strong>: {z.entregados} entregados · {pesos(z.valorTarifas)} en tarifas
              {Object.keys(z.otrosEstados).length ? <span className="nota"> · {conteo(z.otrosEstados)}</span> : null}
            </p>
          ))}
        </div>
      )}
      {ventas && (
        <div data-testid="reporte-ventas">
          <h2>Ventas del catálogo (pedidos entregados)</h2>
          {ventas.aviso && <p className="nota">{ventas.aviso}</p>}
          {ventas.productos.map((p) => (
            <p key={p.productoId} data-testid="producto-vendido">
              <strong>{p.nombre}</strong>{p.desactivado ? ' (desactivado)' : ''}: {p.unidades} unidades · {pesos(p.valor)}
            </p>
          ))}
          {Object.keys(ventas.noEntregados).length ? <p className="nota">No entregados: {conteo(ventas.noEntregados)}</p> : null}
        </div>
      )}
    </section>
  );
}
