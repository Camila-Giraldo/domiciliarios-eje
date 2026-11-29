/**
 * E2E rojas del incremento 6 (inventario): gestión de la cantidad por el personal (TC-235) y tope del carrito del
 * cliente (TC-236). Telegram y la API están simulados; datos sintéticos.
 */
import { expect, test } from '@playwright/test';
import { NEGOCIO, abrirEnTelegram, ok, sesion, simularApi } from './apoyo';

const base = `/api/miniapp/negocios/${NEGOCIO}`;

test('TC-235: el personal crea un producto con cantidad y la cambia con confirmación; ve disponibles y apartadas', async ({ page }) => {
  let disponibles = 10;
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('ADMIN') };
    if (p.ruta === `${base}/categorias` && p.metodo === 'GET') return ok([{ categoriaId: 'c1', nombre: 'Comidas', productos: 1 }]);
    if (p.ruta === `${base}/catalogo?vista=personal`) {
      return ok([{ productoId: 'p1', categoria: 'Comidas', nombre: 'Arepa', precio: 6000, disponible: true, estado: 'ACTIVO', cantidadDisponible: disponibles, cantidadApartada: 2, cantidadRegistrada: true }]);
    }
    if (p.ruta === `${base}/productos`) return ok({ productoId: 'p9' });
    if (p.ruta === `${base}/productos/p1/cantidad`) {
      if (!p.cuerpo.confirmado) return ok({ requiereConfirmacion: true, resumen: { cantidadActual: 10, cantidadNueva: p.cuerpo.cantidad, apartadas: 2 } });
      disponibles = p.cuerpo.cantidad;
      return ok({ requiereConfirmacion: false, aplicado: true });
    }
  });
  await abrirEnTelegram(page);
  await expect(page.getByTestId('gestion-Arepa')).toContainText('10 disponibles · 2 apartadas');

  await page.getByTestId('producto-nombre').fill('Jugo');
  await page.getByTestId('producto-precio').fill('4000');
  await page.getByTestId('crear-producto').click();
  expect(peticiones.some((p) => p.ruta === `${base}/productos`)).toBe(false);
  await page.getByTestId('producto-cantidad').fill('10');
  await page.getByTestId('crear-producto').click();
  await expect(page.getByTestId('exito')).toHaveText('Producto registrado como activo.');
  expect(peticiones.filter((p) => p.ruta === `${base}/productos`).pop()?.cuerpo).toMatchObject({ nombre: 'Jugo', cantidad: 10 });

  await page.getByTestId('cantidad-Arepa').fill('15');
  await page.getByTestId('guardar-cantidad-Arepa').click();
  await expect(page.getByTestId('confirmacion')).toContainText('10');
  await expect(page.getByTestId('confirmacion')).toContainText('15');
  await page.getByTestId('confirmar').click();
  await expect(page.getByTestId('gestion-Arepa')).toContainText('15 disponibles · 2 apartadas');
});

test('TC-236: el cliente no puede pasar de las unidades disponibles', async ({ page }) => {
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('CLIENTE') };
    if (p.ruta === `${base}/catalogo`) return ok([{ productoId: 'p1', categoria: 'Comidas', nombre: 'Arepa', precio: 6000, disponible: true, maximo: 3 }]);
    if (p.ruta === `${base}/pedidos/inicio`) return ok(null);
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=cliente` });
  const mas = page.getByRole('button', { name: 'Agregar Arepa' });
  for (let i = 0; i < 3; i++) await mas.click();
  await expect(page.getByTestId('cantidad-Arepa')).toHaveText('3');
  await expect(mas).toBeDisabled();
  await expect(page.getByTestId('producto-Arepa')).toContainText('Quedan 3');
});
