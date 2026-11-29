/**
 * E2E de la Mini App del incremento 1: consulta y pedido del cliente (SPEC-003 AC-007/AC-011, SPEC-004 RF-004 y
 * DEC-E110) y gestión del catálogo por el personal con confirmación previa (SPEC-003 AC-002/AC-003/AC-009).
 */
import { expect, test } from '@playwright/test';
import { CATALOGO, NEGOCIO, abrirEnTelegram, ok, sesion, simularApi } from './apoyo';

const base = `/api/miniapp/negocios/${NEGOCIO}`;

test('fuera de Telegram pide abrirla desde el bot y no llama a la API', async ({ page }) => {
  const peticiones = await simularApi(page, () => undefined);
  await page.goto('/');
  await expect(page.getByTestId('aviso')).toContainText('Abre esta pantalla desde el bot');
  expect(peticiones).toHaveLength(0);
});

test('el inicio de sesión envía el initData firmado y el negocio del enlace', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('CLIENTE') };
    if (p.ruta === `${base}/catalogo`) return ok(CATALOGO);
    if (p.ruta === `${base}/pedidos/inicio`) return ok(undefined);
  });
  await abrirEnTelegram(page, { initData: 'firmado-por-telegram' });
  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible();
  expect(peticiones[0]).toEqual({ metodo: 'POST', ruta: '/api/auth/telegram-miniapp', cuerpo: { initData: 'firmado-por-telegram', negocioId: NEGOCIO } });
});

test('abierta desde «Hacer un pedido» pide entrar como cliente; desde /catalogo, sin papel (personal)', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion(p.cuerpo.rol === 'CLIENTE' ? 'CLIENTE' : 'ADMIN') };
    if (p.ruta === `${base}/catalogo`) return ok(CATALOGO);
    if (p.ruta === `${base}/pedidos/inicio`) return ok(undefined);
    if (p.ruta === `${base}/catalogo?vista=personal`) return ok([]);
    if (p.ruta === `${base}/categorias`) return ok([]);
  });
  await abrirEnTelegram(page, { ruta: `/?negocio=${NEGOCIO}&modo=cliente` });
  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible();
  await page.goto(`/?negocio=${NEGOCIO}&modo=personal`);
  await expect(page.getByRole('heading', { name: 'Catálogo del negocio' })).toBeVisible();
  expect(peticiones.filter((p) => p.ruta === '/api/auth/telegram-miniapp').map((p) => p.cuerpo.rol)).toEqual(['CLIENTE', undefined]);
});

test('el cliente arma el pedido y lo entrega al chat sin enviar ubicación; la Mini App se cierra', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('CLIENTE') };
    if (p.ruta === `${base}/catalogo`) return ok(CATALOGO);
    if (p.ruta === `${base}/pedidos/inicio`) return ok(undefined);
    if (p.ruta === `${base}/zonas`) return ok([{ zonaId: 'z1', nombreBarrio: 'Centro', tarifa: 5000 }]);
    if (p.ruta === `${base}/formas-pago`) return ok([{ formaPagoId: 'f1', nombre: 'Efectivo', tipo: 'EFECTIVO' }]);
    if (p.ruta === `${base}/cotizacion`) return ok({ subtotal: 16000, tarifa: 5000, total: 21000 });
    if (p.ruta === `${base}/pedidos/continuar-en-chat`) return ok({ subtotal: 16000, tarifa: 5000, total: 21000 });
  });
  await abrirEnTelegram(page);

  // Agotado se ve, pero no se puede agregar (AC-009).
  await expect(page.getByTestId('producto-Empanada')).toContainText('Agotado');
  await expect(page.getByRole('button', { name: 'Agregar Empanada' })).toHaveCount(0);
  await expect(page.getByTestId('continuar')).toBeDisabled();

  await page.getByRole('button', { name: 'Agregar Arepa' }).click();
  await page.getByRole('button', { name: 'Agregar Arepa' }).click();
  await page.getByRole('button', { name: 'Agregar Jugo' }).click();
  await page.getByRole('button', { name: 'Quitar Jugo' }).click();
  await page.getByRole('button', { name: 'Agregar Jugo' }).click();
  await expect(page.getByTestId('cantidad-Arepa')).toHaveText('2');
  await page.getByTestId('continuar').click();

  await page.getByTestId('zona').selectOption('z1');
  await expect(page.getByTestId('totales')).toContainText('$21.000');
  await page.getByTestId('direccion').fill('Calle Prueba 12-34');
  await page.getByTestId('referencias').fill('Casa azul');
  await page.getByTestId('pago').selectOption('f1');
  await page.getByTestId('continuar-chat').click();

  await expect(page.getByTestId('aviso')).toContainText('Enviar punto de entrega');
  const envio = peticiones.find((p) => p.ruta === `${base}/pedidos/continuar-en-chat`)!;
  expect(envio.cuerpo).toEqual({
    items: [{ productoId: 'p1', cantidad: 2 }, { productoId: 'p3', cantidad: 1 }],
    zonaId: 'z1', direccion: 'Calle Prueba 12-34', referencias: 'Casa azul', formaPagoId: 'f1',
  });
  expect(JSON.stringify(envio.cuerpo)).not.toMatch(/lat|lng|pin/);
  expect(await page.evaluate(() => (window as any).__cerrada)).toBe(true);
});

