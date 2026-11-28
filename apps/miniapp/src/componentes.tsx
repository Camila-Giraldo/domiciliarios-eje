/** Piezas de interfaz compartidas: estados de carga, aviso, error, confirmación y foto de producto. */
import { ReactNode, useEffect, useState } from 'react';
import { imagenProducto } from './api';

/** Foto del producto, o nada si no tiene o no carga (el catálogo sigue usable sin fotos). */
export function FotoProducto({ negocioId, productoId, nombre, conImagen, version = 0 }: {
  negocioId: string; productoId: string; nombre: string; conImagen?: boolean; version?: number;
}) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!conImagen) return;
    let vigente = true;
    let creada: string | null = null;
    imagenProducto(negocioId, productoId, version)
      .then((url) => {
        creada = url;
        if (vigente) setSrc(url);
        else URL.revokeObjectURL(url);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [negocioId, productoId, conImagen, version]);
  if (!conImagen) return null;
  return src ? <img className="foto" src={src} alt={nombre} data-testid={`foto-${nombre}`} /> : <div className="foto vacia" aria-hidden="true" />;
}

export function Cargando() {
  return <main className="pantalla centro" aria-busy="true" data-testid="cargando">Cargando…</main>;
}

export function Aviso({ texto }: { texto: string }) {
  return <main className="pantalla centro" data-testid="aviso"><p>{texto}</p></main>;
}

export function MensajeError({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return <p className="error" role="alert" data-testid="error">{texto}</p>;
}

/** Ventana de confirmación previa a un cambio importante (precio, estado): repite el resumen del backend. */
export function Confirmacion({ texto, alConfirmar, alCancelar }: { texto: ReactNode; alConfirmar: () => void; alCancelar: () => void }) {
  return (
    <div className="fondo" role="dialog" aria-modal="true" data-testid="confirmacion">
      <div className="dialogo">
        <p>{texto}</p>
        <div className="fila">
          <button className="boton secundario" onClick={alCancelar}>Cancelar</button>
          <button className="boton" onClick={alConfirmar} data-testid="confirmar">Sí, confirmo</button>
        </div>
      </div>
    </div>
  );
}

/** Agrupa una lista por categoría conservando el orden en que llega del backend. */
export function porCategoria<T extends { categoria: string }>(lista: T[]): [string, T[]][] {
  const grupos = new Map<string, T[]>();
  for (const x of lista) grupos.set(x.categoria, [...(grupos.get(x.categoria) ?? []), x]);
  return [...grupos.entries()];
}
