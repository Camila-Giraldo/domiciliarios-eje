/** Validación del initData de la Mini App (ADR-008) y sesión con JWT HS256 firmado por el backend. */
import { createHmac, timingSafeEqual } from 'crypto';

/** initData con más de este tiempo se rechaza (evita reutilizar un initData viejo). */
const VIGENCIA_INIT_DATA_S = 24 * 3600;
/** Duración del token de sesión de la Mini App. */
export const VIGENCIA_TOKEN_S = 3600;

function igual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Verifica la firma HMAC-SHA256 que Telegram pone en initData con el token del bot.
 * Devuelve el usuario de Telegram o null si la firma no coincide o el dato venció.
 */
export function validarInitData(initData: string, tokenBot: string, ahora: Date): { telegramId: string; nombreCuenta: string } | null {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const comprobacion = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secreto = createHmac('sha256', 'WebAppData').update(tokenBot).digest();
  const calculado = createHmac('sha256', secreto).update(comprobacion).digest('hex');
  if (!igual(calculado, hash)) return null;
  const fecha = Number(params.get('auth_date'));
  if (!fecha || ahora.getTime() / 1000 - fecha > VIGENCIA_INIT_DATA_S) return null;
  try {
    const usuario = JSON.parse(params.get('user') ?? '');
    if (!usuario?.id) return null;
    const nombreCuenta = [usuario.first_name, usuario.last_name].filter(Boolean).join(' ') || usuario.username || 'Usuario';
    return { telegramId: String(usuario.id), nombreCuenta };
  } catch {
    return null;
  }
}

const b64 = (v: Buffer | string) => Buffer.from(v).toString('base64url');

export function firmarToken(carga: Record<string, unknown>, secreto: string, ahora: Date): string {
  const iat = Math.floor(ahora.getTime() / 1000);
  const cuerpo = `${b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64(JSON.stringify({ ...carga, iat, exp: iat + VIGENCIA_TOKEN_S }))}`;
  return `${cuerpo}.${b64(createHmac('sha256', secreto).update(cuerpo).digest())}`;
}

export function verificarToken(token: string, secreto: string, ahora: Date): Record<string, any> | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  const [cabecera, carga, firma] = partes;
  const esperada = b64(createHmac('sha256', secreto).update(`${cabecera}.${carga}`).digest());
  if (!igual(esperada, firma)) return null;
  try {
    if (JSON.parse(Buffer.from(cabecera, 'base64url').toString()).alg !== 'HS256') return null;
    const datos = JSON.parse(Buffer.from(carga, 'base64url').toString());
    if (typeof datos.exp !== 'number' || datos.exp <= Math.floor(ahora.getTime() / 1000)) return null;
    return datos;
  } catch {
    return null;
  }
}
