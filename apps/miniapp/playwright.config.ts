import { defineConfig, devices } from '@playwright/test';

/** E2E de la Mini App con Telegram simulado y la API simulada en el navegador (e2e/apoyo.ts). Datos sintéticos. */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  use: { baseURL: 'http://localhost:5173', ...devices['Pixel 7'] },
  webServer: {
    command: 'npx vite --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: false,
    env: { VITE_API_URL: 'http://api.prueba' },
  },
});
