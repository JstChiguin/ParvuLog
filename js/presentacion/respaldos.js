import { CONFIGURACION } from '../configuracion.js';
import { fechaIsoLocal } from '../dominio/registros.js';
import { descargarArchivo } from '../infraestructura/archivos.js';
import { intentarPersistir, mostrarAviso, mostrarError, ocultarError, porId } from './elementos.js';

export function iniciarRespaldos({ bitacora, repositorio, alImportar }) {
  const selector = porId('archivoRespaldo');
  const descargarJson = (contenido, nombre) =>
    descargarArchivo(new Blob([contenido], { type: 'application/json' }), nombre);

  porId('exportarBtn').addEventListener('click', () => {
    descargarJson(bitacora.exportar(CONFIGURACION.version), `respaldo-parvulog-${fechaIsoLocal()}.json`);
    mostrarAviso('⬇️ Respaldo exportado');
  });

  porId('importarBtn').addEventListener('click', () => selector.click());

  selector.addEventListener('change', async () => {
    const [archivo] = selector.files;
    if (!archivo) return;
    const contenido = await archivo.text();
    selector.value = '';
    let previa;
    try {
      previa = bitacora.previsualizarImportacion(contenido);
    } catch (error) {
      mostrarError(error.message);
      return;
    }
    ocultarError();
    const pregunta = `Se agregarán ${previa.agregados} registro(s) y se omitirán ${previa.repetidos} que ya existen. No se borrará nada. ¿Continuar?`;
    if (!confirm(pregunta)) return;
    if (!intentarPersistir(() => bitacora.importar(contenido))) return;
    alImportar();
    mostrarAviso(`⬆️ ${previa.agregados} registro(s) importados`);
  });

  const copias = repositorio.copiasDanadas();
  porId('avisoDanos').classList.toggle('show', copias.length > 0);
  porId('descargarDanadosBtn').addEventListener('click', () =>
    descargarJson(JSON.stringify(copias, null, 2), 'parvulog-datos-danados.json'),
  );
}
