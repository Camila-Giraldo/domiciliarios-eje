/**
 * Pruebas de la API HTTP (B2): secretos del webhook y de los crons, sesión de la Mini App con initData firmado
 * y endpoints de catálogo y pedido. PostgreSQL real (Testcontainers); ninguna llamada sale a Telegram.
 */
import 'reflect-metadata';
import { createHmac } from 'crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Entorno, levantarBase, limpiar, negocioActivo } from '../../modulos/identidad/pruebas/apoyo';
import { ENTORNO_PRUEBA, Simulador } from '../../bot/pruebas/simulador';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AplicacionModulo, configurarAplicacion } from '../aplicacion';
import { firmarToken } from '../seguridad';

let entorno: Entorno;
let app: INestApplication;
let sim: Simulador;
const CLIENTE = '900000031';

/** initData como lo firma Telegram (algoritmo publicado para Mini Apps), con datos sintéticos. */
function initData(telegramId: string, authDate: number, token = ENTORNO_PRUEBA.tokenBot): string {
  const params = new URLSearchParams({ auth_date: String(authDate), query_id: 'AAA', user: JSON.stringify({ id: Number(telegramId), first_name: 'Cliente' }) });
  const comprobacion = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secreto = createHmac('sha256', 'WebAppData').update(token).digest();
  params.set('hash', createHmac('sha256', secreto).update(comprobacion).digest('hex'));
  return params.toString();
}

const ahoraS = () => Math.floor(sim.reloj.ahora().getTime() / 1000);

/** Token como lo emite el login (ADR-008), para probar los endpoints sin repetir el initData. */
function tokenDe(telegramId: string, negocioId: string | null, rol: string | null, momento = sim.reloj.ahora()): string {
  return firmarToken({ sub: telegramId, usuario_id: null, telegram_id: telegramId, negocio_id: negocioId, rol }, ENTORNO_PRUEBA.secretoJwt, momento);
}

beforeAll(async () => {
  entorno = await levantarBase();
}, 180_000);

afterAll(async () => {
  await app?.close();
  await entorno?.prisma.$disconnect();
  await entorno?.contenedor.stop();
});

beforeEach(async () => {
  await limpiar(entorno.prisma);
  await app?.close();
  sim = new Simulador(entorno.prisma);
  const modulo = await Test.createTestingModule({ imports: [AplicacionModulo.con(sim.deps)] }).compile();
  const nueva = modulo.createNestApplication<NestExpressApplication>({ logger: false, bodyParser: false });
  configurarAplicacion(nueva);
  app = nueva;
  await app.init();
});

describe('http — webhook de Telegram', () => {
  it('rechaza la petición sin el secreto del webhook y procesa la que lo trae', async () => {
    const update = { update_id: 1, message: { message_id: 1, date: 0, chat: { id: 900000050, type: 'private' }, from: { id: 900000050, is_bot: false, first_name: 'X' }, text: 'hola' } };
    await request(app.getHttpServer()).post('/api/telegram/webhook').send(update).expect(401);
    await request(app.getHttpServer()).post('/api/telegram/webhook').set('X-Telegram-Bot-Api-Secret-Token', 'otro').send(update).expect(401);
    expect(sim.llamadas).toHaveLength(0);
    await request(app.getHttpServer()).post('/api/telegram/webhook').set('X-Telegram-Bot-Api-Secret-Token', ENTORNO_PRUEBA.secretoWebhook).send(update).expect(200);
    expect(sim.ultimo('900000050').texto).toMatch(/No entendí/);
  });
});

