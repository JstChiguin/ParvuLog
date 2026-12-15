import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const direccion = new URL(process.argv[2] ?? 'http://localhost:4180/');
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const sinCabecerasPropias = direccion.hostname.endsWith('github.io');
let fallos = 0;

function comprobar(nombre, correcto, detalle = '') {
  if (!correcto) fallos += 1;
  console.log(`${correcto ? 'OK   ' : 'FALLA'} ${nombre}${detalle ? ` (${detalle})` : ''}`);
}

const respuesta = await fetch(direccion);
comprobar('responde correctamente', respuesta.status === 200, `HTTP ${respuesta.status}`);
const cabeceras = [
  ['content-security-policy', "frame-ancestors 'none'"],
  ['x-content-type-options', 'nosniff'],
  ['referrer-policy', 'no-referrer'],
  ['permissions-policy', 'microphone=(self)'],
  ['x-frame-options', 'DENY'],
  ['strict-transport-security', 'max-age'],
];
for (const [nombre, esperado] of cabeceras) {
  const valor = respuesta.headers.get(nombre) ?? '';
  if (sinCabecerasPropias) console.log(`INFO  cabecera ${nombre}: ${valor || 'no disponible en GitHub Pages'}`);
  else comprobar(`cabecera ${nombre}`, valor.includes(esperado), valor || 'ausente');
}

const navegador = await chromium.launch({ channel: process.env.CI ? undefined : 'msedge' });

