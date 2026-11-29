/**
 * E2E roja del incremento 4 (TC-185, SPEC-009/AC-001 y CL-001): el empleado registra un pedido a domicilio en la Mini App.
 * Telegram y la API están simulados; sin clave de Mapbox el punto se marca con la ubicación del celular (simulada).
 */
import { expect, test } from '@playwright/test';
import { NEGOCIO, abrirEnTelegram, ok, simularApi } from './apoyo';

const sesionEmpleado = {
  token: 'token-prueba',
  sesion: { sub: '900000021', usuario_id: 'u2', telegram_id: '900000021', negocio_id: NEGOCIO, rol: 'EMPLEADO' },
  perfil: { usuarioId: 'u2', esDueno: false, vinculos: [{ negocioId: NEGOCIO, nombreComercial: 'Arepas de Prueba', rol: 'EMPLEADO', disponible: false }], clienteDe: [] },
};

const DATOS = {
  productos: [
    { productoId: 'p1', nombre: 'Arepa', precio: 6000, disponible: true },
    { productoId: 'p2', nombre: 'Empanada', precio: 2500, disponible: false },
  ],
  zonas: [{ zonaId: 'z1', nombre: 'Barrio Prueba', tarifa: 5000 }],
  formasPago: [{ formaPagoId: 'f1', nombre: 'Nequi' }],
  aviso: { version: 'v1', texto: 'Aviso de privacidad sintético del negocio para leer al cliente antes de guardar sus datos.' },
};

test.use({ geolocation: { latitude: 5.07, longitude: -75.51 }, permissions: ['geolocation'] });

test('TC-185: registrar un pedido a domicilio exige el punto de entrega, muestra el total y confirma antes de guardar', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesionEmpleado };
    if (p.ruta === `/api/miniapp/negocios/${NEGOCIO}/registro-pedido`) return ok(DATOS);
    if (p.ruta === `/api/miniapp/negocios/${NEGOCIO}/pedidos-negocio/cotizacion`) {
      const arepas = (p.cuerpo?.items ?? []).reduce((s: number, i: any) => s + (i.productoId === 'p1' ? i.cantidad * 6000 : 0), 0);
      const tarifa = p.cuerpo?.tipo === 'DOMICILIO' && p.cuerpo?.zonaId ? 5000 : 0;
      return ok({ subtotal: arepas, tarifa, total: arepas + tarifa });
    }
    if (p.ruta === `/api/miniapp/negocios/${NEGOCIO}/pedidos-negocio` && p.metodo === 'POST') {
      return ok({ tipo: 'CREADO', pedidoId: 'pedido-9', numero: 'ABC123' });
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=personal&vista=registrar` });
  await expect(page.getByRole('heading', { name: 'Registrar pedido' })).toBeVisible();

  await page.getByRole('radio', { name: 'A domicilio' }).check();
  await page.getByTestId('mas-p1').click();
  await page.getByTestId('mas-p1').click();
  await page.getByLabel('Forma de pago').selectOption('f1');
  await page.getByLabel('Zona').selectOption('z1');
  await page.getByLabel('Dirección').fill('Calle 1 # 2-3');
  await page.getByLabel('Teléfono del cliente').fill('3000000099');

  // Paso 1: sin punto en el mapa no se puede guardar.
  await expect(page.getByRole('button', { name: 'Guardar' })).toBeDisabled();
  await expect(page.getByText('Falta marcar el punto de entrega')).toBeVisible();

  // Paso 2: se marca el punto y la casilla; se ve el total.
  await page.getByRole('button', { name: 'Usar mi ubicación actual' }).click();
  await expect(page.getByTestId('punto-elegido')).toHaveAttribute('data-lat', '5.07');
  await page.getByLabel(/El cliente autorizó/).check();
  await expect(page.getByTestId('total')).toContainText('17.000');

  // Paso 3: confirmación con el resumen y guardado.
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toContainText('17.000');
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Pedido ABC123 registrado «en preparación»')).toBeVisible();

  const guardado = peticiones.find((p) => p.metodo === 'POST' && p.ruta === `/api/miniapp/negocios/${NEGOCIO}/pedidos-negocio`);
  expect(guardado?.cuerpo).toMatchObject({
    confirmado: true,
    pedido: {
      tipo: 'DOMICILIO', items: [{ productoId: 'p1', cantidad: 2 }], formaPagoId: 'f1', zonaId: 'z1', direccion: 'Calle 1 # 2-3',
      telefono: '3000000099', punto: { lat: 5.07, lng: -75.51 }, autorizacionDatos: true,
    },
  });
});
