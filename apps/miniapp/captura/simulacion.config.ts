import { defineConfig, devices } from '@playwright/test';

/**
 * Pantallazos de simulación (ver simulacion.spec.ts): la Mini App compilada en modo producción con la clave real de
 * Mapbox y la API simulada. No forma parte de la suite de pruebas.
 */
export default defineConfig({
  testDir: '.',
  testMatch: 'simulacion.spec.ts',
  timeout: 90_000,
  workers: 1,
  use: { baseURL: 'http://localhost:5175', ...devices['Pixel 7'], deviceScaleFactor: 2 },
  webServer: {
    command: 'npx vite build --mode production --outDir node_modules/.simulacion && npx vite preview --outDir node_modules/.simulacion --port 5175 --strictPort',
    url: 'http://localhost:5175',
    reuseExistingServer: false,
    cwd: '..',
    env: { VITE_API_URL: 'http://api.prueba' },
  },
});