test('muestra la foto de los productos que la tienen, pedida con el token de sesión', async ({ page }) => {
  // PNG de 1×1 píxel (dato sintético).
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('CLIENTE') };
    if (p.ruta === `${base}/catalogo`) return ok([{ ...CATALOGO[0], conImagen: true }, CATALOGO[2]]);
    if (p.ruta === `${base}/pedidos/inicio`) return ok(undefined);
  });
  // Después de simularApi: en Playwright la ruta registrada al final tiene prioridad.
  const cabeceras: (string | undefined)[] = [];
  await page.route(/\/productos\/[^/]+\/imagen(\?.*)?$/, (r) => {
    cabeceras.push(r.request().headers().authorization);
    return r.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: png });
  });
  await abrirEnTelegram(page);
  const foto = page.getByTestId('foto-Arepa');
  await expect(foto).toBeVisible();
  await expect(foto).toHaveAttribute('src', /^blob:/);
  expect(await foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  await expect(page.getByTestId('foto-Jugo')).toHaveCount(0);
  // En desarrollo React monta dos veces (modo estricto): puede haber dos peticiones, todas con el token.
  expect(cabeceras.length).toBeGreaterThan(0);
  expect(cabeceras.every((c) => c === 'Bearer token-prueba')).toBe(true);
});

test('DEC-E111: el personal sube una foto; se reduce a JPEG en el celular, se ve la vista previa y se confirma', async ({ page }) => {
  let conImagen = false;
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('ADMIN') };
    if (p.ruta === `${base}/catalogo?vista=personal`) return ok([{ ...CATALOGO[0], estado: 'ACTIVO', ...(conImagen ? { conImagen: true } : {}) }]);
    if (p.ruta === `${base}/categorias`) return ok([{ categoriaId: 'c1', nombre: 'Comidas', productos: 1 }]);
    if (p.ruta === `${base}/productos/p1/imagen` && p.metodo === 'POST') {
      if (!p.cuerpo.confirmado) return ok({ requiereConfirmacion: true });
      conImagen = true;
      return ok({ requiereConfirmacion: false, aplicado: true });
    }
  });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await page.route(/\/productos\/p1\/imagen\?v=\d+$/, (r) =>
    r.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: png }));
  await abrirEnTelegram(page);
  await expect(page.getByTestId('gestion-Arepa')).toContainText('Sin foto.');

  await page.getByTestId('subir-foto-Arepa').setInputFiles({ name: 'arepa.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByTestId('confirmacion')).toContainText('¿Confirmas esta foto para Arepa?');
  await expect(page.getByTestId('vista-previa')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  const subidas = () => peticiones.filter((p) => p.ruta === `${base}/productos/p1/imagen` && p.metodo === 'POST');
  expect(subidas().map((p) => p.cuerpo.confirmado)).toEqual([false]);

  await page.getByTestId('confirmar').click();
  await expect(page.getByTestId('exito')).toHaveText('Foto guardada. También te llegó al chat del bot.');
  expect(subidas().map((p) => p.cuerpo.confirmado)).toEqual([false, true]);
  // Se envía la versión reducida en JPEG («/9j/» es el inicio de un JPEG en base64), nunca el archivo original.
  expect(subidas()[1].cuerpo.imagenBase64.startsWith('/9j/')).toBe(true);
  await expect(page.getByTestId('foto-Arepa')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cambiar foto' }).or(page.getByText('Cambiar foto'))).toBeVisible();
});

test('una foto que no es imagen muestra el error y no se sube', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('ADMIN') };
    if (p.ruta === `${base}/catalogo?vista=personal`) return ok([{ ...CATALOGO[0], estado: 'ACTIVO' }]);
    if (p.ruta === `${base}/categorias`) return ok([]);
  });
  await abrirEnTelegram(page);
  await page.getByTestId('subir-foto-Arepa').setInputFiles({ name: 'notas.txt', mimeType: 'text/plain', buffer: Buffer.from('hola') });
  await expect(page.getByTestId('error')).toHaveText('Elige una foto (imagen JPG o PNG).');
  expect(peticiones.filter((p) => p.ruta.includes('/imagen'))).toHaveLength(0);
});

