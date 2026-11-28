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

  // Crear el mapa una sola vez.
  useEffect(() => {
    if (!TOKEN_MAPBOX || !contenedor.current) return;
    let cancelado = false;
    import('mapbox-gl')
      .then(async ({ default: mapboxgl }) => {
        await import('mapbox-gl/dist/mapbox-gl.css');
        if (cancelado || !contenedor.current) return;
        mapboxgl.accessToken = TOKEN_MAPBOX;
        const centro = marcas[0] ?? { lat: 5.07, lng: -75.51 };
        mapa.current = new mapboxgl.Map({ container: contenedor.current, style: 'mapbox://styles/mapbox/streets-v12', center: [centro.lng, centro.lat], zoom: 14 });
      })
      .catch(() => setDisponible(false));
    return () => {
      cancelado = true;
      mapa.current?.remove();
      mapa.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Marcadores: se crean o se mueven cuando llegan posiciones nuevas.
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
      if (marcas.length > 1) {
        const lngs = marcas.map((x) => x.lng);
        const lats = marcas.map((x) => x.lat);
        m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 60, maxZoom: 16, duration: 0 });
      }
    });
  }, [marcas]);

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
  }, [ruta]);

  if (!disponible) return null;
  return <div ref={contenedor} className="mapa" role="img" aria-label="Mapa" />;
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
