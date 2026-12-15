import AxeBuilder from '@axe-core/playwright';
import { expect, registrar, test } from './apoyo.js';

test('el servidor aplica las cabeceras y no expone archivos fuera de la aplicación', async ({ request }) => {
  const respuesta = await request.get('/');
  const cabeceras = respuesta.headers();
  expect(cabeceras['content-security-policy']).toContain("default-src 'none'");
  expect(cabeceras['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(cabeceras['x-content-type-options']).toBe('nosniff');
  expect(cabeceras['referrer-policy']).toBe('no-referrer');
  expect(cabeceras['permissions-policy']).toContain('microphone=(self)');
  for (const ruta of ['/_headers', '/package.json', '/%2e%2e%2fpackage.json']) expect((await request.get(ruta)).status(), ruta).toBe(404);
});

test('sin violaciones de la política de contenido durante el uso', async ({ page }) => {
  await page.addInitScript(() => {
    window.violaciones = [];
    document.addEventListener('securitypolicyviolation', (e) => window.violaciones.push(e.violatedDirective));
    window.print = () => {};
  });
  await page.goto('/');
  await registrar(page, 'Texto ficticio');
  await page.getByRole('button', { name: /^Exportar Word/ }).click();
  await expect(page.locator('#toast')).toHaveText('📝 Word descargado');
  await page.getByRole('button', { name: /^Imprimir:/ }).click();
  await page.locator('#ayudaBtn').click();
  expect(await page.evaluate(() => window.violaciones)).toEqual([]);
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const analizar = (page) => new AxeBuilder({ page }).analyze();
const resumen = (resultado) => resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);

test('accesibilidad de la pantalla principal, el informe y el recorrido', async ({ page }) => {
  await page.goto('/');
  await registrar(page, 'Texto ficticio');
  expect(resumen(await analizar(page))).toEqual([]);
  await page.locator('#generateReportBtn').click();
  expect(resumen(await analizar(page))).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.locator('#reportModal')).toBeHidden();
  await page.locator('#ayudaBtn').click();
  expect(resumen(await analizar(page))).toEqual([]);
});

test('las categorías y el guardado funcionan solo con teclado', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '📖 Lenguaje' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: '📖 Lenguaje' })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#transcriptBox').focus();
  await page.keyboard.type('Texto ficticio');
  await page.locator('#saveBtn').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.hi-cat-badge')).toHaveText('📖 Lenguaje');
});
