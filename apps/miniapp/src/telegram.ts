/** Acceso al SDK de Telegram para Mini Apps (cargado en index.html). Fuera de Telegram, initData llega vacío. */

interface WebApp {
  initData: string;
  initDataUnsafe?: { start_param?: string };
  colorScheme?: 'light' | 'dark';
  ready(): void;
  expand(): void;
  close(): void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: WebApp };
  }
}

export function webApp(): WebApp | undefined {
  return window.Telegram?.WebApp;
}

/** initData firmado por Telegram; el backend verifica su firma (ADR-008). */
export function initData(): string {
  return webApp()?.initData ?? '';
}

/** Negocio con el que se abrió la Mini App: «?negocio=» del botón del bot o el start_param del enlace. */
export function negocioInicial(): string | undefined {
  return new URLSearchParams(window.location.search).get('negocio') ?? webApp()?.initDataUnsafe?.start_param ?? undefined;
}

export function listo(): void {
  webApp()?.ready();
  webApp()?.expand();
}

export function cerrar(): void {
  webApp()?.close();
}
