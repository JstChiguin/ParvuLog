import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { expect, hoy, registrar, sembrar, test } from './apoyo.js';

const tarjetas = (page) => page.locator('.history-item');

function textoDeWord(ruta) {
  const zip = readFileSync(ruta);
  for (let i = zip.indexOf('PK\x01\x02'); i >= 0; i = zip.indexOf('PK\x01\x02', i + 4)) {
    const largoNombre = zip.readUInt16LE(i + 28);
    if (zip.toString('utf8', i + 46, i + 46 + largoNombre) !== 'word/document.xml') continue;
    const local = zip.readUInt32LE(i + 42);
    const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const datos = zip.subarray(inicio, inicio + zip.readUInt32LE(i + 20));
    return inflateRawSync(datos).toString('utf8').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
  }
  throw new Error('documento sin contenido');
}

async function descargar(page, boton) {
  const [descarga] = await Promise.all([page.waitForEvent('download'), boton.click()]);
  return { nombre: descarga.suggestedFilename(), ruta: await descarga.path() };
}

test('guardar, editar, persistir y borrar', async ({ page }) => {
  await page.goto('/');
  await page.locator('#educadoraSelect').selectOption('Educadora 2');
  await page.locator('#nivelSelect').selectOption('Medio Menor');
  await page.getByRole('button', { name: '🎨 Arte' }).click();
  await registrar(page, 'Primera línea\nSegunda línea', 'Pintura ficticia');
  await page.reload();
  await expect(tarjetas(page)).toContainText(['Pintura ficticia']);
  await expect(tarjetas(page).locator('.hi-cat-badge')).toHaveText('🎨 Arte');

  await page.getByRole('button', { name: 'Editar: Pintura ficticia' }).click();
  await expect(page.locator('#transcriptBox')).toHaveValue('Primera línea\nSegunda línea');
  await expect(page.locator('#avisoEdicion')).toBeVisible();
  await expect(tarjetas(page)).toHaveCount(1);
  await page.locator('#clearBtn').click();
  await expect(tarjetas(page)).toHaveCount(1);

  await page.getByRole('button', { name: 'Editar: Pintura ficticia' }).click();
  await page.locator('#actividadNombre').fill('Pintura editada');
  await page.locator('#saveBtn').click();
  await expect(tarjetas(page)).toHaveCount(1);
  await expect(tarjetas(page)).toContainText(['Pintura editada']);

  page.once('dialog', (dialogo) => dialogo.dismiss());
  await page.getByRole('button', { name: 'Borrar: Pintura editada' }).click();
  await expect(tarjetas(page)).toHaveCount(1);
  page.once('dialog', (dialogo) => dialogo.accept());
  await page.getByRole('button', { name: 'Borrar: Pintura editada' }).click();
  await expect(tarjetas(page)).toHaveCount(0);
});

test('editar no reemplaza un borrador sin confirmación', async ({ page }) => {
  await page.goto('/');
  await registrar(page, 'Guardado');
  await page.locator('#transcriptBox').fill('Borrador pendiente');
  page.once('dialog', (dialogo) => dialogo.dismiss());
  await page.getByRole('button', { name: /^Editar/ }).click();
  await expect(page.locator('#transcriptBox')).toHaveValue('Borrador pendiente');
});

test('escribir sobre la ayuda del cuadro no la mezcla con el texto', async ({ page }) => {
  await page.goto('/');
  await page.locator('#saveBtn').click();
  await expect(page.locator('#toast')).toHaveText('Dicta o escribe la descripción primero.');
  await page.locator('#transcriptBox').click();
  await page.keyboard.type('Actividad ficticia');
  await page.locator('#saveBtn').click();
  await expect(page.locator('.hi-text')).toHaveText('Actividad ficticia');
});

