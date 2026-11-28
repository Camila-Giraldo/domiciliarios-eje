/** Arma la aplicación NestJS con sus dependencias (inyectables para las pruebas). */
import { DynamicModule, INestApplication, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj } from '../comunes/contrato';
import { RegistroConsola, RelojSistema } from '../comunes/adaptadores';
import { NotificadorTelegram } from '../comunes/notificador-telegram';
import { UbicacionesTelegram } from '../comunes/ubicaciones-telegram';
import { UbicacionesChat } from '../modulos/seguimiento/seguimiento.contrato';
import { OpcionesBot, crearBot } from '../bot/bot';
import { armarServicios } from '../bot/servicios';
import { Entorno, leerEntorno } from './configuracion-entorno';
import {
  AutenticacionControlador, CronControlador, DEPENDENCIAS, Dependencias, GuardMiniApp, MiniAppControlador, TelegramControlador,
} from './controladores';

export interface OpcionesAplicacion {
  prisma?: PrismaClient;
  reloj?: Reloj;
  registro?: Registro;
  entorno?: Entorno;
  bot?: OpcionesBot;
  /** Solo pruebas: reemplaza el notificador real. */
  notificador?: Notificador;
}

export function armarDependencias(o: OpcionesAplicacion = {}): Dependencias {
  const entorno = o.entorno ?? leerEntorno();
  const prisma = o.prisma ?? new PrismaClient();
  const reloj = o.reloj ?? new RelojSistema();
  const registro = o.registro ?? new RegistroConsola();
  // El notificador usa la API del bot; el bot usa los servicios: se enlazan con una referencia diferida.
  let api: NotificadorTelegram | undefined;
  const notificador: Notificador = o.notificador ?? { enviar: (id, p, d) => api!.enviar(id, p, d) };
  let mapas: UbicacionesTelegram | undefined;
  const ubicaciones: UbicacionesChat = {
    iniciar: (c, lat, lng) => mapas!.iniciar(c, lat, lng),
    actualizar: (c, m, lat, lng) => mapas!.actualizar(c, m, lat, lng),
    detener: (c, m) => mapas!.detener(c, m),
  };
  const servicios = armarServicios(prisma, notificador, reloj, registro, ubicaciones);
  const bot = crearBot(entorno.tokenBot, servicios, o.bot);
  api = new NotificadorTelegram(bot.api, registro);
  mapas = new UbicacionesTelegram(bot.api);
  return { servicios, bot, entorno };
}

@Module({})
export class AplicacionModulo {
  static con(dependencias: Dependencias): DynamicModule {
    return {
      module: AplicacionModulo,
      controllers: [TelegramControlador, CronControlador, AutenticacionControlador, MiniAppControlador],
      providers: [{ provide: DEPENDENCIAS, useValue: dependencias }, GuardMiniApp],
    };
  }
}

/** Límite del cuerpo JSON: la foto de producto llega en base64 ya reducida por la Mini App (DEC-E111). */
export const LIMITE_CUERPO = '3mb';

/** Ajustes comunes de la aplicación HTTP (también los usan las pruebas). Crear la app con bodyParser: false. */
export function configurarAplicacion(app: NestExpressApplication): void {
  app.useBodyParser('json', { limit: LIMITE_CUERPO });
  app.enableCors({ origin: process.env.MINIAPP_ORIGEN ?? false });
}

export async function crearAplicacion(o: OpcionesAplicacion = {}): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AplicacionModulo.con(armarDependencias(o)), { logger: ['error', 'warn'], bodyParser: false });
  configurarAplicacion(app);
  await app.init();
  return app;
}
