/**
 * Pantallas de mapa del incremento 3 (SPEC-006): seguimiento del cliente (RF-057, BR-023), monitoreo del negocio (RF-058)
 * y ruta del domiciliario (RF-061) con el aviso obligatorio de rutas de Mapbox (DEC-E116). Lo que se muestra lo decide la API.
 */
import { useMemo, useRef, useState } from 'react';
import { DomiciliarioEnRuta, ErrorApi, Punto, VistaSeguimiento, api } from '../api';
import { Aviso, Cargando, MensajeError } from '../componentes';
import { Mapa, Marca, TOKEN_MAPBOX, horaColombia, useConsultaPeriodica } from '../mapa';

const mensajeDe = (e: unknown) => (e instanceof ErrorApi ? e.message : 'No se pudo conectar. Intenta de nuevo.');
const CADA_MS = 4000;

const ESTADOS: Record<string, string> = {
  RECIBIDO: 'recibido', EN_PREPARACION: 'en preparación', LISTO_PARA_RECOGER: 'listo para recoger', RECOGIDO: 'recogido',
  EN_CAMINO: 'en camino', ENTREGADO: 'entregado', CON_NOVEDAD: 'con novedad', CANCELADO: 'cancelado', RECHAZADO: 'rechazado',
};

/** Cliente: posición de su domiciliario y su punto de entrega mientras el pedido va «en camino». */
export function SeguimientoCliente({ pedidoId }: { pedidoId: string }) {
  const [vista, setVista] = useState<VistaSeguimiento | null>(null);
  const [error, setError] = useState<string | null>(null);
  useConsultaPeriodica(async () => {
    try {
      setVista(await api.seguimiento(pedidoId));
      setError(null);
    } catch (e) {
      setError(mensajeDe(e));
    }
  }, CADA_MS);

  const marcas = useMemo<Marca[]>(() => {
    if (!vista) return [];
    const lista: Marca[] = [];
    if (vista.domiciliario) lista.push({ id: 'domiciliario', tipo: 'domiciliario', etiqueta: 'Domiciliario', ...vista.domiciliario });
    if (vista.entrega) lista.push({ id: 'entrega', tipo: 'entrega', etiqueta: 'Punto de entrega', ...vista.entrega });
    return lista;
  }, [vista]);

  if (!vista) return error ? <Aviso texto={error} /> : <Cargando />;
  if (vista.finalizado) {
    return <main className="pantalla centro" data-testid="servicio-finalizado"><p>El servicio terminó: tu pedido {vista.numero} quedó {ESTADOS[vista.estado] ?? vista.estado}. El mapa ya no está disponible.</p></main>;
  }
  if (vista.estado !== 'EN_CAMINO') {
    return <Aviso texto={`Tu pedido ${vista.numero} está ${ESTADOS[vista.estado] ?? vista.estado}. Verás el mapa cuando salga en camino.`} />;
  }
  return (
    <main className="pantalla">
      <h1>Pedido {vista.numero} en camino</h1>
      <MensajeError texto={error} />
      <Mapa marcas={marcas} />
      <ul className="leyenda">
        {vista.domiciliario ? (
          <li data-testid="posicion-domiciliario" data-lat={vista.domiciliario.lat} data-lng={vista.domiciliario.lng}>
            Domiciliario · <span data-testid="hora-posicion">actualizado a las {horaColombia(vista.domiciliario.recibidaEn)}</span>
            {vista.domiciliario.senalInterrumpida && <strong> · sin señal por ahora</strong>}
          </li>
        ) : <li>Esperando la ubicación del domiciliario…</li>}
        {vista.entrega && <li data-testid="punto-entrega" data-lat={vista.entrega.lat} data-lng={vista.entrega.lng}>Tu punto de entrega</li>}
      </ul>
    </main>
  );
}