describe('http — tareas programadas', () => {
  it('el cron de cada minuto exige su secreto y expira las asignaciones vencidas', async () => {
    const n = await negocioActivo(entorno.prisma);
    const pedido = await entorno.prisma.pedido.create({ data: { negocioId: n.negocio.id, estado: 'LISTO_PARA_RECOGER', domiciliarioTelegramId: '900000011' } });
    await entorno.prisma.asignacion.create({
      data: { negocioId: n.negocio.id, pedidoId: pedido.id, domiciliarioTelegramId: '900000011', asignadoPorTelegramId: n.admin, expiraEn: new Date('2026-12-01T09:50:00-05:00') },
    });
    await request(app.getHttpServer()).post('/api/cron/frequent').expect(401);
    const r = await request(app.getHttpServer()).post('/api/cron/frequent').set('X-Cron-Secret', ENTORNO_PRUEBA.secretoCron).expect(200);
    expect(r.body).toEqual({ asignacionesExpiradas: 1, supresionesAplicadas: 0, senalesInterrumpidas: 0 });
    expect(sim.ultimo(n.admin).texto).toMatch(/no respondió en 3 minutos/);
  });

  it('el cron diario acepta solo «Authorization: Bearer <secreto>»', async () => {
    await request(app.getHttpServer()).get('/api/cron/daily').set('X-Cron-Secret', ENTORNO_PRUEBA.secretoCron).expect(401);
    const r = await request(app.getHttpServer()).get('/api/cron/daily').set('Authorization', `Bearer ${ENTORNO_PRUEBA.secretoCron}`).expect(200);
    expect(r.body).toEqual({ solicitudesExpiradas: 0, tramitesDesistidos: 0, titularesSuprimidos: 0 });
  });
});

describe('http — sesión de la Mini App (ADR-008)', () => {
  it('rechaza initData con firma falsa, de otro bot o vencido', async () => {
    for (const dato of [initData(CLIENTE, ahoraS()).replace(/hash=[0-9a-f]+/, 'hash=00'), initData(CLIENTE, ahoraS(), '999:OTRO'), initData(CLIENTE, ahoraS() - 25 * 3600), '']) {
      await request(app.getHttpServer()).post('/api/auth/telegram-miniapp').send({ initData: dato }).expect(401);
    }
  });

  it('con initData válido entrega un token; sin token o con uno vencido o alterado la API responde 401', async () => {
    const r = await request(app.getHttpServer()).post('/api/auth/telegram-miniapp').send({ initData: initData(CLIENTE, ahoraS()) }).expect(200);
    expect(r.body.perfil).toEqual({ usuarioId: null, esDueno: false, vinculos: [], clienteDe: [] });
    expect(r.body.sesion).toEqual({ sub: CLIENTE, usuario_id: null, telegram_id: CLIENTE, negocio_id: null, rol: null });
    const token = r.body.token as string;
    await request(app.getHttpServer()).get('/api/miniapp/perfil').set('Authorization', `Bearer ${token}`).expect(200);
    await request(app.getHttpServer()).get('/api/miniapp/perfil').expect(401);
    await request(app.getHttpServer()).get('/api/miniapp/perfil').set('Authorization', `Bearer ${token.slice(0, -2)}xx`).expect(401);
    const vencido = tokenDe(CLIENTE, null, null, new Date(sim.reloj.ahora().getTime() - 2 * 3600_000));
    await request(app.getHttpServer()).get('/api/miniapp/perfil').set('Authorization', `Bearer ${vencido}`).expect(401);
  });
});

