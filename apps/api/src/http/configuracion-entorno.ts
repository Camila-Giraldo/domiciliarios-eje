/** Variables de entorno de la API. Ningún secreto se escribe en el código ni en los logs. */
export interface Entorno {
  tokenBot: string;
  secretoWebhook: string;
  secretoCron: string;
  secretoJwt: string;
}

export function leerEntorno(env: NodeJS.ProcessEnv = process.env): Entorno {
  const faltan = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_WEBHOOK_SECRETO', 'CRON_SECRETO', 'JWT_SECRETO'].filter((k) => !env[k]);
  if (faltan.length) throw new Error(`Faltan variables de entorno: ${faltan.join(', ')}`);
  return {
    tokenBot: env.TELEGRAM_BOT_TOKEN!,
    secretoWebhook: env.TELEGRAM_WEBHOOK_SECRETO!,
    secretoCron: env.CRON_SECRETO!,
    secretoJwt: env.JWT_SECRETO!,
  };
}
