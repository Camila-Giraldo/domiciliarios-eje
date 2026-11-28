/**
 * Piezas comunes de los contratos de módulo (escritas en S3).
 * Los servicios se entregan con cada método lanzando NoImplementado; los agentes B los implementan.
 */

export class NoImplementado extends Error {
  constructor(metodo: string) {
    super(`No implementado: ${metodo}`);
    this.name = 'NoImplementado';
  }
}

/** Resultado de una operación de negocio: éxito con valor, o rechazo con código y mensaje para el usuario. */
export type Resultado<T = void> =
  | { ok: true; valor: T }
  | { ok: false; error: string; mensaje: string };

/** Puerto de salida hacia el bot de Telegram. En pruebas se reemplaza por un espía; nunca se envía nada real. */
export interface Notificador {
  enviar(telegramId: string, plantilla: string, datos?: Record<string, string>): Promise<void>;
}

/** Puerto de reloj: permite fijar la hora en las pruebas de plazos. */
export interface Reloj {
  ahora(): Date;
}

/** Puerto de registro técnico (logs). En pruebas se captura para verificar que no expone datos sensibles. */
export interface Registro {
  info(mensaje: string, contexto?: Record<string, unknown>): void;
  error(mensaje: string, contexto?: Record<string, unknown>): void;
}
