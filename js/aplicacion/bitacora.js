import { crearRegistro, identificadorLibre, ordenarPorReciente } from '../dominio/registros.js';
import { crearRespaldo, fusionarRegistros, validarRespaldo } from '../dominio/respaldo.js';

export function crearBitacora(repositorio, reloj = () => new Date()) {
  const listar = () => ordenarPorReciente(repositorio.leer());
  const buscar = (identificador) => repositorio.leer().find((registro) => registro.id === identificador);

  function guardar(datos, identificadorEditado = null) {
    const registros = repositorio.leer();
    const posicion = registros.findIndex((registro) => registro.id === identificadorEditado);
    if (posicion >= 0) {
      registros[posicion] = { ...registros[posicion], ...datos };
      repositorio.escribir(registros);
      return registros[posicion];
    }
    const momento = reloj();
    const nuevo = crearRegistro(datos, identificadorLibre(registros, momento.getTime()), momento);
    repositorio.escribir([nuevo, ...registros]);
    return nuevo;
  }

  function eliminar(identificadores) {
    const descartados = new Set(identificadores);
    repositorio.escribir(repositorio.leer().filter((registro) => !descartados.has(registro.id)));
  }

  const exportar = (version) => crearRespaldo(listar(), version, reloj());

  function previsualizarImportacion(contenido) {
    return fusionarRegistros(repositorio.leer(), validarRespaldo(contenido));
  }

  function importar(contenido) {
    const resultado = previsualizarImportacion(contenido);
    repositorio.escribir(resultado.registros);
    return resultado;
  }

  return { listar, buscar, guardar, eliminar, exportar, previsualizarImportacion, importar };
}
