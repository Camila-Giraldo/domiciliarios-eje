/**
 * Endpoints HTTP (ARQ-001): webhook del bot (COMP-001), tareas programadas (COMP-014), sesión de la Mini App (COMP-003)
 * y la API que consume la Mini App para catálogo y pedidos del incremento 1. Toda decisión de permisos la toma el servicio.
 */
import {
  Body, CanActivate, Controller, ExecutionContext, Get, HttpCode, HttpException, Inject, Injectable, Param, Patch, Post, Query, Req, Res, UseGuards,
} from '@nestjs/common';
import { Bot } from 'grammy';
import { Resultado } from '../comunes/contrato';
import { Servicios } from '../bot/servicios';
import { PedidoDesdeMiniApp, continuarPedidoEnChat } from '../bot/flujos/pedidos';
import { RolSesion, contextosDe } from '../comunes/perfil';
import { Entorno } from './configuracion-entorno';
import { firmarToken, validarInitData, verificarToken } from './seguridad';

export const DEPENDENCIAS = 'DEPENDENCIAS';

export interface Dependencias {
  servicios: Servicios;
  bot: Bot;
  entorno: Entorno;
}

const ESTADO_HTTP: Record<string, number> = { SIN_PERMISO: 403, NO_ENCONTRADO: 404, NO_ES_CLIENTE: 403 };

/** Traduce un Resultado del servicio a la respuesta HTTP: éxito con su valor, o el código y mensaje del rechazo. */
function responder<T>(r: Resultado<T>): { valor: T } {
  if (r.ok) return { valor: r.valor };
  throw new HttpException({ error: r.error, mensaje: r.mensaje }, ESTADO_HTTP[r.error] ?? 422);
}

function noAutorizado(): never {
  throw new HttpException({ error: 'NO_AUTORIZADO', mensaje: 'Credencial ausente o inválida.' }, 401);
}

@Controller('api/telegram')
export class TelegramControlador {
  private iniciado?: Promise<void>;
  constructor(@Inject(DEPENDENCIAS) private readonly d: Dependencias) {}

  /** Telegram envía el secreto configurado en setWebhook en esta cabecera; sin él se rechaza. */
  @Post('webhook')
  @HttpCode(200)
  async webhook(@Req() req: { headers: Record<string, string | undefined>; body: unknown }) {
    if (req.headers['x-telegram-bot-api-secret-token'] !== this.d.entorno.secretoWebhook) noAutorizado();
    this.iniciado ??= this.d.bot.isInited() ? Promise.resolve() : this.d.bot.init();
    await this.iniciado;
    await this.d.bot.handleUpdate(req.body as never);
    return { ok: true };
  }
}

@Controller('api/cron')
export class CronControlador {
  constructor(@Inject(DEPENDENCIAS) private readonly d: Dependencias) {}

  /** Cron externo cada minuto (ADR-003): asignaciones sin respuesta en 3 minutos (SPEC-005 RF-005). */
  @Post('frequent')
  @HttpCode(200)
  async frecuente(@Req() req: { headers: Record<string, string | undefined> }) {
    if (req.headers['x-cron-secret'] !== this.d.entorno.secretoCron) noAutorizado();
    const asignacionesExpiradas = await this.d.servicios.despacho.expirarAsignacionesVencidas();
    return { asignacionesExpiradas };
  }

  /** Vercel Cron diario (envía «Authorization: Bearer <CRON_SECRET>»): solicitudes vencidas a los 7 días (SPEC-001 RF-018). */
  @Get('daily')
  async diario(@Req() req: { headers: Record<string, string | undefined> }) {
    if (req.headers.authorization !== `Bearer ${this.d.entorno.secretoCron}`) noAutorizado();
    const solicitudesExpiradas = await this.d.servicios.identidad.expirarSolicitudesVencidas();
    return { solicitudesExpiradas };
  }
}

@Controller('api/auth')
export class AutenticacionControlador {
  constructor(@Inject(DEPENDENCIAS) private readonly d: Dependencias) {}

