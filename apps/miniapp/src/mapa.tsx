/**
 * Mapa con Mapbox GL JS (ADR-006, DEC-E116). Se carga aparte para no pesar en las pantallas sin mapa. Si no hay token o
 * el celular no soporta WebGL, no se dibuja el mapa, pero la pantalla sigue mostrando los datos en texto.
 */
import { useEffect, useRef, useState } from 'react';
import type { Map as MapaMapbox, Marker } from 'mapbox-gl';
import { Punto } from './api';

export const TOKEN_MAPBOX = (import.meta.env.VITE_MAPBOX_TOKEN ?? '').trim();

export interface Marca extends Punto {
  id: string;
  tipo: 'domiciliario' | 'entrega';
  etiqueta: string;
}

export function Mapa({ marcas, ruta }: { marcas: Marca[]; ruta?: [number, number][] }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaMapbox | null>(null);
  const marcadores = useRef(new Map<string, Marker>());
  const [disponible, setDisponible] = useState(!!TOKEN_MAPBOX);
  const [listo, setListo] = useState(false);
  // El mapa se encuadra solo al abrirlo (o cuando aparece un punto nuevo); si la persona lo mueve o hace zoom, se respeta
  // su vista aunque lleguen posiciones nuevas cada pocos segundos. El botón «Centrar» vuelve a encuadrar.
  const encuadrados = useRef('');
  const movidoPorPersona = useRef(false);
  const marcasActuales = useRef(marcas);
  marcasActuales.current = marcas;

  const encuadrar = (m: MapaMapbox, lista: Marca[]) => {
    if (!lista.length) return;
    if (lista.length === 1) {
      m.jumpTo({ center: [lista[0].lng, lista[0].lat], zoom: Math.max(m.getZoom(), 15) });
      return;
    }
    const lngs = lista.map((x) => x.lng);
    const lats = lista.map((x) => x.lat);
    m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 60, maxZoom: 16, duration: 0 });
  };

  // Crear el mapa una sola vez.
  useEffect(() => {
    if (!TOKEN_MAPBOX || !contenedor.current) return;
    let cancelado = false;
    import('mapbox-gl')
      .then(async ({ default: mapboxgl }) => {
        await import('mapbox-gl/dist/mapbox-gl.css');
        if (cancelado || !contenedor.current) return;
        mapboxgl.accessToken = TOKEN_MAPBOX;
        const centro = marcasActuales.current[0] ?? { lat: 5.07, lng: -75.51 };
        const m = new mapboxgl.Map({ container: contenedor.current, style: 'mapbox://styles/mapbox/streets-v12', center: [centro.lng, centro.lat], zoom: 14 });
        m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
        // Solo los gestos de la persona (arrastrar, pellizcar, rueda) cuentan como «movido»; los encuadres propios no.
        const alMover = (e: { originalEvent?: unknown }) => { if (e.originalEvent) movidoPorPersona.current = true; };
        m.on('dragstart', alMover);
        m.on('zoomstart', alMover);
        m.on('rotatestart', alMover);
        mapa.current = m;
        setListo(true);
      })
      .catch(() => setDisponible(false));
    return () => {
      cancelado = true;
      mapa.current?.remove();
      mapa.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Marcadores: se crean o se mueven cuando llegan posiciones nuevas, sin cambiar la vista que eligió la persona.
  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    void import('mapbox-gl').then(({ default: mapboxgl }) => {
      const vigentes = new Set(marcas.map((x) => x.id));
      for (const [id, marcador] of marcadores.current) if (!vigentes.has(id)) { marcador.remove(); marcadores.current.delete(id); }
      for (const x of marcas) {
        const existente = marcadores.current.get(x.id);
        if (existente) existente.setLngLat([x.lng, x.lat]);
        else {
          const nuevo = new mapboxgl.Marker({ color: x.tipo === 'entrega' ? '#d92d20' : '#2481cc' }).setLngLat([x.lng, x.lat]).setPopup(new mapboxgl.Popup().setText(x.etiqueta)).addTo(m);
          marcadores.current.set(x.id, nuevo);
        }
      }
      // Se encuadra al abrir y cuando cambia qué puntos hay (por ejemplo, otro domiciliario sale en ruta), salvo que la
      // persona ya haya movido el mapa. Que un punto cambie de posición no vuelve a encuadrar.
      const ids = [...vigentes].sort().join('|');
      if (ids !== encuadrados.current && (!encuadrados.current || !movidoPorPersona.current)) encuadrar(m, marcas);
      encuadrados.current = ids;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marcas, listo]);

  // Ruta dibujada como una línea (RF-061).
  useEffect(() => {
    const m = mapa.current;
    if (!m || !ruta) return;
    const datos = { type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: ruta } };
    const dibujar = () => {
      const fuente = m.getSource('ruta') as { setData?: (d: unknown) => void } | undefined;
      if (fuente?.setData) fuente.setData(datos);
      else {
        m.addSource('ruta', { type: 'geojson', data: datos });
        m.addLayer({ id: 'ruta', type: 'line', source: 'ruta', paint: { 'line-color': '#2481cc', 'line-width': 5 } });
      }
    };
    if (m.isStyleLoaded()) dibujar();
    else m.once('load', dibujar);
  }, [ruta, listo]);

  if (!disponible) return null;
  return (
    <div className="mapa-envoltura">
      <div ref={contenedor} className="mapa" aria-label="Mapa" />
      {listo && marcas.length > 0 && (
        <button
          type="button" className="boton secundario mapa-centrar" data-testid="centrar-mapa"
          onClick={() => { movidoPorPersona.current = false; if (mapa.current) encuadrar(mapa.current, marcas); }}
        >
          Centrar
        </button>
      )}
    </div>
  );
}

/**
 * Selector del punto de entrega (SPEC-009 RF-003, CL-001): tocar el mapa marca el punto. Sin mapa (sin clave o sin WebGL),
 * o si el personal está en el lugar, se puede usar la ubicación actual del celular.
 */
export function SelectorPunto({ punto, alElegir }: { punto: Punto | null; alElegir: (p: Punto) => void }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaMapbox | null>(null);
  const marcador = useRef<Marker | null>(null);
  const [disponible, setDisponible] = useState(!!TOKEN_MAPBOX);
  const [error, setError] = useState<string | null>(null);
  const elegir = useRef(alElegir);
  elegir.current = alElegir;

  useEffect(() => {
    if (!TOKEN_MAPBOX || !contenedor.current) return;
    let cancelado = false;
    import('mapbox-gl')
      .then(async ({ default: mapboxgl }) => {
        await import('mapbox-gl/dist/mapbox-gl.css');
        if (cancelado || !contenedor.current) return;
        mapboxgl.accessToken = TOKEN_MAPBOX;
        const m = new mapboxgl.Map({ container: contenedor.current, style: 'mapbox://styles/mapbox/streets-v12', center: [-75.51, 5.07], zoom: 13 });
        m.on('click', (e) => elegir.current({ lat: Number(e.lngLat.lat.toFixed(6)), lng: Number(e.lngLat.lng.toFixed(6)) }));
        mapa.current = m;
      })
      .catch(() => setDisponible(false));
    return () => {
      cancelado = true;
      mapa.current?.remove();
      mapa.current = null;
    };
  }, []);

  useEffect(() => {
    const m = mapa.current;
    if (!m || !punto) return;
    void import('mapbox-gl').then(({ default: mapboxgl }) => {
      if (marcador.current) marcador.current.setLngLat([punto.lng, punto.lat]);
      else marcador.current = new mapboxgl.Marker({ color: '#d92d20' }).setLngLat([punto.lng, punto.lat]).addTo(m);
    });
  }, [punto]);

  const usarUbicacion = () => {
    setError(null);
    if (!navigator.geolocation) return setError('Este celular no permite leer la ubicación.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) };
        alElegir(p);
        mapa.current?.flyTo({ center: [p.lng, p.lat], zoom: 16 });
      },
      () => setError('No se pudo leer la ubicación del celular. Revisa el permiso de ubicación.'),
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };

  return (
    <div>
      {disponible && <div ref={contenedor} className="mapa" role="img" aria-label="Mapa para marcar el punto de entrega" />}
      <p className="nota">{disponible ? 'Toca el mapa en el punto exacto de entrega.' : 'El mapa no está disponible en este celular.'}</p>
      <button type="button" className="boton secundario" onClick={usarUbicacion}>Usar mi ubicación actual</button>
      {error && <p className="error" role="alert">{error}</p>}
      {punto && (
        <p className="nota" data-testid="punto-elegido" data-lat={punto.lat} data-lng={punto.lng}>
          Punto marcado: {punto.lat.toFixed(5)}, {punto.lng.toFixed(5)}
        </p>
      )}
    </div>
  );
}

/** Hora de Colombia (UTC-5) de una fecha ISO: «10:00». */
export function horaColombia(iso: string): string {
  return new Date(new Date(iso).getTime() - 5 * 3600_000).toISOString().slice(11, 16);
}

/** Consulta periódica (ADR-004): llama a la función cada «ms» mientras la pantalla esté abierta. */
export function useConsultaPeriodica(fn: () => Promise<void>, ms: number) {
  useEffect(() => {
    let vivo = true;
    let espera: ReturnType<typeof setTimeout>;
    const ciclo = async () => {
      await fn().catch(() => undefined);
      if (vivo) espera = setTimeout(ciclo, ms);
    };
    void ciclo();
    return () => {
      vivo = false;
      clearTimeout(espera);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