test('con el negocio cerrado muestra el mensaje del backend y no deja continuar', async ({ page }) => {
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('CLIENTE') };
    if (p.ruta === `${base}/catalogo`) return ok(CATALOGO);
    if (p.ruta === `${base}/pedidos/inicio`) return { estado: 422, cuerpo: { error: 'NEGOCIO_CERRADO', mensaje: 'El negocio está cerrado. Hoy atiende de 08:00 a 20:00.' } };
  });
  await abrirEnTelegram(page);
  await expect(page.getByTestId('cerrado')).toHaveText('El negocio está cerrado. Hoy atiende de 08:00 a 20:00.');
  await page.getByRole('button', { name: 'Agregar Arepa' }).click();
  await expect(page.getByTestId('continuar')).toBeDisabled();
});

test('un rechazo al entregar el pedido muestra el mensaje y no cierra la Mini App', async ({ page }) => {
  await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('CLIENTE') };
    if (p.ruta === `${base}/catalogo`) return ok(CATALOGO);
    if (p.ruta === `${base}/pedidos/inicio`) return ok(undefined);
    if (p.ruta === `${base}/zonas`) return ok([{ zonaId: 'z1', nombreBarrio: 'Centro', tarifa: 5000 }]);
    if (p.ruta === `${base}/formas-pago`) return ok([{ formaPagoId: 'f1', nombre: 'Efectivo', tipo: 'EFECTIVO' }]);
    if (p.ruta === `${base}/cotizacion`) return ok({ subtotal: 6000, tarifa: 5000, total: 11000 });
    if (p.ruta === `${base}/pedidos/continuar-en-chat`) {
      return { estado: 422, cuerpo: { error: 'BAJO_VALOR_MINIMO', mensaje: 'El pedido mínimo es $10.000 en productos (sin contar el domicilio).' } };
    }
  });
  await abrirEnTelegram(page);
  await page.getByRole('button', { name: 'Agregar Arepa' }).click();
  await page.getByTestId('continuar').click();
  await page.getByTestId('zona').selectOption('z1');
  await page.getByTestId('direccion').fill('Calle Prueba 12-34');
  await page.getByTestId('pago').selectOption('f1');
  await page.getByTestId('continuar-chat').click();
  await expect(page.getByTestId('error')).toHaveText('El pedido mínimo es $10.000 en productos (sin contar el domicilio).');
  expect(await page.evaluate(() => (window as any).__cerrada)).toBe(false);
});

test('con varios negocios pide elegir uno e inicia sesión con ese negocio', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp' && !p.cuerpo.negocioId) {
      return {
        cuerpo: {
          ...sesion(null, null),
          perfil: { usuarioId: 'u1', esDueno: false, vinculos: [], clienteDe: [{ negocioId: 'n-a', nombreComercial: 'Negocio A' }, { negocioId: NEGOCIO, nombreComercial: 'Arepas de Prueba' }] },
        },
      };
    }
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('CLIENTE') };
    if (p.ruta === `${base}/catalogo`) return ok(CATALOGO);
    if (p.ruta === `${base}/pedidos/inicio`) return ok(undefined);
  });
  await abrirEnTelegram(page, { ruta: '/' });
  await page.getByRole('button', { name: 'Arepas de Prueba' }).click();
  await expect(page.getByRole('heading', { name: 'Catálogo' })).toBeVisible();
  expect(peticiones.filter((p) => p.ruta === '/api/auth/telegram-miniapp').map((p) => p.cuerpo.negocioId)).toEqual([undefined, NEGOCIO]);
});

test('el personal cambia un precio con confirmación previa que muestra el precio actual y el nuevo', async ({ page }) => {
  let precio = 6000;
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('EMPLEADO') };
    if (p.ruta === `${base}/catalogo?vista=personal`) return ok([{ ...CATALOGO[0], precio, estado: 'ACTIVO' }]);
    if (p.ruta === `${base}/categorias`) return ok([{ categoriaId: 'c1', nombre: 'Comidas', productos: 1 }]);
    if (p.ruta === `${base}/productos/p1/precio`) {
      if (!p.cuerpo.confirmado) return ok({ requiereConfirmacion: true, resumen: { precioActual: precio, precioNuevo: p.cuerpo.precio } });
      precio = p.cuerpo.precio;
      return ok({ requiereConfirmacion: false, aplicado: true });
    }
  });
  await abrirEnTelegram(page);
  await page.getByLabel('Nuevo precio de Arepa').fill('7.500');
  await page.getByRole('button', { name: 'Cambiar precio' }).click();
  await expect(page.getByTestId('confirmacion')).toContainText('pasará de $6.000 a $7.500');
  expect(precio).toBe(6000);
  await page.getByTestId('confirmar').click();
  await expect(page.getByTestId('exito')).toHaveText('Cambio aplicado.');
  await expect(page.getByTestId('gestion-Arepa')).toContainText('$7.500');
  expect(peticiones.filter((p) => p.ruta.endsWith('/precio')).map((p) => p.cuerpo)).toEqual([
    { precio: 7500, confirmado: false }, { precio: 7500, confirmado: true },
  ]);
});

