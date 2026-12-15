import { identificadorLibre, normalizarRegistro, ordenarPorReciente } from './registros.js';

const APLICACION = 'ParvuLog';
const FORMATO = 1;

export function crearRespaldo(registros, version, momento = new Date()) {
  return JSON.stringify(
    { aplicacion: APLICACION, formato: FORMATO, version, exportado: momento.toISOString(), registros },
    null,
    2,
  );
}

export function validarRespaldo(contenido) {
  let respaldo;
  try {
    respaldo = JSON.parse(contenido);
  } catch {
    throw new Error('El archivo no es un respaldo legible (JSON no válido).');
  }
  if (!respaldo || respaldo.aplicacion !== APLICACION) throw new Error('El archivo no es un respaldo de ParvuLog.');
  if (respaldo.formato !== FORMATO) throw new Error('El formato del respaldo no es compatible con esta versión.');
  if (!Array.isArray(respaldo.registros)) throw new Error('El respaldo no contiene una lista de registros.');
  return respaldo.registros.map((candidato, posicion) => {
    const registro = normalizarRegistro(candidato);
    if (!registro) throw new Error(`El registro ${posicion + 1} del respaldo no es válido. No se importó nada.`);
    return registro;
  });
}

function huella(registro) {
  const { id, ...resto } = registro;
  return JSON.stringify(Object.keys(resto).sort().map((campo) => [campo, resto[campo]]));
}

export function fusionarRegistros(actuales, importados) {
  const resultado = [...actuales];
  const conocidos = new Set(actuales.map(huella));
  let agregados = 0;
  let repetidos = 0;
  for (const registro of importados) {
    const marca = huella(registro);
    if (conocidos.has(marca)) {
      repetidos += 1;
      continue;
    }
    conocidos.add(marca);
    resultado.push({ ...registro, id: identificadorLibre(resultado, registro.id) });
    agregados += 1;
  }
  return { registros: ordenarPorReciente(resultado), agregados, repetidos };
}
