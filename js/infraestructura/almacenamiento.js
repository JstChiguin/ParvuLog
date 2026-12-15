import { CLAVES } from '../configuracion.js';
import { normalizarRegistro } from '../dominio/registros.js';

export function crearRepositorio(almacen) {
  function interpretar(contenido) {
    let lista;
    try {
      lista = JSON.parse(contenido);
    } catch {
      return { registros: [], hayDanos: true };
    }
    if (!Array.isArray(lista)) return { registros: [], hayDanos: true };
    const registros = lista.map(normalizarRegistro).filter(Boolean);
    return { registros, hayDanos: registros.length !== lista.length };
  }

  function conservarCopiaDanada(contenido) {
    const anteriores = JSON.parse(almacen.getItem(CLAVES.danado) ?? '[]');
    if (anteriores.includes(contenido)) return;
    almacen.setItem(CLAVES.danado, JSON.stringify([...anteriores, contenido]));
  }

  function leer() {
    const contenido = almacen.getItem(CLAVES.registros);
    if (contenido === null) return [];
    const { registros, hayDanos } = interpretar(contenido);
    if (hayDanos) conservarCopiaDanada(contenido);
    return registros;
  }

  function escribir(registros) {
    leer();
    almacen.setItem(CLAVES.registros, JSON.stringify(registros));
  }

  function copiasDanadas() {
    try {
      leer();
    } catch {
      return [almacen.getItem(CLAVES.registros)];
    }
    return JSON.parse(almacen.getItem(CLAVES.danado) ?? '[]');
  }

  return { leer, escribir, copiasDanadas };
}
