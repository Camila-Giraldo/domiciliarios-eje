/**
 * Pantallazos de SIMULACIÓN para el manual (no forman parte de la suite de pruebas): la Mini App real, compilada en
 * modo producción y con el mapa real de Mapbox, pero con la API simulada. Sirve para mostrar el pedido en camino por
 * Manizales (Caldas) sin un domiciliario real en la calle. No toca la base de datos ni el bot.
 *
 * Uso (desde apps/miniapp): SALIDA=../../docs/entrega/img npx playwright test -c captura/simulacion.config.ts
 */
import { Page, expect, test } from '@playwright/test';
import { NEGOCIO, abrirEnTelegram, ok, simularApi } from '../e2e/apoyo';

const SALIDA = process.env.SALIDA ?? 'captura/salida';
const PEDIDO = 'pedido-simulado';
const base = `/api/miniapp/negocios/${NEGOCIO}`;

// Puntos aproximados de Manizales: domiciliario por la carrera 23 (Centro) y entrega en el barrio Chipre.
const DOMICILIARIO = { lat: 5.0689, lng: -75.5152 };
const ENTREGA = { lat: 5.0723, lng: -75.5236 };
// Hora fija de la última posición: 3:20 p. m. de Colombia, dentro del horario de atención.
const HORA = '2026-12-03T20:20:00.000Z';

function sesion(rol: string) {
  return {
    token: 'token-simulado',
    sesion: { sub: '900000031', usuario_id: 'u1', telegram_id: '900000031', negocio_id: NEGOCIO, rol },
    perfil: { usuarioId: 'u1', esDueno: false, vinculos: [], clienteDe: [{ negocioId: NEGOCIO, nombreComercial: 'Tienda Tres Esquinas' }] },
  };
}

async function foto(page: Page, nombre: string) {
  await page.screenshot({ path: `${SALIDA}/${nombre}.png` });
}

test('cliente: pedido en camino por Manizales', async ({ page }) => {
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('CLIENTE') };
    if (p.ruta === `/api/miniapp/pedidos/${PEDIDO}/seguimiento`) {
      return ok({ pedidoId: PEDIDO, numero: 'A3F2C1', estado: 'EN_CAMINO', finalizado: false,
        domiciliario: { ...DOMICILIARIO, recibidaEn: HORA, senalInterrumpida: false }, entrega: ENTREGA });
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=cliente&pedido=${PEDIDO}` });
  await expect(page.locator('canvas.mapboxgl-canvas')).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(7000); // que carguen las teselas del mapa
  await foto(page, 'miniapp-12-en-camino-cliente');
});

test('domiciliario: ruta hasta el punto de entrega en Manizales', async ({ page }) => {
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('DOMICILIARIO') };
    if (p.ruta === `/api/miniapp/pedidos/${PEDIDO}/ruta`) {
      return ok({ origen: { ...DOMICILIARIO, recibidaEn: HORA }, destino: ENTREGA });
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=domiciliario&pedido=${PEDIDO}` });
  await expect(page.locator('canvas.mapboxgl-canvas')).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(8000);
  await foto(page, 'miniapp-13-ruta-domiciliario');
});

test('personal: monitoreo con domiciliarios en ruta por Manizales', async ({ page }) => {
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('ADMIN') };
    if (p.ruta === `${base}/monitoreo`) {
      const ahora = HORA;
      return ok([
        { nombreCuenta: 'Domiciliario de prueba 1', pedidoId: PEDIDO, numero: 'A3F2C1', posicion: { ...DOMICILIARIO, recibidaEn: ahora }, senalInterrumpida: false },
        { nombreCuenta: 'Domiciliario de prueba 2', pedidoId: 'pedido-2', numero: '5B7E09', posicion: { lat: 5.0612, lng: -75.4985, recibidaEn: ahora }, senalInterrumpida: false },
      ]);
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=personal&vista=monitoreo` });
  await expect(page.locator('canvas.mapboxgl-canvas')).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(7000);
  await foto(page, 'miniapp-14-monitoreo-simulado');
});