/** Administrador y empleados: todos los domiciliarios del negocio con pedidos «en camino». */
export function Monitoreo({ negocioId }: { negocioId: string }) {
  const [lista, setLista] = useState<DomiciliarioEnRuta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useConsultaPeriodica(async () => {
    try {
      setLista(await api.monitoreo(negocioId));
      setError(null);
    } catch (e) {
      setError(mensajeDe(e));
    }
  }, CADA_MS);
  const marcas = useMemo<Marca[]>(
    () => (lista ?? []).filter((d) => d.posicion).map((d) => ({ id: d.pedidoId, tipo: 'domiciliario', etiqueta: `${d.nombreCuenta} · pedido ${d.numero}`, ...d.posicion! })),
    [lista],
  );
  if (!lista) return error ? <Aviso texto={error} /> : <Cargando />;
  return (
    <main className="pantalla">
      <h1>Domiciliarios en ruta</h1>
      <MensajeError texto={error} />
      {!lista.length && <p>Ningún domiciliario va en camino ahora.</p>}
      <Mapa marcas={marcas} />
      <ul className="leyenda">
        {lista.map((d) => (
          <li key={d.pedidoId} data-testid={`en-ruta-${d.numero}`}>
            <strong>{d.nombreCuenta}</strong> · pedido {d.numero}
            {d.posicion ? ` · ${horaColombia(d.posicion.recibidaEn)}` : ' · sin ubicación'}
            {d.senalInterrumpida && <span className="error"> · señal interrumpida</span>}
          </li>
        ))}
      </ul>
    </main>
  );
}

/** Distancia aproximada en metros entre dos puntos (para no pedir la ruta de nuevo por movimientos pequeños). */
function metros(a: Punto, b: Punto): number {
  const r = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

/** Domiciliario: ruta desde su posición en vivo hasta el punto de entrega (Mapbox Directions, RF-061). */
export function RutaDomiciliario({ pedidoId }: { pedidoId: string }) {
  const [origen, setOrigen] = useState<(Punto & { recibidaEn: string }) | null>(null);
  const [destino, setDestino] = useState<Punto | null>(null);
  const [ruta, setRuta] = useState<{ linea: [number, number][]; km: number; min: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ultimaRuta = useRef<Punto | null>(null);

  useConsultaPeriodica(async () => {
    try {
      const r = await api.ruta(pedidoId);
      setOrigen(r.origen);
      setDestino(r.destino);
      setError(null);
      // Se pide la ruta al empezar y cuando se ha movido más de 50 m (cuota de la API de rutas).
      if (!ultimaRuta.current || metros(ultimaRuta.current, r.origen) > 50) {
        ultimaRuta.current = r.origen;
        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${r.origen.lng},${r.origen.lat};${r.destino.lng},${r.destino.lat}` +
          `?geometries=geojson&overview=full&access_token=${encodeURIComponent(TOKEN_MAPBOX)}`;
        const respuesta = await fetch(url).then((x) => x.json());
        const primera = respuesta?.routes?.[0];
        if (primera) setRuta({ linea: primera.geometry.coordinates, km: primera.distance / 1000, min: Math.round(primera.duration / 60) });
        else setError('No se pudo calcular la ruta; sigue el punto de entrega en el mapa.');
      }
    } catch (e) {
      setError(mensajeDe(e));
    }
  }, CADA_MS);

  const marcas = useMemo<Marca[]>(() => [
    ...(origen ? [{ id: 'yo', tipo: 'domiciliario' as const, etiqueta: 'Tú', ...origen }] : []),
    ...(destino ? [{ id: 'entrega', tipo: 'entrega' as const, etiqueta: 'Punto de entrega', ...destino }] : []),
  ], [origen, destino]);

  if (!origen && !error) return <Cargando />;
  return (
    <main className="pantalla">
      <h1>Ruta de entrega</h1>
      <MensajeError texto={error} />
      <p className="aviso-rutas" data-testid="aviso-rutas">
        Las indicaciones de ruta no reemplazan la información de la vía: respeta siempre las señales y las normas de tránsito.
      </p>
      {ruta && (
        <p data-testid="resumen-ruta">
          {ruta.km.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km · {ruta.min} min aprox.
        </p>
      )}
      <Mapa marcas={marcas} ruta={ruta?.linea} />
    </main>
  );
}
