import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CONFIGURACION } from '../../js/configuracion.js';

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url), 'utf8');

test('la firma conserva su texto exacto y toma la versión de la configuración', () => {
  const componente = leer('js/presentacion/firma.js');
  assert.ok(componente.includes("texto: 'by Chiguin' }"));
  assert.ok(componente.includes('`v${CONFIGURACION.version}`'));
});

test('la versión es única en configuración y paquete', () => {
  assert.equal(CONFIGURACION.version, '1.0.0');
  assert.equal(JSON.parse(leer('package.json')).version, CONFIGURACION.version);
  assert.equal(JSON.parse(leer('package-lock.json')).version, CONFIGURACION.version);
});

test('la firma se monta una sola vez desde el punto de entrada', () => {
  assert.equal(leer('js/principal.js').match(/montarFirma\(/g).length, 1);
  assert.ok(!leer('index.html').includes('by Chiguin'));
});

test('la firma permanece fija en la esquina inferior derecha', () => {
  const regla = /\n\.firma \{([^}]*)\}/.exec(leer('estilos/componentes.css'))[1];
  assert.match(regla, /position: fixed; right: 12px; bottom: calc\(8px/);
  assert.doesNotMatch(regla, /left:|top:|display: none|visibility: hidden|opacity/);
});

test('los documentos exportados conservan la autoría', () => {
  assert.ok(leer('js/infraestructura/documentosWord.js').includes("linea('by Chiguin'"));
  assert.ok(leer('js/presentacion/impresion.js').includes("'ParvuLog · by Chiguin'"));
});

test('la aplicación no carga recursos externos ni usa rastreadores', () => {
  const archivos = ['index.html', ...['estilos', 'js'].flatMap((carpeta) =>
    readdirSync(new URL(`../../${carpeta}`, import.meta.url), { recursive: true })
      .filter((nombre) => /\.(js|css)$/.test(nombre))
      .map((nombre) => `${carpeta}/${nombre.replaceAll('\\', '/')}`))];
  for (const ruta of archivos) {
    const contenido = leer(ruta).replaceAll('https://chiguin.com', '').replaceAll('http://www.w3.org/2000/svg', '');
    assert.doesNotMatch(contenido, /https?:\/\//, ruta);
    assert.doesNotMatch(contenido, /innerHTML|insertAdjacentHTML|document\.write/, ruta);
  }
});

test('la política de contenido publicada coincide con la del documento', () => {
  const meta = /Content-Security-Policy" content="([^"]+)"/.exec(leer('index.html'))[1];
  const cabecera = /Content-Security-Policy: (.+)/.exec(leer('_headers'))[1].trim();
  assert.equal(cabecera, `${meta}; frame-ancestors 'none'`);
});
