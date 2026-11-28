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

/** Papel con el que el bot abrió la Mini App: «cliente» desde «Hacer un pedido», «personal» desde /catalogo. */
export function modoInicial(): 'cliente' | 'personal' | 'domiciliario' | undefined {
  const modo = new URLSearchParams(window.location.search).get('modo');
  return modo === 'cliente' || modo === 'personal' || modo === 'domiciliario' ? modo : undefined;
}

/** Otro parámetro del enlace con el que el bot abrió la Mini App (p. ej. «pedido» o «vista»). */
export function parametro(nombre: string): string | undefined {
  return new URLSearchParams(window.location.search).get(nombre) ?? undefined;
}

export function listo(): void {
  webApp()?.ready();
  webApp()?.expand();
}

export function cerrar(): void {
  webApp()?.close();
}
