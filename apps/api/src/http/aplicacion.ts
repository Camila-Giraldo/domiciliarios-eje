/** Arma la aplicación NestJS con sus dependencias (inyectables para las pruebas). */
import { DynamicModule, INestApplication, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { PrismaClient } from '@prisma/client';
import { Notificador, Registro, Reloj } from '../comunes/contrato';
import { RegistroConsola, RelojSistema } from '../comunes/adaptadores';
import { NotificadorTelegram } from '../comunes/notificador-telegram';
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
  const servicios = armarServicios(prisma, notificador, reloj, registro);
  const bot = crearBot(entorno.tokenBot, servicios, o.bot);
  api = new NotificadorTelegram(bot.api, registro);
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

export async function crearAplicacion(o: OpcionesAplicacion = {}): Promise<INestApplication> {
  const app = await NestFactory.create(AplicacionModulo.con(armarDependencias(o)), { logger: ['error', 'warn'] });
  app.enableCors({ origin: process.env.MINIAPP_ORIGEN ?? false });
  await app.init();
  return app;
}
