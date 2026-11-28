/** Piezas de interfaz compartidas: estados de carga, aviso, error y confirmación. */
import { ReactNode } from 'react';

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
