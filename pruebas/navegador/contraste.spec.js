import { expect, registrar, sembrar, test } from './apoyo.js';

const CATEGORIAS = ['exploración', 'arte', 'motricidad', 'lenguaje', 'matemática', 'socioafectivo', 'rutina', 'otro'];

test.use({ contextOptions: { reducedMotion: 'reduce' } });
test.describe.configure({ timeout: 120000 });

function medirContraste() {
  const leerColor = (texto) => {
    const [r, g, b, a = 1] = texto.match(/[\d.]+/g).map(Number);
    return { r, g, b, a };
  };
  const mezclar = (encima, fondo) => ({
    r: encima.r * encima.a + fondo.r * (1 - encima.a),
    g: encima.g * encima.a + fondo.g * (1 - encima.a),
    b: encima.b * encima.a + fondo.b * (1 - encima.a),
    a: 1,
  });
  const luminancia = ({ r, g, b }) => {
    const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const razon = (uno, otro) => {
    const [mayor, menor] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a);
    return (mayor + 0.05) / (menor + 0.05);
  };
  const fondosDe = (elemento) => {
    const cadena = [];
    for (let nodo = elemento; nodo; nodo = nodo.parentElement) cadena.unshift(nodo);
    let fondos = [{ r: 255, g: 255, b: 255, a: 1 }];
    for (const nodo of cadena) {
      const estilo = getComputedStyle(nodo);
      const color = leerColor(estilo.backgroundColor);
      if (color.a > 0) fondos = fondos.map((fondo) => mezclar(color, fondo));
      if (estilo.backgroundImage.includes('gradient')) {
        const paradas = estilo.backgroundImage.match(/rgba?\([^)]+\)/g).map(leerColor);
        fondos = paradas.flatMap((parada) => fondos.map((fondo) => mezclar(parada, fondo)));
      }
    }
    return fondos;
  };

  const fallos = [];
  for (const elemento of document.querySelectorAll('body *')) {
    if (elemento.closest('[inert], [aria-hidden="true"], :disabled, option, svg')) continue;
    const estilo = getComputedStyle(elemento);
    if (!elemento.getClientRects().length || estilo.visibility !== 'visible') continue;
    let opacidad = 1;
    for (let nodo = elemento; nodo; nodo = nodo.parentElement) opacidad *= Number(getComputedStyle(nodo).opacity);
    if (opacidad < 0.1) continue;

    const textos = [];
    const propio = [...elemento.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (elemento.matches('input:not([type="file"]), textarea, select')) {
      if (elemento.value) textos.push([elemento.value, estilo.color]);
      else if (elemento.placeholder) textos.push([elemento.placeholder, getComputedStyle(elemento, '::placeholder').color]);
    } else if (/[\p{L}\p{N}↑↓✓✕]/u.test(propio)) textos.push([propio, estilo.color]);

    const tamano = parseFloat(estilo.fontSize);
    const minimo = tamano >= 24 || (tamano >= 18.66 && Number(estilo.fontWeight) >= 700) ? 3 : 4.5;
    for (const [texto, color] of textos) {
      const tinta = leerColor(color);
      tinta.a *= opacidad;
      const peor = Math.min(...fondosDe(elemento).map((fondo) => razon(mezclar(tinta, fondo), fondo)));
      if (peor < minimo) fallos.push(`${texto.slice(0, 40)} → ${peor.toFixed(2)}:1`);
    }
  }
  return [...new Set(fallos)];
}

const comprobar = async (page, estado) => expect.soft(await page.evaluate(medirContraste), estado).toEqual([]);

async function comprobarAlPasarElCursor(page, raiz) {
  for (const boton of await page.locator(`${raiz} :is(button, a):visible:enabled`).all()) {
    await boton.hover();
    await comprobar(page, `cursor sobre ${await boton.textContent()}`);
  }
}

test('contraste AA en pantalla principal, categorías y estados', async ({ page }) => {
  await sembrar(page, CATEGORIAS.map((cat, i) => ({ id: Date.now() + i, text: 'Texto ficticio', cat, actNombre: `Actividad ${cat}` })));
  await page.locator('#todasBtn').click();
  await comprobar(page, 'inicio');
  for (const boton of await page.locator('.pill').all()) {
    await boton.click();
    await comprobar(page, `categoría ${await boton.textContent()}`);
  }
  await page.getByRole('button', { name: 'Editar: Actividad arte' }).click();
  await comprobar(page, 'edición y aviso flotante');
  await page.locator('#archivoRespaldo').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('x') });
  await expect(page.locator('#errorBanner')).toBeVisible();
  await comprobar(page, 'error');
  await page.evaluate(() => document.getElementById('avisoDanos').classList.add('show'));
  await comprobar(page, 'aviso de datos dañados');
  await comprobarAlPasarElCursor(page, '#aplicacion');
});

test('contraste AA en informe, recorrido y bitácora vacía', async ({ page }) => {
  await page.goto('/');
  await comprobar(page, 'bitácora vacía');
  await registrar(page, 'Texto ficticio');
  await page.locator('#generateReportBtn').click();
  await comprobar(page, 'informe');
  await comprobarAlPasarElCursor(page, '#reportModal');
  await page.keyboard.press('Escape');
  await page.locator('#ayudaBtn').click();
  for (let paso = 0; paso < 12; paso++) {
    await comprobar(page, `recorrido, paso ${paso + 1}`);
    await page.keyboard.press('ArrowRight');
  }
  await comprobarAlPasarElCursor(page, '.recorrido');
});

test('el icono del micrófono se distingue de su fondo en reposo y grabando', async ({ page }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {}
      stop() {}
      abort() {}
    };
  });
  await page.goto('/');
  const contraste = () =>
    page.locator('#micBtn').evaluate((boton) => {
      const paradas = getComputedStyle(boton).backgroundImage.match(/rgb\([^)]+\)/g);
      return Math.min(
        ...paradas.map((parada) => {
          const [r, g, b] = parada.match(/\d+/g).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
          return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
        }),
      );
    });
  expect(await contraste()).toBeGreaterThanOrEqual(3);
  await page.locator('#micBtn').click();
  expect(await contraste()).toBeGreaterThanOrEqual(3);
});
