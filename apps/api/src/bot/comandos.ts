/**
 * Lista de comandos y botón de menú de Telegram según los papeles de cada persona (presentación; no cambia permisos:
 * cada servicio sigue validando el papel). Telegram la guarda por chat: se actualiza solo cuando cambian los papeles.
 */
import { createHash } from 'crypto';
import { Api } from 'grammy';
import type { BotCommand, MenuButton } from 'grammy/types';
import { Perfil } from '../comunes/perfil';
import { urlMiniApp } from './plantillas';

type Comando = BotCommand;

/** Para quien aún no tiene papel en ningún negocio (lista por defecto del bot). */
export const COMANDOS_INICIO: Comando[] = [
  { command: 'menu', description: 'Ver mis opciones' },
  { command: 'registrar_negocio', description: 'Registrar mi negocio en la plataforma' },
  { command: 'privacidad', description: 'Mis datos, consultas y reclamos' },
  { command: 'cancelar', description: 'Cancelar lo que estoy haciendo' },
];

const DUENO: Comando[] = [
  { command: 'negocios_pendientes', description: 'Solicitudes de registro de negocios' },
  { command: 'suscripciones', description: 'Suscripciones de los negocios' },
  { command: 'festivo', description: 'Agregar un festivo nacional' },
];

const ADMIN: Comando[] = [
  { command: 'pedidos', description: 'Pedidos en curso' },
  { command: 'despacho', description: 'Pedidos sin domiciliario y carga de cada uno' },
  { command: 'registrar_pedido', description: 'Registrar un pedido que llegó por otro canal' },
  { command: 'personal', description: 'Suspender, eliminar o reactivar personal' },
  { command: 'historial', description: 'Historial y trazabilidad de pedidos' },
  { command: 'reportes', description: 'Reportes por estado, zona y ventas' },
  { command: 'solicitudes', description: 'Solicitudes de personal' },
  { command: 'catalogo', description: 'Productos del negocio' },
  { command: 'producto_nuevo', description: 'Agregar un producto' },
  { command: 'categorias', description: 'Categorías del catálogo' },
  { command: 'zonas', description: 'Barrios y tarifas de domicilio' },
  { command: 'horario', description: 'Horario de atención' },
  { command: 'festivos', description: 'Horario en festivos' },
  { command: 'datos', description: 'Datos del negocio' },
  { command: 'accesos', description: 'Enlaces y códigos del negocio' },
  { command: 'consulta_estado', description: 'Activar o desactivar «ver estado»' },
];

const EMPLEADO: Comando[] = [
  { command: 'pedidos', description: 'Pedidos en curso' },
  { command: 'despacho', description: 'Pedidos sin domiciliario' },
  { command: 'registrar_pedido', description: 'Registrar un pedido que llegó por otro canal' },
  { command: 'historial', description: 'Historial y trazabilidad de pedidos' },
  { command: 'catalogo', description: 'Productos del negocio' },
  { command: 'producto_nuevo', description: 'Agregar un producto' },
];

const DOMICILIARIO: Comando[] = [
  { command: 'servicios', description: 'Mis servicios' },
  { command: 'disponible', description: 'Quedar disponible' },
  { command: 'no_disponible', description: 'Quedar no disponible' },
];

const CLIENTE: Comando[] = [
  { command: 'pedir', description: 'Hacer un pedido' },
  { command: 'mis_pedidos', description: 'Mis pedidos en curso' },
  { command: 'ver_estado', description: 'Estado de mis pedidos' },
];

/** Comandos de la persona: los de cada papel que tiene, sin repetir, y al final los de todos. */
export function comandosDe(perfil: Perfil): Comando[] {
  const roles = new Set(perfil.vinculos.map((v) => v.rol));
  const grupos: Comando[][] = [];
  if (perfil.esDueno) grupos.push(DUENO);
  if (roles.has('ADMIN')) grupos.push(ADMIN);
  if (roles.has('EMPLEADO')) grupos.push(EMPLEADO);
  if (roles.has('DOMICILIARIO')) grupos.push(DOMICILIARIO);
  if (perfil.clienteDe.length) grupos.push(CLIENTE);
  const base = perfil.vinculos.length || perfil.clienteDe.length || perfil.esDueno ? COMANDOS_INICIO.filter((c) => c.command !== 'registrar_negocio') : COMANDOS_INICIO;
  const vistos = new Set<string>();
  const lista: Comando[] = [];
  for (const c of [...grupos.flat(), ...base]) {
    if (vistos.has(c.command)) continue;
    vistos.add(c.command);
    lista.push(c);
  }
  return lista;
}

/**
 * Botón de menú junto al campo de escribir: con un solo negocio abre la Mini App de ese negocio (como personal si es
 * administrador o empleado; si no, como cliente). Con varios negocios, o sin Mini App configurada, muestra los comandos.
 */
export function botonMenuDe(perfil: Perfil): MenuButton {
  const personal = perfil.vinculos.filter((v) => v.rol === 'ADMIN' || v.rol === 'EMPLEADO');
  const negociosPersonal = [...new Set(personal.map((v) => v.negocioId))];
  if (negociosPersonal.length === 1) {
    const v = personal[0];
    const url = urlMiniApp({ negocio: v.negocioId, modo: 'personal' });
    if (url) return { type: 'web_app', text: v.nombreComercial.slice(0, 64), web_app: { url } };
  }
  if (!negociosPersonal.length && perfil.clienteDe.length === 1) {
    const c = perfil.clienteDe[0];
    const url = urlMiniApp({ negocio: c.negocioId, modo: 'cliente' });
    if (url) return { type: 'web_app', text: c.nombreComercial.slice(0, 64), web_app: { url } };
  }
  return { type: 'commands' };
}

/** Huella de la lista y el botón: si no cambió, no se vuelve a llamar a Telegram. */
export function huellaMenu(comandos: Comando[], boton: MenuButton): string {
  return createHash('sha256').update(JSON.stringify([comandos, boton])).digest('hex').slice(0, 32);
}

/** Envía a Telegram la lista de comandos y el botón de menú de ese chat. */
export async function aplicarMenu(api: Api, chatId: number, comandos: Comando[], boton: MenuButton): Promise<void> {
  await api.setMyCommands(comandos, { scope: { type: 'chat', chat_id: chatId } });
  await api.setChatMenuButton({ chat_id: chatId, menu_button: boton });
}