for (const [equipo, ancho, alto, movil] of [['escritorio', 1280, 800, false], ['móvil', 360, 740, true]]) {
  console.log(`--- ${equipo}`);
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, isMobile: movil, hasTouch: movil, locale: 'es-CL', acceptDownloads: true });
  const pagina = await contexto.newPage();
  const problemas = [];
  pagina.on('pageerror', (error) => problemas.push(error.message));
  pagina.on('console', (mensaje) => mensaje.type() === 'error' && problemas.push(mensaje.text()));
  pagina.on('response', (r) => r.status() >= 400 && problemas.push(`${r.status()} ${r.url()}`));
  pagina.on('request', (peticion) => {
    const url = peticion.url();
    if (!url.startsWith(direccion.origin) && !/^(blob|data):/.test(url)) problemas.push(`externo ${url}`);
  });
  pagina.on('dialog', (dialogo) => dialogo.accept());
  await pagina.addInitScript(() => {
    window.violaciones = [];
    document.addEventListener('securitypolicyviolation', (e) => window.violaciones.push(e.violatedDirective));
    window.print = () => (window.impreso = document.getElementById('areaImpresion').innerText);
  });
  await pagina.goto(direccion.href, { waitUntil: 'networkidle' });

  const tarjeta = pagina.locator('.recorrido-tarjeta');
  comprobar('el recorrido aparece en el primer ingreso', await tarjeta.isVisible());
  for (let paso = 1; paso < 12; paso++) await pagina.keyboard.press('ArrowRight');
  comprobar('el recorrido llega al paso 12', (await tarjeta.textContent()).includes('Paso 12 de 12'));
  await tarjeta.getByRole('button', { name: 'Finalizar' }).click();
  await pagina.locator('#ayudaBtn').click();
  comprobar('el recorrido se puede repetir', (await tarjeta.textContent()).includes('Paso 1 de 12'));
  await tarjeta.getByRole('button', { name: 'Omitir' }).click();

  const firma = await pagina.locator('#firma').evaluate((e) => {
    const caja = e.getBoundingClientRect();
    return {
      nombre: e.children[0].textContent,
      version: e.children[1].textContent,
      fija: getComputedStyle(e).position === 'fixed',
      esquina: innerWidth - caja.right <= 24 && innerHeight - caja.bottom <= 24 && caja.left > innerWidth / 2,
    };
  });
  comprobar('firma exacta y única', firma.nombre === 'by Chiguin' && (await pagina.locator('.firma').count()) === 1);
  comprobar('versión visible', firma.version === `v${version}`, firma.version);
  comprobar('firma fija en la esquina inferior derecha', firma.fija && firma.esquina);

  comprobar('flecha de bajada visible y de subida oculta al inicio', (await pagina.locator('#bajarBtn').isVisible()) && !(await pagina.locator('#subirBtn').isVisible()));
  await pagina.locator('#bajarBtn').click();
  const subida = await pagina.locator('#subirBtn').waitFor({ timeout: 5000 }).then(() => true, () => false);
  comprobar('flecha de subida aparece al desplazarse', subida);

  await pagina.locator('#educadoraSelect').selectOption('Educadora 1');
  await pagina.locator('#transcriptBox').fill('Actividad ficticia de auditoría');
  await pagina.locator('#actividadNombre').fill('Auditoría ficticia');
  await pagina.locator('#saveBtn').click();
  await pagina.reload({ waitUntil: 'networkidle' });
  comprobar('guardar y conservar al recargar', (await pagina.locator('.history-item').count()) === 1);
  await pagina.getByRole('button', { name: 'Editar: Auditoría ficticia' }).click();
  await pagina.locator('#saveBtn').click();
  comprobar('editar sin duplicar', (await pagina.locator('.history-item').count()) === 1);

  const descargar = async (boton) => {
    const [descarga] = await Promise.all([pagina.waitForEvent('download'), boton.click()]);
    return { nombre: descarga.suggestedFilename(), contenido: readFileSync(await descarga.path()) };
  };
  const word = await descargar(pagina.getByRole('button', { name: 'Exportar Word: Auditoría ficticia' }));
  comprobar('exporta Word', word.nombre.endsWith('.docx') && word.contenido.subarray(0, 2).toString() === 'PK');
  const respaldo = await descargar(pagina.locator('#exportarBtn'));
  await pagina.locator('#clearHistoryBtn').click();
  await pagina.locator('#archivoRespaldo').setInputFiles({ name: 'r.json', mimeType: 'application/json', buffer: respaldo.contenido });
  await pagina.locator('.history-item').waitFor();
  comprobar('respaldo exportado y restaurado', (await pagina.locator('.history-item').count()) === 1);
  await pagina.locator('#printHistoryBtn').click();
  comprobar('impresión con autoría', (await pagina.evaluate(() => window.impreso)).includes('by Chiguin'));
  await pagina.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await pagina.locator('#generateReportBtn').click();
  comprobar('genera informe', await pagina.locator('#reportContent').isVisible());
  await pagina.keyboard.press('Escape');

  const enlaces = await pagina.locator('footer a').evaluateAll((lista) => lista.map((a) => `${a.getAttribute('href')} ${a.target} ${a.rel}`.trim()));
  comprobar('contacto en el pie', enlaces.includes('mailto:contacto@chiguin.com'));
  comprobar('portafolio en el pie, en pestaña nueva y seguro', enlaces.includes('https://chiguin.com _blank noopener noreferrer'));
  comprobar('sin desbordamiento horizontal', await pagina.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));

  for (const icono of await pagina.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll((l) => l.map((e) => e.href))) {
    const r = await pagina.request.get(icono);
    comprobar(`favicon ${new URL(icono).pathname}`, r.status() === 200 && r.headers()['content-type'].startsWith('image/'), r.headers()['content-type']);
  }
  comprobar('sin analítica ni rastreadores', !/cloudflareinsights|googletagmanager|google-analytics|beacon\.min/.test(await pagina.content()));
  comprobar('sin violaciones de la política de contenido', (await pagina.evaluate(() => window.violaciones)).length === 0);
  comprobar('sin errores, respuestas fallidas ni solicitudes externas', problemas.length === 0, problemas.slice(0, 4).join(' | '));
  await contexto.close();
}

await navegador.close();
console.log(fallos ? `${fallos} comprobación(es) con fallas` : 'Auditoría sin fallas');
process.exit(fallos ? 1 : 0);