test('el personal marca un producto agotado; cancelar la confirmación no cambia nada', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('ADMIN') };
    if (p.ruta === `${base}/catalogo?vista=personal`) return ok([{ ...CATALOGO[0], estado: 'ACTIVO' }]);
    if (p.ruta === `${base}/categorias`) return ok([{ categoriaId: 'c1', nombre: 'Comidas', productos: 1 }]);
    if (p.ruta === `${base}/productos/p1/estado`) {
      return p.cuerpo.confirmado
        ? ok({ requiereConfirmacion: false, aplicado: true })
        : ok({ requiereConfirmacion: true, resumen: { estadoActual: 'ACTIVO', estadoNuevo: p.cuerpo.estado } });
    }
  });
  await abrirEnTelegram(page);
  await page.getByRole('button', { name: 'Marcar agotado' }).click();
  await expect(page.getByTestId('confirmacion')).toContainText('pasará de activo a agotado');
  await page.getByRole('button', { name: 'Cancelar' }).click();
  expect(peticiones.filter((p) => p.ruta.endsWith('/estado') && p.cuerpo.confirmado)).toHaveLength(0);
  await page.getByRole('button', { name: 'Marcar agotado' }).click();
  await page.getByTestId('confirmar').click();
  expect(peticiones.filter((p) => p.ruta.endsWith('/estado')).map((p) => p.cuerpo)).toEqual([
    { estado: 'AGOTADO', confirmado: false }, { estado: 'AGOTADO', confirmado: false }, { estado: 'AGOTADO', confirmado: true },
  ]);
});

test('el personal crea una categoría y un producto; un nombre repetido muestra el mensaje del backend', async ({ page }) => {
  const peticiones = await simularApi(page, (p) => {
    if (p.ruta === '/api/auth/telegram-miniapp') return { cuerpo: sesion('ADMIN') };
    if (p.ruta === `${base}/catalogo?vista=personal`) return ok([]);
    if (p.ruta === `${base}/categorias` && p.metodo === 'GET') return ok([{ categoriaId: 'c1', nombre: 'Comidas', productos: 0 }]);
    if (p.ruta === `${base}/categorias`) return ok({ categoriaId: 'c2' });
    if (p.ruta === `${base}/productos`) {
      return p.cuerpo.nombre === 'Arepa'
        ? { estado: 422, cuerpo: { error: 'NOMBRE_DUPLICADO', mensaje: 'Ya existe un producto con ese nombre (aunque esté desactivado); reactívalo o usa otro nombre.' } }
        : ok({ productoId: 'p9' });
    }
  });
  await abrirEnTelegram(page);
  await page.getByTestId('nueva-categoria').fill('Bebidas');
  await page.getByRole('button', { name: 'Crear categoría' }).click();
  await expect(page.getByTestId('exito')).toHaveText('Categoría creada.');
  await page.getByTestId('producto-nombre').fill('Arepa');
  await page.getByTestId('producto-precio').fill('6000');
  // SPEC-003 v1.3 RF-013 (incremento 6): la cantidad disponible es obligatoria.
  await page.getByTestId('producto-cantidad').fill('10');
  await page.getByTestId('crear-producto').click();
  await expect(page.getByTestId('error')).toContainText('Ya existe un producto con ese nombre');
  await page.getByTestId('producto-nombre').fill('Jugo de mora');
  await page.getByTestId('crear-producto').click();
  await expect(page.getByTestId('exito')).toHaveText('Producto registrado como activo.');
  expect(peticiones.filter((p) => p.ruta === `${base}/productos`).pop()?.cuerpo).toEqual({ categoriaId: 'c1', nombre: 'Jugo de mora', precio: 6000, cantidad: 10 });
});

test('el domiciliario ve que sus servicios están en el chat', async ({ page }) => {
  await simularApi(page, (p) => (p.ruta === '/api/auth/telegram-miniapp' ? { cuerpo: sesion('DOMICILIARIO') } : undefined));
  await abrirEnTelegram(page);
  await expect(page.getByTestId('aviso')).toContainText('/servicios');
});
