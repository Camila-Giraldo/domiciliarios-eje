/** Adaptadores de producción de los puertos Reloj y Registro. */
import { Registro, Reloj } from './contrato';

export class RelojSistema implements Reloj {
  ahora(): Date {
    return new Date();
  }
}

/** Escribe una línea JSON por evento. Los servicios solo pasan identificadores técnicos como contexto. */
export class RegistroConsola implements Registro {
  info(mensaje: string, contexto?: Record<string, unknown>): void {
    console.log(JSON.stringify({ nivel: 'info', mensaje, ...contexto, en: new Date().toISOString() }));
  }
  error(mensaje: string, contexto?: Record<string, unknown>): void {
    console.error(JSON.stringify({ nivel: 'error', mensaje, ...contexto, en: new Date().toISOString() }));
  }
}
