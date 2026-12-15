import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearBitacora } from '../../js/aplicacion/bitacora.js';
import { fechaDeRegistro, filtrarPorFecha, resumirRegistros } from '../../js/dominio/registros.js';
import { validarRespaldo } from '../../js/dominio/respaldo.js';
import { nombreDeArchivo, unirFrase } from '../../js/dominio/texto.js';
import { crearRepositorio } from '../../js/infraestructura/almacenamiento.js';

function almacenEnMemoria(inicial = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: (clave) => datos.get(clave) ?? null,
    setItem: (clave, valor) => datos.set(clave, String(valor)),
  };
}

const nuevaBitacora = (almacen = almacenEnMemoria(), momento = new Date(2026, 11, 15, 10, 30)) =>
  crearBitacora(crearRepositorio(almacen), () => momento);

const datosFicticios = (text) => ({ text, actNombre: 'Actividad ficticia', educadora: 'Educadora 1', participantes: '5', cat: 'arte' });

test('no existe un límite que descarte registros antiguos', () => {
  const bitacora = nuevaBitacora();
  for (let i = 0; i < 500; i++) bitacora.guardar(datosFicticios(`Registro ${i}`));
  const registros = bitacora.listar();
  assert.equal(registros.length, 500);
  assert.equal(new Set(registros.map((r) => r.id)).size, 500);
});

test('editar actualiza el mismo registro y conserva su fecha original', () => {
  const almacen = almacenEnMemoria();
  const original = nuevaBitacora(almacen, new Date(2026, 10, 2, 9, 0)).guardar(datosFicticios('Antes'));
  const despues = nuevaBitacora(almacen);
  despues.guardar(datosFicticios('Después'), original.id);
  const [registro, ...resto] = despues.listar();
  assert.equal(resto.length, 0);
  assert.deepEqual([registro.id, registro.fecha, registro.time, registro.text], [original.id, '2026-11-02', original.time, 'Después']);
});

test('los registros de la versión anterior conservan fecha y contenido', () => {
  const antiguo = { id: 1765000000000, text: 'Texto ficticio', date: '05-12-2026', time: '05-12-26, 10:00', participantes: '3', cat: 'arte' };
  const bitacora = nuevaBitacora(almacenEnMemoria({ parvuLogHistory: JSON.stringify([antiguo]) }));
  const [registro] = bitacora.listar();
  assert.equal(registro.text, 'Texto ficticio');
  assert.equal(fechaDeRegistro(registro), '2026-12-05');
  assert.equal(filtrarPorFecha([registro], '2026-12-05').length, 1);
  assert.equal(filtrarPorFecha([registro], '2026-12-06').length, 0);
});

test('el resumen suma participaciones y agrupa categorías', () => {
  const resumen = resumirRegistros([{ cat: 'arte', participantes: '5' }, { cat: 'arte', participantes: '—' }]);
  assert.deepEqual([resumen.total, resumen.participaciones, resumen.categorias], [2, 5, [['arte', 2]]]);
});

test('los datos dañados se conservan antes de sobrescribir', () => {
  const almacen = almacenEnMemoria({ parvuLogHistory: '{roto' });
  const bitacora = nuevaBitacora(almacen);
  assert.deepEqual(bitacora.listar(), []);
  bitacora.guardar(datosFicticios('Nuevo'));
  assert.deepEqual(JSON.parse(almacen.datos.get('parvuLogHistory.danado')), ['{roto']);
  assert.equal(bitacora.listar().length, 1);
});

test('si no se puede copiar lo dañado, no se sobrescribe', () => {
  const almacen = almacenEnMemoria({ parvuLogHistory: '{roto' });
  almacen.setItem = () => {
    throw new Error('cuota agotada');
  };
  assert.throws(() => nuevaBitacora(almacen).guardar(datosFicticios('Nuevo')));
  assert.equal(almacen.datos.get('parvuLogHistory'), '{roto');
});

test('exportar e importar restaura sin perder ni duplicar', () => {
  const origen = nuevaBitacora();
  origen.guardar(datosFicticios('Primero'));
  origen.guardar(datosFicticios('Segundo'));
  const respaldo = origen.exportar('1.0.0');
  const destino = nuevaBitacora();
  destino.guardar(datosFicticios('Local'));
  assert.equal(destino.importar(respaldo).agregados, 2);
  const repetida = destino.importar(respaldo);
  assert.deepEqual([repetida.agregados, repetida.repetidos], [0, 2]);
  assert.deepEqual(destino.listar().map((r) => r.text).sort(), ['Local', 'Primero', 'Segundo']);
});

test('un respaldo inválido se rechaza completo y no modifica nada', () => {
  const bitacora = nuevaBitacora();
  bitacora.guardar(datosFicticios('Local'));
  const base = { aplicacion: 'ParvuLog', formato: 1 };
  const invalidos = [
    'no es json',
    'null',
    JSON.stringify({ ...base, aplicacion: 'Otra', registros: [] }),
    JSON.stringify({ ...base, formato: 2, registros: [] }),
    JSON.stringify({ ...base, registros: {} }),
    JSON.stringify({ ...base, registros: [{ id: 1, text: 'válido' }, { id: 'x', text: 'malo' }] }),
    JSON.stringify({ ...base, registros: [{ id: 1, text: { objeto: true } }] }),
    JSON.stringify({ ...base, registros: [{ id: 1, text: 'a', fecha: 'ayer' }] }),
  ];
  for (const contenido of invalidos) {
    assert.throws(() => validarRespaldo(contenido));
    assert.throws(() => bitacora.importar(contenido));
  }
  assert.equal(bitacora.listar().length, 1);
});

test('las utilidades de texto conservan repeticiones y saltos de línea', () => {
  assert.equal(unirFrase('muy', 'muy'), 'muy muy');
  assert.equal(unirFrase('línea\n', ' otra '), 'línea\notra');
  assert.equal(nombreDeArchivo('a/b: c?'), 'a_b_c_');
});
