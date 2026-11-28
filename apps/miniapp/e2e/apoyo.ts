/**
 * Apoyo de las pruebas E2E: simula el SDK de Telegram (initData y close) y responde las rutas de la API
 * con datos sintéticos. Registra cada petición para verificar qué envía la Mini App.
 */
import { Page, Route } from '@playwright/test';

export const NEGOCIO = 'negocio-1';

export interface Peticion {
  metodo: string;
  ruta: string;
  cuerpo: any;
}

export async function abrirEnTelegram(page: Page, opciones: { initData?: string; ruta?: string } = {}) {
  await page.addInitScript((initData) => {
    (window as any).__cerrada = false;
    (window as any).Telegram = {
      WebApp: { initData, initDataUnsafe: {}, ready() {}, expand() {}, close() { (window as any).__cerrada = true; } },
    };
  }, opciones.initData ?? 'query_id=AAA&user=%7B%22id%22%3A900000031%7D&auth_date=1&hash=abc');
  // El SDK real no se descarga en las pruebas: la simulación de arriba lo reemplaza.
  await page.route('https://telegram.org/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await page.goto(opciones.ruta ?? `/?negocio=${NEGOCIO}`);
}

type Manejador = (p: Peticion) => { estado?: number; cuerpo: unknown } | undefined;

/** Simula la API: cada manejador decide por método y ruta; lo no previsto responde 404. */
export async function simularApi(page: Page, manejar: Manejador): Promise<Peticion[]> {
  const peticiones: Peticion[] = [];
  await page.route('http://api.prueba/**', async (route: Route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const url = new URL(req.url());
    const p: Peticion = { metodo: req.method(), ruta: url.pathname + url.search, cuerpo: req.postDataJSON?.() ?? null };
    peticiones.push(p);
    const r = manejar(p) ?? { estado: 404, cuerpo: { error: 'NO_ENCONTRADO', mensaje: 'Ruta no simulada' } };
    await route.fulfill({ status: r.estado ?? 200, contentType: 'application/json', headers: cors, body: JSON.stringify(r.cuerpo) });
  });
  return peticiones;
}

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };

export function sesion(rol: string | null, negocioId: string | null = NEGOCIO) {
  return {
    token: 'token-prueba',
    sesion: { sub: '900000031', usuario_id: 'u1', telegram_id: '900000031', negocio_id: negocioId, rol },
    perfil: { usuarioId: 'u1', esDueno: false, vinculos: [], clienteDe: negocioId ? [{ negocioId, nombreComercial: 'Arepas de Prueba' }] : [] },
  };
}

export const CATALOGO = [
  { productoId: 'p1', categoria: 'Comidas', nombre: 'Arepa', precio: 6000, descripcion: 'De queso', disponible: true },
  { productoId: 'p2', categoria: 'Comidas', nombre: 'Empanada', precio: 2500, disponible: false },
  { productoId: 'p3', categoria: 'Bebidas', nombre: 'Jugo', precio: 4000, disponible: true },
];

export const ok = (valor: unknown) => ({ cuerpo: { valor } });