  /**
   * Intercambia el initData firmado por Telegram por un token de sesión de la Mini App (ADR-008):
   * { usuario_id, telegram_id, negocio_id, rol }. Con varios negocios, la Mini App elige uno enviando negocioId;
   * sin elegir, el token sale sin negocio y solo sirve para leer el perfil. Quien es personal y también cliente del
   * mismo negocio entra como personal, salvo que pida rol «CLIENTE» (botón «Hacer un pedido»); el papel pedido se
   * acepta solo si la persona lo tiene en ese negocio.
   */
  @Post('telegram-miniapp')
  @HttpCode(200)
  async miniApp(@Body() cuerpo: { initData?: string; negocioId?: string; rol?: string }) {
    const ahora = this.d.servicios.reloj.ahora();
    const usuario = validarInitData(cuerpo?.initData ?? '', this.d.entorno.tokenBot, ahora);
    if (!usuario) noAutorizado();
    const perfil = await this.d.servicios.perfil(usuario.telegramId);
    const contextos = contextosDe(perfil);
    let elegido = cuerpo?.negocioId
      ? contextos.find((c) => c.negocioId === cuerpo.negocioId)
      : contextos.length === 1 ? contextos[0] : undefined;
    if (cuerpo?.negocioId && !elegido) {
      throw new HttpException({ error: 'SIN_PERMISO', mensaje: 'No perteneces a ese negocio.' }, 403);
    }
    if (elegido && cuerpo?.rol === 'CLIENTE' && elegido.rol !== 'CLIENTE') {
      if (!perfil.clienteDe.some((c) => c.negocioId === elegido!.negocioId)) {
        throw new HttpException({ error: 'NO_ES_CLIENTE', mensaje: 'Para pedir, entra primero con el enlace de clientes del negocio en el chat del bot.' }, 403);
      }
      elegido = { negocioId: elegido.negocioId, rol: 'CLIENTE' };
    }
    const sesion: SesionMiniApp = {
      sub: usuario.telegramId, usuario_id: perfil.usuarioId, telegram_id: usuario.telegramId,
      negocio_id: elegido?.negocioId ?? null, rol: elegido?.rol ?? null,
    };
    return { token: firmarToken({ ...sesion }, this.d.entorno.secretoJwt, ahora), sesion, perfil };
  }
}

export interface SesionMiniApp {
  sub: string;
  usuario_id: string | null;
  telegram_id: string;
  negocio_id: string | null;
  rol: RolSesion | null;
}

/**
 * Exige «Authorization: Bearer <token>» de la Mini App (COMP-003) y aplica el aislamiento por negocio (COMP-004):
 * una ruta de un negocio solo se atiende si es el negocio del token. El papel lo vuelve a validar cada servicio contra
 * la base, así una suspensión o un cambio de papel rige de inmediato aunque el token siga vigente.
 */
@Injectable()
export class GuardMiniApp implements CanActivate {
  constructor(@Inject(DEPENDENCIAS) private readonly d: Dependencias) {}

  canActivate(contexto: ExecutionContext): boolean {
    const req = contexto.switchToHttp().getRequest();
    const [tipo, token] = String(req.headers.authorization ?? '').split(' ');
    const datos = tipo === 'Bearer' && token ? verificarToken(token, this.d.entorno.secretoJwt, this.d.servicios.reloj.ahora()) : null;
    if (!datos?.sub || datos.telegram_id !== datos.sub) noAutorizado();
    const negocioRuta = req.params?.negocioId;
    if (negocioRuta && negocioRuta !== datos.negocio_id) {
      throw new HttpException({ error: 'OTRO_NEGOCIO', mensaje: 'Tu sesión es de otro negocio; ábrela de nuevo desde ese negocio.' }, 403);
    }
    req.telegramId = String(datos.sub);
    req.sesion = datos;
    return true;
  }
}

type PeticionAutenticada = { telegramId: string };

@Controller('api/miniapp')
@UseGuards(GuardMiniApp)
export class MiniAppControlador {
  constructor(@Inject(DEPENDENCIAS) private readonly d: Dependencias) {}

  private get s() {
    return this.d.servicios;
  }

  @Get('perfil')
  async perfil(@Req() req: PeticionAutenticada) {
    return { valor: await this.s.perfil(req.telegramId) };
  }

  /** SPEC-003 RF-009, AC-011: la Mini App ve el mismo catálogo que el chat. */
  @Get('negocios/:negocioId/catalogo')
  async catalogo(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string, @Query('vista') vista?: string) {
    return responder(vista === 'personal'
      ? await this.s.catalogo.catalogoParaPersonal(req.telegramId, negocioId, 'MINIAPP')
      : await this.s.catalogo.catalogoParaCliente(req.telegramId, negocioId, 'MINIAPP'));
  }

  /**
   * Foto del producto (ADR-007). Si se subió por el bot, el servidor la descarga de Telegram y la reenvía: la dirección
   * de descarga de Telegram lleva el token del bot y nunca llega al navegador. Si tiene URL pública, redirige a ella.
   */
  @Get('negocios/:negocioId/productos/:productoId/imagen')
  async imagen(
    @Req() req: PeticionAutenticada,
    @Param('negocioId') negocioId: string,
    @Param('productoId') productoId: string,
    @Res() res: { status(c: number): unknown; setHeader(k: string, v: string): void; end(b?: Buffer): void; redirect(u: string): void },
  ) {
    const r = responder(await this.s.catalogo.imagenDeProducto(req.telegramId, negocioId, productoId)).valor;
    if ('url' in r) return res.redirect(r.url);
    const archivo = await this.d.bot.api.getFile(r.fileId);
    if (!archivo.file_path) throw new HttpException({ error: 'NO_ENCONTRADO', mensaje: 'La foto ya no está disponible.' }, 404);
    const descarga = await fetch(`https://api.telegram.org/file/bot${this.d.entorno.tokenBot}/${archivo.file_path}`);
    if (!descarga.ok) throw new HttpException({ error: 'NO_ENCONTRADO', mensaje: 'La foto ya no está disponible.' }, 404);
    res.setHeader('Content-Type', descarga.headers.get('content-type')?.startsWith('image/') ? descarga.headers.get('content-type')! : 'image/jpeg');
    // Privada: la ve solo quien tiene sesión en el negocio; el navegador la guarda una hora.
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.end(Buffer.from(await descarga.arrayBuffer()));
  }

