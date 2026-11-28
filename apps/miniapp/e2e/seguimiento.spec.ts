/**
 * E2E rojas del mapa de la Mini App (incremento 3): seguimiento del cliente (TC-149, TC-150), monitoreo del negocio
 * (TC-152) y ruta del domiciliario con el aviso de Mapbox (TC-154, DEC-E116). Telegram, la API y Mapbox están simulados.
 */
import { expect, test, Page } from '@playwright/test';
import { NEGOCIO, abrirEnTelegram, ok, simularApi } from './apoyo';

const PEDIDO = 'pedido-1';

function sesionCon(rol: string) {
  return {
    token: 'token-prueba',
    sesion: { sub: '900000031', usuario_id: 'u1', telegram_id: '900000031', negocio_id: NEGOCIO, rol },
    perfil: { usuarioId: 'u1', esDueno: false, vinculos: [], clienteDe: [] },
  };
}

/** Mapbox sin red: estilo vacío, sin telemetría, y rutas de Directions con distancia y duración fijas. */
async function simularMapbox(page: Page) {
  const rutas: string[] = [];
  await page.route(/https:\/\/(api|events)\.mapbox\.com\/.*/, async (route) => {
    const url = route.request().url();
    if (url.includes('/directions/v5/')) {
      rutas.push(url);
      return route.fulfill({
        status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ code: 'Ok', routes: [{ distance: 1234, duration: 245, geometry: { type: 'LineString', coordinates: [[-75.517, 5.068], [-75.51, 5.07]] } }] }),
      });
    }
    if (url.includes('/styles/v1/')) {
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ version: 8, sources: {}, layers: [] }) });
    }
    return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  return rutas;
}

test('TC-149: el cliente ve la posición del domiciliario y su punto de entrega, y se actualiza sola', async ({ page }) => {
  await simularMapbox(page);
  let lat = 5.068;
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesionCon('CLIENTE') };
    if (p.ruta === `/api/miniapp/pedidos/${PEDIDO}/seguimiento`) {
      const r = ok({
        pedidoId: PEDIDO, numero: 'ABC123', estado: 'EN_CAMINO', finalizado: false,
        domiciliario: { lat, lng: -75.517, recibidaEn: '2026-12-01T15:00:00.000Z', senalInterrumpida: false }, entrega: { lat: 5.07, lng: -75.51 },
      });
      lat = 5.069;
      return r;
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=cliente&pedido=${PEDIDO}` });
  await expect(page.getByRole('heading', { name: 'Pedido ABC123 en camino' })).toBeVisible();
  await expect(page.getByTestId('posicion-domiciliario')).toHaveAttribute('data-lat', '5.068');
  await expect(page.getByTestId('punto-entrega')).toHaveAttribute('data-lat', '5.07');
  await expect(page.getByTestId('hora-posicion')).toContainText('10:00');
  // Consulta periódica (ADR-004): la siguiente respuesta trae la nueva posición.
  await expect(page.getByTestId('posicion-domiciliario')).toHaveAttribute('data-lat', '5.069', { timeout: 10_000 });
});

test('TC-150: con el pedido entregado el mapa se inhabilita y se avisa que el servicio terminó', async ({ page }) => {
  await simularMapbox(page);
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesionCon('CLIENTE') };
    if (p.ruta === `/api/miniapp/pedidos/${PEDIDO}/seguimiento`) return ok({ pedidoId: PEDIDO, numero: 'ABC123', estado: 'ENTREGADO', finalizado: true });
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=cliente&pedido=${PEDIDO}` });
  await expect(page.getByTestId('servicio-finalizado')).toContainText('terminó');
  await expect(page.getByTestId('posicion-domiciliario')).toHaveCount(0);
});

test('TC-152: el administrador ve a sus domiciliarios en ruta en el monitoreo', async ({ page }) => {
  await simularMapbox(page);
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesionCon('ADMIN') };
    if (p.ruta === `/api/miniapp/negocios/${NEGOCIO}/monitoreo`) {
      return ok([
        { nombreCuenta: 'Domiciliario Uno', pedidoId: 'p1', numero: 'AAA111', posicion: { lat: 5.068, lng: -75.517, recibidaEn: '2026-12-01T15:00:00.000Z' }, senalInterrumpida: false },
        { nombreCuenta: 'Domiciliario Dos', pedidoId: 'p2', numero: 'BBB222', posicion: { lat: 5.069, lng: -75.519, recibidaEn: '2026-12-01T14:58:00.000Z' }, senalInterrumpida: true },
      ]);
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=personal&vista=monitoreo` });
  await expect(page.getByRole('heading', { name: 'Domiciliarios en ruta' })).toBeVisible();
  await expect(page.getByTestId('en-ruta-AAA111')).toContainText('Domiciliario Uno');
  await expect(page.getByTestId('en-ruta-BBB222')).toContainText('señal interrumpida');
});

test('TC-154: el domiciliario ve la ruta hasta la entrega y el aviso de Mapbox sobre las indicaciones', async ({ page }) => {
  const rutas = await simularMapbox(page);
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesionCon('DOMICILIARIO') };
    if (p.ruta === `/api/miniapp/pedidos/${PEDIDO}/ruta`) {
      return ok({ origen: { lat: 5.068, lng: -75.517, recibidaEn: '2026-12-01T15:00:00.000Z' }, destino: { lat: 5.07, lng: -75.51 } });
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=domiciliario&pedido=${PEDIDO}` });
  await expect(page.getByTestId('resumen-ruta')).toContainText('1,2 km');
  await expect(page.getByTestId('resumen-ruta')).toContainText('4 min');
  expect(rutas[0]).toContain('/directions/v5/mapbox/driving/-75.517,5.068;-75.51,5.07');
  await expect(page.getByTestId('aviso-rutas')).toContainText('no reemplazan');
  await expect(page.getByTestId('aviso-rutas')).toContainText('normas de tránsito');
});
