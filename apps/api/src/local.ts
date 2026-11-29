/**
 * Prueba local con un celular real, sin desplegar: el bot recibe los mensajes por long polling (no usa webhook)
 * y las tareas del cron de cada minuto corren aquí mismo. Uso: npm run bot:local (lee apps/api/.env).
 * Solo para el computador de desarrollo; en producción el bot entra por el webhook de Vercel.
 */
import 'reflect-metadata';
import { armarDependencias } from './http/aplicacion';

async function arrancar() {
  const { bot, servicios } = armarDependencias();

  // El mismo trabajo que el cron externo de cada minuto y el diario (ADR-003).
  setInterval(() => {
    servicios.despacho.expirarAsignacionesVencidas().catch((e) => console.error('cron de cada minuto:', (e as Error).message));
    servicios.privacidad.aplicarDiferidas().catch((e) => console.error('cron de cada minuto:', (e as Error).message));
    servicios.seguimiento.revisarSenal().catch((e) => console.error('cron de cada minuto:', (e as Error).message));
    servicios.seguimiento.depurarRecorridos().catch((e) => console.error('cron de cada minuto:', (e as Error).message));
  }, 60_000);
  setInterval(() => {
    servicios.identidad.expirarSolicitudesVencidas().catch((e) => console.error('cron diario:', (e as Error).message));
    servicios.privacidad.tareaDiaria().catch((e) => console.error('cron diario:', (e as Error).message));
  }, 3_600_000);

  // Si el bot ya recibe mensajes por el webhook de Vercel, el modo local lo dejaría sin servicio: no arranca.
  const webhook = await bot.api.getWebhookInfo();
  if (webhook.url && process.env.FORZAR_LOCAL !== 'si') {
    console.error(`El bot está publicado (webhook en ${new URL(webhook.url).host}). El modo local lo desconectaría; usa FORZAR_LOCAL=si solo si quieres eso.`);
    process.exit(1);
  }
  await bot.api.deleteWebhook();
  await bot.api.setMyCommands([
    { command: 'menu', description: 'Ver mis opciones' },
    { command: 'registrar_negocio', description: 'Registrar mi negocio' },
    { command: 'pedir', description: 'Hacer un pedido' },
    { command: 'mis_pedidos', description: 'Mis pedidos en curso' },
    { command: 'ver_estado', description: 'Estado de mis pedidos' },
    { command: 'servicios', description: 'Mis servicios (domiciliario)' },
    { command: 'privacidad', description: 'Mis datos, consultas y reclamos' },
    { command: 'cancelar', description: 'Cancelar lo que estoy haciendo' },
  ]);
  console.log('Bot local escuchando. Escríbele desde Telegram. Ctrl+C para detenerlo.');
  await bot.start({ drop_pending_updates: true });
}

arrancar().catch((e) => {
  console.error('No se pudo arrancar el bot:', (e as Error).message);
  process.exit(1);
});
