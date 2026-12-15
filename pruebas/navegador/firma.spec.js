import { readFileSync } from 'node:fs';
import { expect, irAlFinal, test } from './apoyo.js';

const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

async function comprobarFirma(page) {
  const firma = page.locator('.firma');
  await expect(firma).toHaveCount(1);
  await expect(firma).toBeVisible();
  expect(await page.locator('.firma-nombre').textContent()).toBe('by Chiguin');
  expect(await page.locator('.firma-version').textContent()).toBe(`v${version}`);
  const medidas = await firma.evaluate((elemento) => {
    const [nombre, numero] = elemento.children;
    const caja = elemento.getBoundingClientRect();
    const centro = (hijo) => hijo.getBoundingClientRect().x + hijo.getBoundingClientRect().width / 2;
    const estilo = getComputedStyle(elemento);
    elemento.style.pointerEvents = 'auto';
    const encima = elemento.contains(document.elementFromPoint(caja.x + caja.width / 2, caja.y + caja.height / 2));
    elemento.style.pointerEvents = '';
    return {
      posicion: estilo.position,
      opacidad: Number(estilo.opacity),
      derecha: document.documentElement.clientWidth - caja.right,
      abajo: window.innerHeight - caja.bottom,
      izquierda: caja.left,
      desfase: Math.abs(centro(nombre) - centro(numero)),
      debajo: numero.getBoundingClientRect().top >= nombre.getBoundingClientRect().bottom - 1,
      menor: parseFloat(getComputedStyle(numero).fontSize) < parseFloat(getComputedStyle(nombre).fontSize),
      ancho: window.innerWidth,
      encima,
    };
  });
  expect(medidas.posicion).toBe('fixed');
  expect(medidas.opacidad).toBeGreaterThan(0.5);
  expect(medidas.derecha).toBeLessThanOrEqual(24);
  expect(medidas.abajo).toBeLessThanOrEqual(24);
  expect(medidas.izquierda).toBeGreaterThan(medidas.ancho / 2);
  expect(medidas.desfase).toBeLessThanOrEqual(1);
  expect(medidas.debajo && medidas.menor && medidas.encima).toBe(true);
}

test('firma íntegra al inicio, al final, con informe y con recorrido', async ({ page }) => {
  await page.goto('/');
  await comprobarFirma(page);
  await irAlFinal(page);
  await comprobarFirma(page);
  await page.locator('#transcriptBox').fill('Texto ficticio');
  await page.locator('#saveBtn').click();
  await page.locator('#generateReportBtn').click();
  await comprobarFirma(page);
  await page.keyboard.press('Escape');
  await page.locator('#ayudaBtn').click();
  await comprobarFirma(page);
});

test('al final de la página la firma no tapa ningún control', async ({ page }) => {
  await page.goto('/');
  await irAlFinal(page);
  const tapados = await page.evaluate(() => {
    const firma = document.getElementById('firma').getBoundingClientRect();
    return [...document.querySelectorAll('#aplicacion :is(a, button, input, select, textarea), .flecha:not([hidden])')]
      .filter((control) => {
        const caja = control.getBoundingClientRect();
        return caja.right > firma.left && caja.left < firma.right && caja.bottom > firma.top && caja.top < firma.bottom;
      })
      .map((control) => control.textContent);
  });
  expect(tapados).toEqual([]);
});
