import { readFileSync } from 'node:fs';
import { expect, irAlFinal, registrar, test } from './apoyo.js';

const CONTROLES = [
  '#zonaContexto', '#zonaCategorias', '#micRing', '#zonaDescripcion', '#zonaComplementos', '#saveBtn',
  '#zonaFechas', '#historyList', '#zonaInformes', '#zonaRespaldo', '#ayudaBtn',
];

test.describe('primer ingreso', () => {
  test.use({ omitirRecorrido: false });

  test('el recorrido aparece, destaca cada control, se omite y se puede repetir', async ({ page }) => {
    await page.goto('/');
    const tarjeta = page.locator('.recorrido-tarjeta');
    await expect(tarjeta).toContainText('Paso 1 de 12');
    for (let paso = 2; paso <= 12; paso++) {
      await tarjeta.getByRole('button', { name: 'Siguiente →' }).click();
      await expect(tarjeta).toContainText(`Paso ${paso} de 12`);
      const estado = await page.evaluate(() => {
        const t = document.querySelector('.recorrido-tarjeta').getBoundingClientRect();
        const f = document.querySelector('.recorrido-foco').getBoundingClientRect();
        const s = document.getElementById('firma').getBoundingClientRect();
        const cruza = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
        return {
          dentro: t.left >= 0 && t.top >= 0 && t.right <= innerWidth && t.bottom <= innerHeight,
          focoVisible: f.height >= 24 && f.top < innerHeight && f.bottom > 0,
          tapaDestacado: cruza(t, f),
          tapaFirma: cruza(t, s),
        };
      });
      expect(estado, `paso ${paso}`).toEqual({ dentro: true, focoVisible: true, tapaDestacado: false, tapaFirma: false });
      const sobreElControl = await page.evaluate((selector) => {
        const o = document.querySelector(selector).getBoundingClientRect();
        const f = document.querySelector('.recorrido-foco').getBoundingClientRect();
        const cubreAncho = f.left <= o.left + 1 && f.right >= Math.min(o.right, innerWidth - 4) - 1;
        const altoCubierto = Math.min(f.bottom, o.bottom) - Math.max(f.top, o.top);
        return cubreAncho && altoCubierto >= Math.min(24, o.height);
      }, CONTROLES[paso - 2]);
      expect(sobreElControl, `paso ${paso} sobre ${CONTROLES[paso - 2]}`).toBe(true);
    }
    await tarjeta.getByRole('button', { name: 'Finalizar' }).click();
    await expect(tarjeta).toHaveCount(0);
    await page.reload();
    await expect(tarjeta).toHaveCount(0);
    await page.locator('#ayudaBtn').click();
    await expect(tarjeta).toContainText('Paso 1 de 12');
    await tarjeta.getByRole('button', { name: 'Omitir' }).click();
    await expect(tarjeta).toHaveCount(0);
    await expect(page.locator('#ayudaBtn')).toBeFocused();
    await registrar(page, 'Texto ficticio');
    await irAlFinal(page);
    await page.locator('#ayudaBtn').click();
    await expect(tarjeta).toContainText('Paso 1 de 12');
  });

  test('se omite con Escape y no vuelve a aparecer', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.recorrido')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await page.reload();
    await expect(page.locator('.recorrido')).toHaveCount(0);
  });
});

test('las flechas solo aparecen cuando hay contenido en esa dirección', async ({ page }) => {
  await page.goto('/');
  const subir = page.locator('#subirBtn');
  const bajar = page.locator('#bajarBtn');
  await expect(subir).toBeHidden();
  await expect(bajar).toBeVisible();
  await bajar.click();
  await expect(subir).toBeVisible();
  await irAlFinal(page);
  await expect(bajar).toBeHidden();
  await subir.click();
  await expect(bajar).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 3000 });
  await expect(subir).toBeHidden();
  await expect(bajar).toBeHidden();
});

test('en una posición intermedia se ven ambas flechas y el informe corto no muestra ninguna', async ({ page }) => {
  await page.goto('/');
  await page.locator('#bajarBtn').click();
  await expect(page.locator('#subirBtn')).toBeVisible();
  await expect(page.locator('#bajarBtn')).toBeVisible();
  await registrar(page, 'Texto ficticio');
  await page.setViewportSize({ width: 1280, height: 1400 });
  await page.locator('#generateReportBtn').click();
  await expect(page.locator('#subirBtn')).toBeHidden();
  await expect(page.locator('#bajarBtn')).toBeHidden();
});

test('el pie ofrece año, contacto, copia y portafolio', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const pie = page.locator('footer');
  await expect(pie).toContainText(`© ${new Date().getFullYear()} · ParvuLog`);
  await expect(pie.getByRole('link', { name: 'contacto@chiguin.com' })).toHaveAttribute('href', 'mailto:contacto@chiguin.com');
  const portafolio = pie.getByRole('link', { name: 'Ver portafolio' });
  await expect(portafolio).toHaveAttribute('href', 'https://chiguin.com');
  await expect(portafolio).toHaveAttribute('target', '_blank');
  await expect(portafolio).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://chiguin.com"]')).toHaveCount(1);
  const lugar = await page.evaluate(() => {
    const pie = document.querySelector('footer');
    const [marca, contacto] = [...pie.children].map((e) => e.getBoundingClientRect());
    return {
      esElUltimo: pie === document.getElementById('aplicacion').lastElementChild,
      bajoLaTarjeta: pie.getBoundingClientRect().top >= document.querySelector('.card').getBoundingClientRect().bottom,
      enColumnas: contacto.left >= marca.right,
      apilado: contacto.top >= marca.bottom,
      ancho: innerWidth,
    };
  });
  expect(lugar.esElUltimo && lugar.bajoLaTarjeta).toBe(true);
  expect(lugar.ancho > 540 ? lugar.enColumnas : lugar.apilado).toBe(true);
  await pie.getByRole('button', { name: 'Copiar correo de contacto' }).click();
  await expect(page.locator('#toast')).toHaveText('✓ Correo copiado');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('contacto@chiguin.com');
});

test('no hay desbordamiento horizontal con contenido largo', async ({ page }) => {
  await page.goto('/');
  await registrar(page, 'palabra'.repeat(80), 'nombre'.repeat(40));
  for (const ancho of [320, 360, 768, 960, 1280]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${ancho}px`).toBeLessThanOrEqual(0);
  }
});

test('favicon compilado, idéntico al original y decodificable', async ({ page, request }) => {
  await page.goto('/');
  const iconos = await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll((lista) => lista.map((l) => l.getAttribute('href')));
  expect(iconos).toEqual(['favicon.ico', 'favicon.svg', 'apple-touch-icon.png']);
  for (const [ruta, tipo] of [['favicon.ico', 'image/x-icon'], ['favicon.svg', 'image/svg+xml'], ['apple-touch-icon.png', 'image/png']]) {
    const respuesta = await request.get(`/${ruta}`);
    expect(respuesta.status()).toBe(200);
    expect(respuesta.headers()['content-type']).toBe(tipo);
    for (const origen of [`../../${ruta}`, `../../dist/${ruta}`]) {
      expect((await respuesta.body()).equals(readFileSync(new URL(origen, import.meta.url))), origen).toBe(true);
    }
    const ancho = await page.evaluate(async (direccion) => {
      const imagen = new Image();
      imagen.src = direccion;
      await imagen.decode();
      return imagen.naturalWidth;
    }, ruta);
    expect(ancho).toBeGreaterThan(0);
  }
});
