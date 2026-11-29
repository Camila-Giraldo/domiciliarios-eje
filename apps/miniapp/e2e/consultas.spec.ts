/**
 * E2E rojas del incremento 5: historial y trazabilidad (TC-218) y reportes del administrador (TC-219).
 * Telegram y la API están simulados; datos sintéticos.
 */
import { expect, test } from '@playwright/test';
import { NEGOCIO, abrirEnTelegram, ok, simularApi } from './apoyo';

function sesionCon(rol: 'ADMIN' | 'EMPLEADO') {
  return {
    token: 'token-prueba',
    sesion: { sub: '900000021', usuario_id: 'u2', telegram_id: '900000021', negocio_id: NEGOCIO, rol },
    perfil: { usuarioId: 'u2', esDueno: false, vinculos: [{ negocioId: NEGOCIO, nombreComercial: 'Arepas de Prueba', rol, disponible: false }], clienteDe: [] },
  };
}

const FILA = (pedidoId: string, numero: string, estado: string) => ({
  pedidoId, numero, creadoEn: '2026-12-05T15:00:00.000Z', estado, origen: 'BOT', cliente: 'Cliente Uno', zona: 'Centro', domiciliario: 'Domiciliario Uno', total: 11000,
});

test('TC-218: el empleado filtra el historial y ve la trazabilidad; no tiene pestaña de reportes', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesionCon('EMPLEADO') };
    if (p.ruta === `/api/miniapp/negocios/${NEGOCIO}/historial/opciones`) return ok({ zonas: [{ zonaId: 'z1', nombre: 'Centro' }], domiciliarios: [] });
    if (p.ruta.startsWith(`/api/miniapp/negocios/${NEGOCIO}/historial?`)) {
      const entregados = p.ruta.includes('estado=ENTREGADO');
      return ok({ desde: '2026-12-05', hasta: '2026-12-05', pedidos: entregados ? [FILA('p1', 'AAA111', 'ENTREGADO')] : [FILA('p1', 'AAA111', 'ENTREGADO'), FILA('p2', 'BBB222', 'CANCELADO')] });
    }
    if (p.ruta === `/api/miniapp/negocios/${NEGOCIO}/pedidos/p1/trazabilidad`) {
      return ok({
        pedidoId: 'p1', numero: 'AAA111', estado: 'ENTREGADO', origen: 'BOT', cliente: 'Cliente Uno', zona: 'Centro', total: 11000, cobradoConfirmado: true,
        eventos: [
          { fechaHora: '2026-12-05T15:00:00.000Z', estadoAnterior: null, estado: 'RECIBIDO', responsable: 'Cliente Uno', motivo: null },
          { fechaHora: '2026-12-05T15:20:00.000Z', estadoAnterior: 'LISTO_PARA_RECOGER', estado: 'RECOGIDO', responsable: 'Domiciliario Uno', motivo: null },
          { fechaHora: '2026-12-05T15:40:00.000Z', estadoAnterior: 'EN_CAMINO', estado: 'ENTREGADO', responsable: 'Domiciliario Uno', motivo: null },
        ],
      });
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=personal&vista=historial` });
  await expect(page.getByRole('heading', { name: 'Historial' })).toBeVisible();
  await expect(page.getByTestId('fila-historial')).toHaveCount(2);
  await expect(page.getByRole('tab', { name: 'Reportes' })).toHaveCount(0);

  await page.getByLabel('Estado').selectOption('ENTREGADO');
  await expect(page.getByTestId('fila-historial')).toHaveCount(1);
  expect(peticiones.some((p) => p.ruta.includes('estado=ENTREGADO'))).toBe(true);

  await page.getByTestId('fila-historial').first().click();
  await expect(page.getByRole('heading', { name: 'Pedido AAA111' })).toBeVisible();
  const eventos = page.getByTestId('evento');
  await expect(eventos).toHaveCount(3);
  await expect(eventos.nth(1)).toContainText('Recogido');
  await expect(eventos.nth(1)).toContainText('Domiciliario Uno');
  await expect(eventos.nth(1)).toContainText('10:20');
});

test('TC-219: el administrador ve los tres reportes de un rango de 3 días', async ({ page }) => {
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesionCon('ADMIN') };
    if (p.ruta.startsWith(`/api/miniapp/negocios/${NEGOCIO}/reportes/estados?`)) {
      return ok({
        desde: '2026-12-03', hasta: '2026-12-05', total: 3, porEstado: { ENTREGADO: 2, CANCELADO: 1 },
        porDia: [{ fecha: '2026-12-03', total: 1, porEstado: { ENTREGADO: 1 } }, { fecha: '2026-12-05', total: 2, porEstado: { ENTREGADO: 1, CANCELADO: 1 } }],
      });
    }
    if (p.ruta.startsWith(`/api/miniapp/negocios/${NEGOCIO}/reportes/zonas?`)) {
      return ok({ desde: '2026-12-03', hasta: '2026-12-05', zonas: [{ zonaId: 'z1', nombre: 'Centro', entregados: 2, valorTarifas: 10000, otrosEstados: { CANCELADO: 1 } }] });
    }
    if (p.ruta.startsWith(`/api/miniapp/negocios/${NEGOCIO}/reportes/ventas?`)) {
      return ok({
        desde: '2026-12-03', hasta: '2026-12-05', totalUnidades: 5, noEntregados: { CANCELADO: 1 },
        productos: [{ productoId: 'a', nombre: 'Arepa', unidades: 3, valor: 18000, desactivado: false }, { productoId: 'b', nombre: 'Pan', unidades: 2, valor: 4000, desactivado: true }],
      });
    }
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=personal&vista=reportes` });
  await expect(page.getByRole('tab', { name: 'Reportes' })).toHaveAttribute('aria-selected', 'true');
  await page.getByLabel('Desde').fill('2026-12-03');
  await page.getByLabel('Hasta').fill('2026-12-05');

  const estados = page.getByTestId('reporte-estados');
  await expect(estados).toContainText('Total: 3');
  await expect(estados).toContainText('Entregado: 2');
  await expect(estados.getByTestId('dia')).toHaveCount(2);

  const zonas = page.getByTestId('reporte-zonas');
  await expect(zonas).toContainText('Centro');
  await expect(zonas).toContainText('$10.000');

  const ventas = page.getByTestId('reporte-ventas');
  await expect(ventas.getByTestId('producto-vendido').first()).toContainText('Arepa');
  await expect(ventas.getByTestId('producto-vendido').nth(1)).toContainText('desactivado');
});
