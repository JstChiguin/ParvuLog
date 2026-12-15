import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearDictado } from '../../js/infraestructura/reconocimientoVoz.js';

function preparar(t, esAndroid = false) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const sesiones = [];
  const frases = [];
  const avisos = [];
  const fallos = [];
  class Reconocimiento {
    constructor() {
      sesiones.push(this);
    }
    start() {}
    stop() {}
    abort() {}
  }
  const dictado = crearDictado({
    Reconocimiento,
    esAndroid,
    alRecibirFrase: (frase) => frases.push(frase),
    alAvisar: (aviso) => avisos.push(aviso),
    alFallar: (fallo) => fallos.push(fallo),
  });
  const emitir = (sesion, textos, desde = textos.length - 1) =>
    sesion.onresult({ resultIndex: desde, results: textos.map((texto) => Object.assign([{ transcript: texto }], { isFinal: true })) });
  return { dictado, sesiones, frases, avisos, fallos, emitir };
}

test('conserva las palabras repetidas legítimamente', (t) => {
  const { dictado, sesiones, frases, emitir } = preparar(t);
  dictado.iniciar();
  emitir(sesiones[0], ['no']);
  emitir(sesiones[0], ['no', 'no']);
  assert.deepEqual(frases, ['no', 'no']);
});

test('no procesa dos veces el mismo resultado', (t) => {
  const { dictado, sesiones, frases, emitir } = preparar(t);
  dictado.iniciar();
  emitir(sesiones[0], ['hola']);
  emitir(sesiones[0], ['hola'], 0);
  assert.deepEqual(frases, ['hola']);
});

test('reinicia la sesión y acepta la misma frase otra vez', (t) => {
  const { dictado, sesiones, frases, emitir } = preparar(t, true);
  dictado.iniciar();
  assert.equal(sesiones[0].continuous, false);
  emitir(sesiones[0], ['otra vez']);
  sesiones[0].onend();
  t.mock.timers.tick(300);
  emitir(sesiones[1], ['otra vez']);
  assert.deepEqual(frases, ['otra vez', 'otra vez']);
});

test('limita los reintentos cuando falla la red', (t) => {
  const { dictado, sesiones, fallos } = preparar(t);
  dictado.iniciar();
  for (let i = 0; i < 4; i++) {
    sesiones.at(-1).onerror({ error: 'network' });
    sesiones.at(-1).onend();
    t.mock.timers.tick(300);
  }
  assert.equal(sesiones.length, 4);
  assert.equal(fallos.length, 1);
  assert.equal(dictado.estaActivo(), false);
});

test('al descartar ignora resultados tardíos; al detener los acepta', (t) => {
  const { dictado, sesiones, frases, emitir } = preparar(t);
  dictado.iniciar();
  dictado.detener();
  emitir(sesiones[0], ['final']);
  dictado.iniciar();
  dictado.descartar();
  emitir(sesiones[1], ['descartada']);
  assert.deepEqual(frases, ['final']);
});
