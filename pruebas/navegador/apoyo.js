import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  omitirRecorrido: [true, { option: true }],
  vigilancia: [
    async ({ page, baseURL, omitirRecorrido }, usar) => {
      const problemas = [];
      page.on('pageerror', (error) => problemas.push(`excepción: ${error.message}`));
      page.on('console', (mensaje) => mensaje.type() === 'error' && problemas.push(`consola: ${mensaje.text()}`));
      page.on('request', (peticion) => {
        const direccion = peticion.url();
        if (!direccion.startsWith(baseURL) && !/^(blob|data):/.test(direccion)) problemas.push(`externo: ${direccion}`);
      });
      if (omitirRecorrido) await page.addInitScript(() => localStorage.setItem('parvuLogRecorrido', '1.0.0'));
      await usar(problemas);
      expect(problemas).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const hoy = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });

export const irAlFinal = (page) =>
  page.evaluate(() => {
    const aplicacion = document.getElementById('aplicacion');
    const contenedor = getComputedStyle(aplicacion).overflowY === 'auto' ? aplicacion : document.scrollingElement;
    contenedor.scrollTo({ top: contenedor.scrollHeight, behavior: 'instant' });
  });

export async function registrar(page, texto, nombre = 'Actividad ficticia') {
  await page.locator('#transcriptBox').fill(texto);
  await page.locator('#actividadNombre').fill(nombre);
  await page.locator('#saveBtn').click();
}

export async function sembrar(page, registros) {
  await page.goto('/');
  await page.evaluate((lista) => localStorage.setItem('parvuLogHistory', JSON.stringify(lista)), registros);
  await page.reload();
}