test('consulta por fecha, borrado acotado y registros antiguos intactos', async ({ page }) => {
  const antiguos = Array.from({ length: 60 }, (_, i) => ({
    id: 1765000000000 + i,
    text: `Antiguo ${i}`,
    actNombre: `Antiguo ${i}`,
    date: '05-12-2026',
    time: '05-12-26, 10:00',
    cat: 'arte',
    participantes: '2',
    educadora: 'Educadora 1',
    nivel: 'Medio Menor',
  }));
  await sembrar(page, antiguos);
  await expect(tarjetas(page)).toHaveCount(0);
  await expect(page.locator('#historyList')).toContainText('Hay 60 en otras fechas');
  await registrar(page, 'De hoy', 'De hoy');
  await expect(tarjetas(page)).toHaveCount(1);
  await page.locator('#fechaConsulta').fill('2026-12-05');
  await expect(tarjetas(page)).toHaveCount(60);
  await page.locator('#todasBtn').click();
  await expect(tarjetas(page)).toHaveCount(61);
  await page.locator('#hoyBtn').click();
  await expect(page.locator('#fechaConsulta')).toHaveValue(hoy());
  page.once('dialog', (dialogo) => dialogo.accept());
  await page.locator('#clearHistoryBtn').click();
  await page.locator('#todasBtn').click();
  await expect(tarjetas(page)).toHaveCount(60);
});

test('respaldo: exportar, validar y restaurar', async ({ page }) => {
  await page.goto('/');
  await registrar(page, 'Para respaldar', 'Respaldo ficticio');
  const respaldo = await descargar(page, page.locator('#exportarBtn'));
  expect(respaldo.nombre).toBe(`respaldo-parvulog-${hoy()}.json`);
  const contenido = readFileSync(respaldo.ruta);
  page.once('dialog', (dialogo) => dialogo.accept());
  await page.locator('#clearHistoryBtn').click();
  await expect(tarjetas(page)).toHaveCount(0);

  const subir = (cuerpo) => page.locator('#archivoRespaldo').setInputFiles({ name: 'r.json', mimeType: 'application/json', buffer: Buffer.from(cuerpo) });
  await subir('{"aplicacion":"Otra"}');
  await expect(page.locator('#errorBanner')).toContainText('no es un respaldo de ParvuLog');
  await expect(tarjetas(page)).toHaveCount(0);
  page.once('dialog', (dialogo) => dialogo.accept());
  await subir(contenido);
  await expect(tarjetas(page)).toContainText(['Respaldo ficticio']);
});

test('Word de un registro y del informe con autoría y sin pie publicitario', async ({ page }) => {
  await page.goto('/');
  await registrar(page, 'Línea uno\nLínea dos', 'Word ficticio');
  const individual = await descargar(page, page.getByRole('button', { name: 'Exportar Word: Word ficticio' }));
  expect(individual.nombre).toBe('Bitacora_Word_ficticio.docx');
  await page.locator('#generateReportBtn').click();
  await expect(page.locator('#reportContent')).toContainText('Word ficticio');
  const informe = await descargar(page, page.locator('#downloadReportWordBtn'));
  expect(informe.nombre).toBe(`Informe_ParvuLog_${hoy()}.docx`);
  for (const archivo of [individual, informe]) {
    const texto = textoDeWord(archivo.ruta);
    expect(texto).toContain('Línea uno\nLínea dos');
    expect(texto).toContain('by Chiguin');
    expect(texto).not.toContain('contacto@chiguin.com');
  }
});

