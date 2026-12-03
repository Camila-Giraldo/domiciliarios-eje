import { defineConfig, devices } from '@playwright/test';

/** Pantallazos de la Mini App publicada (ver captura.spec.ts). No forma parte de la suite de pruebas. */
export default defineConfig({
  testDir: '.',
  timeout: 90_000,
  workers: 1,
  use: { baseURL: 'https://domiciliarios-eje-miniapp.vercel.app', ...devices['Pixel 7'], deviceScaleFactor: 2 },
});
