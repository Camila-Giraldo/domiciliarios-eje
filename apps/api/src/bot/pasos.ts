/** Registro de pasos de conversación: qué hacer con un texto, contacto, ubicación o foto según el flujo en curso. */
import { Ctx } from './ayudantes';
import { Sesion } from './sesiones';
import { Servicios } from './servicios';

export type Paso<T> = (ctx: Ctx, s: Servicios, sesion: Sesion, entrada: T) => Promise<void>;

export interface Contacto {
  telefono: string;
  telegramIdDelContacto: string;
}

export interface Ubicacion {
  lat: number;
  lng: number;
  enVivo: boolean;
}

export class Pasos {
  readonly texto = new Map<string, Paso<string>>();
  readonly contacto = new Map<string, Paso<Contacto>>();
  readonly ubicacion = new Map<string, Paso<Ubicacion>>();
  readonly foto = new Map<string, Paso<string>>();
  /** «ver estado» escrito como texto, además del comando /ver_estado (SPEC-004 RF-019). */
  verEstado?: (ctx: Ctx) => Promise<void>;
}
