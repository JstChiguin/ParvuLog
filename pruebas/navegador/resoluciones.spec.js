import { expect, registrar, test } from './apoyo.js';

const RESOLUCIONES = [
  [320, 568], [360, 740], [412, 915], [640, 360], [768, 1024], [820, 1180],
  [1023, 700], [1024, 700], [1180, 820], [1280, 800], [1366, 768], [1920, 1080],
];

function buscarTapados(raiz) {
  const zona = document.querySelector(raiz);
  const contenedor = [zona, ...zona.querySelectorAll('.modal')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY))
    ?? document.scrollingElement;
  const cruza = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
  const tapados = new Set();
  const alto = contenedor.clientHeight;
  for (let posicion = 0; ; posicion += 24) {
    contenedor.scrollTo({ top: posicion, behavior: 'instant' });
    const marco = contenedor === document.scrollingElement
      ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      : contenedor.getBoundingClientRect();
    const flotantes = [...document.querySelectorAll('.firma, .flecha:not([hidden])')];
    for (const control of zona.querySelectorAll('a, button, input:not([type="file"]), select, textarea')) {
      const caja = control.getBoundingClientRect();
      const visible = {
        left: Math.max(caja.left, marco.left),
        top: Math.max(caja.top, marco.top),
        right: Math.min(caja.right, marco.right),
        bottom: Math.min(caja.bottom, marco.bottom),
      };
      if (visible.right <= visible.left || visible.bottom <= visible.top) continue;
      for (const flotante of flotantes) {
        if (cruza(visible, flotante.getBoundingClientRect())) {
          tapados.add(`${flotante.id || flotante.className} sobre ${control.id || control.textContent}`);
        }
      }
    }
    if (posicion > contenedor.scrollHeight - alto) break;
  }
  return [...tapados];
}

for (const [ancho, alto] of RESOLUCIONES) {
  test(`firma y flechas no tapan controles en ${ancho}×${alto}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/');
    for (const numero of [1, 2, 3]) await registrar(page, `Texto ficticio ${numero}`);
    expect(await page.evaluate(buscarTapados, '#aplicacion')).toEqual([]);
    await page.locator('#generateReportBtn').click();
    expect(await page.evaluate(buscarTapados, '#reportModal')).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('.firma')).toBeInViewport({ ratio: 1 });
  });
}
