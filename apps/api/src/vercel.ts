/** Entrada de la función serverless en Vercel (ADR-001): reutiliza la aplicación entre invocaciones en caliente. */
import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'http';
import { INestApplication } from '@nestjs/common';
import { crearAplicacion } from './http/aplicacion';

let aplicacion: Promise<INestApplication> | undefined;

export default async function manejador(req: IncomingMessage, res: ServerResponse): Promise<void> {
  aplicacion ??= crearAplicacion();
  const app = await aplicacion;
  app.getHttpAdapter().getInstance()(req, res);
}