describe('http — catálogo y pedido desde la Mini App', () => {
  async function preparar() {
    const n = await negocioActivo(entorno.prisma);
    const negocioId = n.negocio.id;
    for (let dia = 0; dia < 7; dia++) await entorno.prisma.horarioAtencion.create({ data: { negocioId, diaSemana: dia, apertura: '06:00', cierre: '23:00' } });
    const zona = await entorno.prisma.zonaCobertura.create({ data: { negocioId, nombreBarrio: 'Barrio Prueba', nombreNormalizado: 'barrio prueba', tarifaDomicilio: 5000 } });
    const pago = await entorno.prisma.formaPagoNegocio.create({ data: { negocioId, tipo: 'TRANSFERENCIA', nombre: 'Nequi', cobroAlEntregar: false } });
    const categoria = await entorno.prisma.categoriaProducto.create({ data: { negocioId, nombre: 'Comidas', nombreNormalizado: 'comidas' } });
    const arepa = await entorno.prisma.producto.create({ data: { cantidadDisponible: 100, cantidadRegistrada: true, negocioId, categoriaId: categoria.id, nombre: 'Arepa', nombreNormalizado: 'arepa', precio: 6000 } });
    const u = await entorno.prisma.usuario.create({ data: { telegramId: CLIENTE, nombreCuenta: 'Cliente Prueba' } });
    await entorno.prisma.clienteNegocio.create({ data: { negocioId, usuarioId: u.id, telefonoVerificado: '+573000000031' } });
    const token = tokenDe(CLIENTE, negocioId, 'CLIENTE');
    return { ...n, negocioId, zona, pago, arepa, token, usuarioId: u.id };
  }

  it('el catálogo de la Mini App es el mismo que el del chat (SPEC-003 AC-011)', async () => {
    const ctx = await preparar();
    const r = await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/catalogo`).set('Authorization', `Bearer ${ctx.token}`).expect(200);
    const chat = await sim.deps.servicios.catalogo.catalogoParaCliente(CLIENTE, ctx.negocioId, 'CHAT');
    expect(chat.ok && r.body.valor).toEqual(chat.ok && chat.valor);
  });

  it('DEC-E110: la Mini App cotiza y entrega el pedido al chat, donde llega el pin nativo, el resumen y la confirmación', async () => {
    const ctx = await preparar();
    const pedido = { items: [{ productoId: ctx.arepa.id, cantidad: 2 }], zonaId: ctx.zona.id, direccion: 'Calle Prueba 12-34', referencias: 'Casa azul', formaPagoId: ctx.pago.id };
    const auth = { Authorization: `Bearer ${ctx.token}` };
    const cot = await request(app.getHttpServer()).post(`/api/miniapp/negocios/${ctx.negocioId}/cotizacion`).set(auth).send({ items: pedido.items, zonaId: ctx.zona.id }).expect(200);
    expect(cot.body.valor).toEqual({ subtotal: 12000, tarifa: 5000, total: 17000 });
    const r = await request(app.getHttpServer()).post(`/api/miniapp/negocios/${ctx.negocioId}/pedidos/continuar-en-chat`).set(auth).send(pedido).expect(200);
    expect(r.body.valor).toEqual({ subtotal: 12000, tarifa: 5000, total: 17000 });
    expect(await entorno.prisma.pedido.count()).toBe(0);
    // El bot pide el pin en el chat con el botón nativo de ubicación.
    const llamada = sim.llamadas.filter((l) => l.metodo === 'sendMessage' && String(l.datos.chat_id) === CLIENTE).pop();
    expect(llamada?.datos.reply_markup.keyboard.flat()[0]).toMatchObject({ request_location: true });
    await sim.ubicacion(CLIENTE, 5.07, -75.51);
    expect(sim.ultimo(CLIENTE).texto).toMatch(/Total: \$17\.000/);
    await sim.boton(CLIENTE, 'cE');
    expect(await entorno.prisma.pedido.findFirstOrThrow()).toMatchObject({ estado: 'RECIBIDO', puntoEntregaLat: 5.07, total: 17000, referencias: 'Casa azul' });
  });

  it('la Mini App no puede crear el pedido sin pasar por el pin del chat, ni con datos inválidos', async () => {
    const ctx = await preparar();
    const auth = { Authorization: `Bearer ${ctx.token}` };
    await request(app.getHttpServer()).post(`/api/miniapp/negocios/${ctx.negocioId}/pedidos`).set(auth).send({}).expect(404);
    const base = { items: [{ productoId: ctx.arepa.id, cantidad: 1 }], zonaId: ctx.zona.id, direccion: 'Calle Prueba 12-34', formaPagoId: ctx.pago.id };
    const url = `/api/miniapp/negocios/${ctx.negocioId}/pedidos/continuar-en-chat`;
    expect((await request(app.getHttpServer()).post(url).set(auth).send({ ...base, direccion: '  ' }).expect(422)).body.error).toBe('DATO_OBLIGATORIO');
    expect((await request(app.getHttpServer()).post(url).set(auth).send({ ...base, formaPagoId: 'otra' }).expect(422)).body.error).toBe('FORMA_PAGO_INVALIDA');
    expect((await request(app.getHttpServer()).post(url).set(auth).send({ ...base, items: [] }).expect(422)).body.error).toBe('PRODUCTO_NO_DISPONIBLE');
    expect(sim.enviados(CLIENTE)).toHaveLength(0);
  });

  it('otra persona no ve el catálogo, los barrios ni puede gestionar productos del negocio', async () => {
    const ctx = await preparar();
    // Token con el negocio en la ruta pero de alguien que no pertenece: el servicio lo rechaza contra la base.
    const ajeno = { Authorization: `Bearer ${tokenDe('900000077', ctx.negocioId, 'ADMIN')}` };
    await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/catalogo`).set(ajeno).expect(403);
    await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/zonas`).set(ajeno).expect(403);
    const r = await request(app.getHttpServer()).patch(`/api/miniapp/negocios/${ctx.negocioId}/productos/${ctx.arepa.id}/precio`).set(ajeno).send({ precio: 1, confirmado: true }).expect(403);
    expect(r.body).toMatchObject({ error: 'SIN_PERMISO' });
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: ctx.arepa.id } })).precio).toBe(6000);
  });

  it('el login entrega usuario, negocio y rol; con varios negocios la Mini App elige uno', async () => {
    const ctx = await preparar();
    const otro = await negocioActivo(entorno.prisma, 'Negocio B', 'Manizales', '900000003');
    await entorno.prisma.clienteNegocio.create({ data: { negocioId: otro.negocio.id, usuarioId: ctx.usuarioId, telefonoVerificado: '+573000000031' } });
    const sinElegir = await request(app.getHttpServer()).post('/api/auth/telegram-miniapp').send({ initData: initData(CLIENTE, ahoraS()) }).expect(200);
    expect(sinElegir.body.sesion).toMatchObject({ usuario_id: ctx.usuarioId, negocio_id: null, rol: null });
    const elegido = await request(app.getHttpServer()).post('/api/auth/telegram-miniapp').send({ initData: initData(CLIENTE, ahoraS()), negocioId: ctx.negocioId }).expect(200);
    expect(elegido.body.sesion).toEqual({ sub: CLIENTE, usuario_id: ctx.usuarioId, telegram_id: CLIENTE, negocio_id: ctx.negocioId, rol: 'CLIENTE' });
    await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/catalogo`).set('Authorization', `Bearer ${elegido.body.token}`).expect(200);
    const ajeno = await request(app.getHttpServer()).post('/api/auth/telegram-miniapp').send({ initData: initData('900000077', ahoraS()), negocioId: ctx.negocioId }).expect(403);
    expect(ajeno.body).toMatchObject({ error: 'SIN_PERMISO' });
  });

  it('el administrador entra con su rol de personal', async () => {
    const ctx = await preparar();
    const r = await request(app.getHttpServer()).post('/api/auth/telegram-miniapp').send({ initData: initData(ctx.admin, ahoraS()) }).expect(200);
    expect(r.body.sesion).toMatchObject({ negocio_id: ctx.negocioId, rol: 'ADMIN' });
  });

  it('quien es administrador y también cliente entra como personal, o como cliente si lo pide; sin ser cliente no puede pedirlo', async () => {
    const ctx = await preparar();
    const admin = await entorno.prisma.usuario.findUniqueOrThrow({ where: { telegramId: ctx.admin } });
    const login = (telegramId: string, rol?: string) =>
      request(app.getHttpServer()).post('/api/auth/telegram-miniapp').send({ initData: initData(telegramId, ahoraS()), negocioId: ctx.negocioId, rol });
    expect((await login(ctx.admin, 'CLIENTE').expect(403)).body.error).toBe('NO_ES_CLIENTE');
    await entorno.prisma.clienteNegocio.create({ data: { negocioId: ctx.negocioId, usuarioId: admin.id, telefonoVerificado: '+573000000002' } });
    expect((await login(ctx.admin).expect(200)).body.sesion.rol).toBe('ADMIN');
    const comoCliente = await login(ctx.admin, 'CLIENTE').expect(200);
    expect(comoCliente.body.sesion).toMatchObject({ negocio_id: ctx.negocioId, rol: 'CLIENTE' });
    await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/zonas`).set('Authorization', `Bearer ${comoCliente.body.token}`).expect(200);
    // Pedir otro papel distinto de «CLIENTE» no cambia nada: el personal sale de la base, no de la petición.
    expect((await login(CLIENTE, 'ADMIN').expect(200)).body.sesion.rol).toBe('CLIENTE');
  });

  it('entrega la foto subida por el bot sin exponer el token; el catálogo marca qué productos tienen foto', async () => {
    const ctx = await preparar();
    await entorno.prisma.producto.update({ where: { id: ctx.arepa.id }, data: { imagenFileId: 'foto-arepa' } });
    const imagen = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
    const descargas: string[] = [];
    const fetchReal = global.fetch;
    const espia = jest.spyOn(global, 'fetch').mockImplementation(async (url, init) => {
      if (String(url).startsWith('https://api.telegram.org/file/')) {
        descargas.push(String(url));
        return new Response(imagen, { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
      }
      return fetchReal(url, init);
    });
    try {
      const auth = { Authorization: `Bearer ${ctx.token}` };
      const catalogo = await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/catalogo`).set(auth).expect(200);
      expect(catalogo.body.valor[0]).toMatchObject({ productoId: ctx.arepa.id, conImagen: true });
      const r = await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/productos/${ctx.arepa.id}/imagen`).set(auth).expect(200);
      expect(r.headers['content-type']).toBe('image/jpeg');
      expect(r.headers['cache-control']).toBe('private, max-age=3600');
      expect(Buffer.compare(r.body as Buffer, imagen)).toBe(0);
      expect(descargas).toEqual([`https://api.telegram.org/file/bot${ENTORNO_PRUEBA.tokenBot}/photos/foto-arepa.jpg`]);
      expect(JSON.stringify(r.headers)).not.toContain(ENTORNO_PRUEBA.tokenBot);

      // Sin sesión, de otra persona, o un producto desactivado para el cliente: no hay foto.
      await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/productos/${ctx.arepa.id}/imagen`).expect(401);
      const ajeno = { Authorization: `Bearer ${tokenDe('900000077', ctx.negocioId, 'CLIENTE')}` };
      await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/productos/${ctx.arepa.id}/imagen`).set(ajeno).expect(403);
      await entorno.prisma.producto.update({ where: { id: ctx.arepa.id }, data: { estado: 'DESACTIVADO' } });
      await request(app.getHttpServer()).get(`/api/miniapp/negocios/${ctx.negocioId}/productos/${ctx.arepa.id}/imagen`).set(auth).expect(404);
      expect(descargas).toHaveLength(1);
    } finally {
      espia.mockRestore();
    }
  });

  it('DEC-E111: el personal sube la foto desde la Mini App; el bot la guarda en Telegram y queda su file_id', async () => {
    const ctx = await preparar();
    const url = `/api/miniapp/negocios/${ctx.negocioId}/productos/${ctx.arepa.id}/imagen`;
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300_000, 7)]).toString('base64');
    const personal = { Authorization: `Bearer ${tokenDe(ctx.admin, ctx.negocioId, 'ADMIN')}` };

    // Un cliente no gestiona fotos; un archivo que no es foto se rechaza; sin confirmar solo valida.
    await request(app.getHttpServer()).post(url).set({ Authorization: `Bearer ${ctx.token}` }).send({ imagenBase64: jpeg, confirmado: true }).expect(403);
    expect((await request(app.getHttpServer()).post(url).set(personal).send({ imagenBase64: Buffer.from('hola').toString('base64'), confirmado: true }).expect(422)).body.error).toBe('IMAGEN_INVALIDA');
    expect((await request(app.getHttpServer()).post(url).set(personal).send({ imagenBase64: jpeg }).expect(200)).body.valor).toEqual({ requiereConfirmacion: true });
    expect(sim.llamadas.filter((l) => l.metodo === 'sendPhoto')).toHaveLength(0);

    const r = await request(app.getHttpServer()).post(url).set(personal).send({ imagenBase64: jpeg, confirmado: true }).expect(200);
    expect(r.body.valor).toEqual({ requiereConfirmacion: false, aplicado: true });
    const envio = sim.llamadas.find((l) => l.metodo === 'sendPhoto')!;
    expect(String(envio.datos.chat_id)).toBe(ctx.admin);
    expect(envio.datos.caption).toBe('Foto de producto guardada desde la Mini App.');
    expect((await entorno.prisma.producto.findUniqueOrThrow({ where: { id: ctx.arepa.id } })).imagenFileId).toBe('foto-subida');

    const pesada = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(1_600_000, 7)]).toString('base64');
    expect((await request(app.getHttpServer()).post(url).set(personal).send({ imagenBase64: pesada, confirmado: true }).expect(422)).body.mensaje).toMatch(/muy pesada/);
  });

  it('con varios papeles en el mismo negocio: entra como administradora por defecto, como domiciliaria si lo pide, y conserva los permisos de administradora', async () => {
    const ctx = await preparar();
    const admin = await entorno.prisma.usuario.findUniqueOrThrow({ where: { telegramId: ctx.admin } });
    // El papel de domiciliario se crea antes que el de administrador: el orden en la base no debe decidir.
    await entorno.prisma.vinculacionPersonal.updateMany({ where: { usuarioId: admin.id }, data: { creadaEn: new Date('2026-01-02') } });
    await entorno.prisma.vinculacionPersonal.create({ data: { negocioId: ctx.negocioId, usuarioId: admin.id, rol: 'DOMICILIARIO', disponible: true, creadaEn: new Date('2026-01-01') } });
    await entorno.prisma.vinculacionPersonal.create({ data: { negocioId: ctx.negocioId, usuarioId: admin.id, rol: 'EMPLEADO', creadaEn: new Date('2026-01-01') } });
    const login = (rol?: string) =>
      request(app.getHttpServer()).post('/api/auth/telegram-miniapp').send({ initData: initData(ctx.admin, ahoraS()), negocioId: ctx.negocioId, rol });
    expect((await login().expect(200)).body.sesion.rol).toBe('ADMIN');
    expect((await login('DOMICILIARIO').expect(200)).body.sesion.rol).toBe('DOMICILIARIO');
    expect((await login('EMPLEADO').expect(200)).body.sesion.rol).toBe('EMPLEADO');
    // Los permisos de administradora siguen vigentes aunque también sea domiciliaria del negocio.
    expect((await sim.deps.servicios.configuracion.configurarTope(ctx.admin, ctx.negocioId, '4')).ok).toBe(true);
    expect(await sim.deps.servicios.catalogo.listarCategorias(ctx.admin, ctx.negocioId)).toMatchObject({ ok: true });
    // Un aviso al personal no llega dos veces a la misma persona por tener dos papeles.
    await sim.deps.servicios.despacho.cambiarDisponibilidad(ctx.admin, false, true);
    expect(sim.enviados(ctx.admin).filter((m) => /no disponible/.test(m.texto))).toHaveLength(1);
  });

  it('un token de un negocio no sirve en las rutas de otro (aislamiento por negocio)', async () => {
    const ctx = await preparar();
    const otro = await negocioActivo(entorno.prisma, 'Negocio B', 'Manizales', '900000003');
    const r = await request(app.getHttpServer()).get(`/api/miniapp/negocios/${otro.negocio.id}/catalogo`).set('Authorization', `Bearer ${ctx.token}`).expect(403);
    expect(r.body).toMatchObject({ error: 'OTRO_NEGOCIO' });
  });
});
