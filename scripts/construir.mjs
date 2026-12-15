import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PUBLICABLES = [
  'index.html',
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  '_headers',
  'estilos',
  'js',
  'librerias',
  'fuentes',
];

const raiz = fileURLToPath(new URL('..', import.meta.url));
const salida = join(raiz, 'dist');

await rm(salida, { recursive: true, force: true });
await mkdir(salida);
for (const elemento of PUBLICABLES) await cp(join(raiz, elemento), join(salida, elemento), { recursive: true });
console.log(`Compilación lista en ${salida}`);
