import { defineConfig } from '@playwright/test';

const channel = process.env.CI ? undefined : 'msedge';

export default defineConfig({
  testDir: 'pruebas/navegador',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4175',
    channel,
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
  },
  webServer: {
    command: 'node scripts/construir.mjs && node scripts/servidor.mjs dist',
    url: 'http://localhost:4175',
    env: { PUERTO: '4175' },
    reuseExistingServer: false,
  },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'movil', testIgnore: 'resoluciones.spec.js', use: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } },
  ],
});