test('impresión de registro, lista e informe', async ({ page }) => {
  await page.addInitScript(() => (window.print = () => (window.impreso = document.getElementById('areaImpresion').innerText)));
  await page.goto('/');
  await registrar(page, 'Texto para imprimir', 'Impresión ficticia');
  await page.emulateMedia({ media: 'print' });
  await page.emulateMedia({ media: 'screen' });
  const botones = [
    page.getByRole('button', { name: 'Imprimir: Impresión ficticia' }),
    page.locator('#printHistoryBtn'),
  ];
  for (const boton of botones) {
    await boton.click();
    expect(await page.evaluate(() => window.impreso)).toContain('Texto para imprimir');
    expect(await page.evaluate(() => window.impreso)).toContain('by Chiguin');
  }
  await page.locator('#generateReportBtn').click();
  await page.locator('#printReportBtn').click();
  expect(await page.evaluate(() => window.impreso)).toContain('Informe Diario de Aula');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#areaImpresion')).toBeVisible();
  for (const selector of ['.firma', 'footer', '.flechas']) await expect(page.locator(selector)).toBeHidden();
});

test('el texto del usuario nunca se interpreta como HTML', async ({ page }) => {
  const carga = '<img src=x onerror="window.atacado=1">';
  await page.addInitScript(() => (window.print = () => {}));
  await page.goto('/');
  await registrar(page, carga, carga);
  await page.locator('#generateReportBtn').click();
  await page.locator('#printReportBtn').click();
  await page.keyboard.press('Escape');
  await page.locator('#printHistoryBtn').click();
  await expect(page.locator('img')).toHaveCount(0);
  expect(await page.evaluate(() => window.atacado)).toBeUndefined();
});

test('datos dañados: la aplicación carga, avisa y conserva la copia', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('parvuLogHistory', '{roto'));
  await page.reload();
  await expect(page.locator('#avisoDanos')).toBeVisible();
  await registrar(page, 'Nuevo registro');
  await expect(tarjetas(page)).toHaveCount(1);
  const copia = await descargar(page, page.locator('#descargarDanadosBtn'));
  expect(JSON.parse(readFileSync(copia.ruta, 'utf8'))).toEqual(['{roto']);
});

test('dictado simulado: conserva repeticiones y lo escrito a mano', async ({ page }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        const resultados = [];
        window.dictar = (frase) => {
          resultados.push(Object.assign([{ transcript: frase }], { isFinal: true }));
          this.onresult({ resultIndex: resultados.length - 1, results: resultados });
        };
      }
      stop() {}
      abort() {}
    };
  });
  await page.goto('/');
  await page.locator('#transcriptBox').fill('Inicio');
  await page.locator('#micBtn').click();
  await expect(page.locator('#micStatus')).toHaveText('Escuchando… hable ahora');
  await page.evaluate(() => ['muy', 'muy', 'bien'].forEach(window.dictar));
  await expect(page.locator('#transcriptBox')).toHaveValue('Inicio muy muy bien');
  await page.locator('#micBtn').click();
  await expect(page.locator('#micBtn')).toHaveAttribute('aria-pressed', 'false');
});

test('importar nunca sobrescribe ni elimina, y sin confirmación no cambia nada', async ({ page }) => {
  await page.goto('/');
  await registrar(page, 'Original que debe quedar', 'Local ficticio');
  const leer = () => page.evaluate(() => localStorage.getItem('parvuLogHistory'));
  const antes = await leer();
  const [local] = JSON.parse(antes);
  const respaldo = {
    aplicacion: 'ParvuLog',
    formato: 1,
    registros: [{ ...local, text: 'Versión distinta con el mismo identificador' }],
  };
  const subir = () =>
    page.locator('#archivoRespaldo').setInputFiles({ name: 'r.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(respaldo)) });

  const preguntas = [];
  page.once('dialog', (dialogo) => {
    preguntas.push(dialogo.message());
    dialogo.dismiss();
  });
  await subir();
  await expect.poll(() => preguntas.length).toBe(1);
  expect(preguntas[0]).toContain('No se borrará nada');
  expect(await leer()).toBe(antes);

  page.once('dialog', (dialogo) => dialogo.accept());
  await subir();
  await expect(tarjetas(page)).toHaveCount(2);
  const despues = JSON.parse(await leer());
  expect(despues).toContainEqual(local);
  expect(new Set(despues.map((r) => r.id)).size).toBe(2);
});
