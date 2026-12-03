/**
 * Pantallazos de la Mini App publicada para el manual y la presentación (no es parte de la suite de pruebas).
 * Abre https://domiciliarios-eje-miniapp.vercel.app como si fuera Telegram, con un initData firmado que entrega el
 * proceso que la ejecuta (variable INIT_DATA), y solo navega y consulta: no envía pedidos ni cambia datos.
 * Uso: INIT_DATA=... NEGOCIO=... npx playwright test --config captura/captura.config.ts
 */
import { Page, test } from '@playwright/test';

const NEGOCIO = process.env.NEGOCIO ?? '';
const SALIDA = process.env.SALIDA ?? 'captura/salida';

async function abrir(page: Page, parametros: string) {
  await page.addInitScript((initData) => {
    (window as any).Telegram = { WebApp: { initData, initDataUnsafe: {}, ready() {}, expand() {}, close() {} } };
  }, process.env.INIT_DATA ?? '');
  // El SDK real de Telegram reemplazaría la simulación de arriba fuera de Telegram.
  await page.route('https://telegram.org/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await page.goto(`/?negocio=${NEGOCIO}&${parametros}`);
  await page.waitForLoadState('networkidle');
}

async function foto(page: Page, nombre: string, completa = false) {
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SALIDA}/${nombre}.png`, fullPage: completa });
}

test('cliente: catálogo y carrito', async ({ page }) => {
  await abrir(page, 'modo=cliente');
  await page.getByRole('heading').first().waitFor();
  await foto(page, 'miniapp-01-catalogo-cliente');
  const mas = page.getByRole('button', { name: /^Agregar / }).first();
  await mas.click();
  await mas.click();
  await foto(page, 'miniapp-02-carrito-cliente');
  // Fuera del horario del negocio no se puede continuar (SPEC-004 RF-007): entonces no hay pantalla de entrega.
  if (await page.getByTestId('continuar').isEnabled()) {
    await page.getByTestId('continuar').click();
    // Se llena el formulario para mostrar el total con el domicilio, pero no se pulsa «Continuar en el chat».
    const zona = page.getByTestId('zona');
    await zona.waitFor();
    await zona.selectOption({ index: 1 });
    await page.getByTestId('totales').waitFor();
    await page.getByTestId('direccion').fill('Calle 10 # 12-25');
    await page.getByTestId('referencias').fill('Casa de rejas blancas');
    await page.getByTestId('pago').selectOption({ index: 1 });
    await page.getByRole('heading', { name: 'Entrega' }).click(); // quita el foco del último campo
    await foto(page, 'miniapp-03-entrega-cliente');
  }
});

test('personal: gestión del catálogo con inventario', async ({ page }) => {
  await abrir(page, 'modo=personal');
  await page.getByRole('heading', { name: 'Catálogo del negocio' }).waitFor();
  await foto(page, 'miniapp-04-gestion-catalogo');
  await page.locator('[data-testid^="gestion-"]').first().scrollIntoViewIfNeeded();
  await foto(page, 'miniapp-05-gestion-producto');
});

test('personal: registrar un pedido del negocio (sin guardar)', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 5.0631, longitude: -75.5025 });
  await abrir(page, 'modo=personal&vista=registrar');
  await page.getByRole('heading', { name: 'Registrar pedido' }).waitFor();
  await page.getByRole('button', { name: /^Agregar / }).first().click();
  await page.getByLabel('Forma de pago').selectOption({ index: 1 });
  await page.getByLabel('Zona').selectOption({ index: 1 });
  await page.getByLabel('Dirección').fill('Carrera 23 # 65-10');
  await page.getByLabel('Teléfono del cliente').fill('300 000 0000');
  await page.getByRole('button', { name: 'Usar mi ubicación actual' }).click();
  await foto(page, 'miniapp-06-registrar-pedido', true);
});

test('personal: historial, trazabilidad y recorrido', async ({ page }) => {
  await abrir(page, 'modo=personal&vista=historial');
  await page.getByRole('heading', { name: 'Historial' }).waitFor();
  await page.getByLabel('Desde').fill('2026-11-01');
  await page.getByTestId('fila-historial').first().waitFor();
  await foto(page, 'miniapp-07-historial', true);
  await page.getByTestId('fila-historial').filter({ hasText: 'Entregado' }).first().click();
  await page.getByTestId('evento').first().waitFor();
  await foto(page, 'miniapp-08-trazabilidad', true);
  const recorrido = page.getByRole('button', { name: 'Ver recorrido' });
  if (await recorrido.count()) {
    await recorrido.click();
    await page.waitForTimeout(5000);
    await foto(page, 'miniapp-09-recorrido', true);
  }
});

test('administrador: reportes', async ({ page }) => {
  await abrir(page, 'modo=personal&vista=reportes');
  await page.getByRole('heading', { name: 'Reportes' }).waitFor();
  await page.getByLabel('Desde').fill('2026-11-01');
  await page.getByTestId('reporte-ventas').waitFor();
  await page.waitForTimeout(1500);
  await foto(page, 'miniapp-10-reportes', true);
});

test('personal: mapa de domiciliarios en ruta', async ({ page }) => {
  await abrir(page, 'modo=personal&vista=monitoreo');
  await page.waitForTimeout(5000);
  await foto(page, 'miniapp-11-monitoreo');
});