  @Get('negocios/:negocioId/categorias')
  async categorias(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string) {
    return responder(await this.s.catalogo.listarCategorias(req.telegramId, negocioId));
  }

  @Post('negocios/:negocioId/categorias')
  async crearCategoria(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string, @Body() b: { nombre: string }) {
    return responder(await this.s.catalogo.crearCategoria(req.telegramId, negocioId, b?.nombre ?? '', 'MINIAPP'));
  }

  @Post('negocios/:negocioId/productos')
  async crearProducto(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string, @Body() b: Parameters<Servicios['catalogo']['registrarProducto']>[2]) {
    return responder(await this.s.catalogo.registrarProducto(req.telegramId, negocioId, b, 'MINIAPP'));
  }

  @Patch('negocios/:negocioId/productos/:productoId/precio')
  async precio(@Req() req: PeticionAutenticada, @Param('negocioId') n: string, @Param('productoId') p: string, @Body() b: { precio: number; confirmado?: boolean }) {
    return responder(await this.s.catalogo.modificarPrecio(req.telegramId, n, p, Number(b?.precio), !!b?.confirmado));
  }

  @Patch('negocios/:negocioId/productos/:productoId/estado')
  async estado(@Req() req: PeticionAutenticada, @Param('negocioId') n: string, @Param('productoId') p: string, @Body() b: { estado: 'ACTIVO' | 'AGOTADO' | 'DESACTIVADO'; confirmado?: boolean }) {
    return responder(await this.s.catalogo.cambiarEstado(req.telegramId, n, p, b?.estado, !!b?.confirmado));
  }

  @Patch('negocios/:negocioId/productos/:productoId')
  async producto(@Req() req: PeticionAutenticada, @Param('negocioId') n: string, @Param('productoId') p: string, @Body() b: { cambios: Record<string, string>; confirmado?: boolean }) {
    return responder(await this.s.catalogo.modificarProducto(req.telegramId, n, p, b?.cambios ?? {}, !!b?.confirmado));
  }

  @Get('negocios/:negocioId/zonas')
  async zonas(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string) {
    if (!(await this.s.esDelNegocio(req.telegramId, negocioId))) responder({ ok: false, error: 'SIN_PERMISO', mensaje: 'Ingresa con el enlace o el código del negocio.' });
    return { valor: await this.s.configuracion.zonasParaCotizar(negocioId) };
  }

  @Get('negocios/:negocioId/formas-pago')
  async formasPago(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string) {
    if (!(await this.s.esDelNegocio(req.telegramId, negocioId))) responder({ ok: false, error: 'SIN_PERMISO', mensaje: 'Ingresa con el enlace o el código del negocio.' });
    return { valor: await this.s.configuracion.formasPagoParaCliente(negocioId) };
  }

  /** SPEC-004 RF-006, RF-007: suscripción y horario antes de armar el pedido. */
  @Post('negocios/:negocioId/pedidos/inicio')
  @HttpCode(200)
  async iniciar(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string) {
    return responder(await this.s.pedidos.iniciarPedido(req.telegramId, negocioId));
  }

  @Post('negocios/:negocioId/cotizacion')
  @HttpCode(200)
  async cotizar(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string, @Body() b: { items: { productoId: string; cantidad: number }[]; zonaId: string }) {
    return responder(await this.s.pedidos.cotizar(req.telegramId, negocioId, b?.items ?? [], b?.zonaId ?? ''));
  }

  /**
   * DEC-E110: la Mini App entrega el pedido armado (sin ubicación); el bot pide el pin nativo en el chat y allí se confirma.
   * La Mini App no crea pedidos directamente: el punto de entrega solo entra por el pin de Telegram (SPEC-004 RF-018).
   */
  @Post('negocios/:negocioId/pedidos/continuar-en-chat')
  @HttpCode(200)
  async continuarEnChat(@Req() req: PeticionAutenticada, @Param('negocioId') negocioId: string, @Body() b: PedidoDesdeMiniApp) {
    return responder(await continuarPedidoEnChat(this.s, this.d.bot.api, req.telegramId, negocioId, b));
  }

  @Get('mis-pedidos')
  async misPedidos(@Req() req: PeticionAutenticada) {
    return { valor: await this.s.pedidos.misPedidos(req.telegramId) };
  }
}
