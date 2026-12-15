import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const raizDelProyecto = fileURLToPath(new URL('..', import.meta.url));
const carpeta = resolve(raizDelProyecto, process.argv[2] ?? 'dist');
const puerto = Number(process.env.PUERTO ?? 4180);

const cabeceras = Object.fromEntries(
  (await readFile(join(carpeta, '_headers'), 'utf8'))
    .split(/\r?\n/)
    .filter((linea) => linea.startsWith('  '))
    .map((linea) => {
      const separador = linea.indexOf(':');
      return [linea.slice(0, separador).trim(), linea.slice(separador + 1).trim()];
    }),
);

createServer(async (peticion, respuesta) => {
  try {
    const ruta = decodeURIComponent(new URL(peticion.url, 'http://localhost').pathname);
    const archivo = resolve(carpeta, `.${ruta.endsWith('/') ? `${ruta}index.html` : ruta}`);
    if (!archivo.startsWith(carpeta + sep) || archivo.endsWith('_headers')) throw new Error('ruta no permitida');
    const contenido = await readFile(archivo);
    respuesta.writeHead(200, { ...cabeceras, 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404, cabeceras);
    respuesta.end('No encontrado');
  }
}).listen(puerto, '127.0.0.1', () => console.log(`ParvuLog disponible en http://localhost:${puerto}`));
