import { etiquetaDeCategoria } from '../dominio/categorias.js';
import { fechaDeRegistro, resumirRegistros } from '../dominio/registros.js';
import { descargarArchivo } from '../infraestructura/archivos.js';
import { crearWordDeInforme } from '../infraestructura/documentosWord.js';
import { crear, mostrarAviso, porId } from './elementos.js';
import { fechaCorta, fechaLarga } from './fechas.js';
import { imprimirInforme } from './impresion.js';

function bloque(titulo, ...contenido) {
  return crear('div', { clase: 'report-block' }, crear('h3', { texto: titulo }), contenido);
}

function lista(registros, campo) {
  const elementos = registros
    .filter((registro) => registro[campo])
    .map((registro) => crear('li', {}, crear('strong', { texto: `${registro.actNombre}: ` }), registro[campo]));
  return elementos.length ? crear('ul', {}, elementos) : null;
}

function componerCuerpo(registros, esDiario) {
  const resumen = resumirRegistros(registros);
  const areas = resumen.categorias
    .map(([categoria, cantidad]) => `${etiquetaDeCategoria(categoria)}: ${cantidad} actividad${cantidad > 1 ? 'es' : ''}`)
    .join(', ');
  const logros = lista(registros, 'logros');
  const observaciones = lista(registros, 'observaciones');
  const secciones = [
    bloque(
      esDiario ? 'Resumen del día' : 'Resumen',
      crear('p', {
        texto: `Se registraron ${resumen.total} actividades con un total aproximado de ${resumen.participaciones} participaciones de niños. Áreas trabajadas: ${areas}.`,
      }),
    ),
    bloque(
      'Actividades realizadas',
      crear(
        'ul',
        {},
        registros.map((registro) =>
          crear(
            'li',
            {},
            crear('strong', { texto: registro.actNombre }),
            ` (${etiquetaDeCategoria(registro.cat)}) · ${registro.time} · ${registro.participantes} niños`,
          ),
        ),
      ),
    ),
    logros && bloque('Logros y aprendizajes evidenciados', logros),
    observaciones && bloque('Observaciones y necesidades detectadas', observaciones),
    bloque(
      'Descripción de actividades',
      registros.map((registro) =>
        crear('p', { clase: 'resumen-informe' }, crear('strong', { texto: registro.actNombre }), `\n${registro.text}`),
      ),
    ),
  ].filter(Boolean);
  return { resumen, nodos: secciones.flatMap((seccion, posicion) => (posicion ? [crear('hr'), seccion] : [seccion])) };
}

export function crearInforme() {
  const fondo = porId('reportModal');
  const aplicacion = porId('aplicacion');
  let informe = null;
  let focoAnterior = null;

  function cerrar() {
    if (!fondo.classList.contains('show')) return;
    fondo.classList.remove('show');
    aplicacion.inert = false;
    focoAnterior?.focus();
  }

  function abrir(registros, fecha) {
    if (!registros.length) {
      mostrarAviso('No hay actividades para generar un informe.');
      return;
    }
    const fechas = registros.map(fechaDeRegistro).sort();
    const periodo = fecha ? fechaLarga(fecha) : `Del ${fechaCorta(fechas[0])} al ${fechaCorta(fechas.at(-1))}`;
    const { resumen, nodos } = componerCuerpo(registros, Boolean(fecha));
    informe = {
      titulo: fecha ? 'Informe Diario de Aula' : 'Informe de Aula',
      subtitulo: `${periodo} · ${resumen.educadoras.join(', ')} · ${resumen.niveles.join(', ')}`,
      registros,
      fecha,
    };
    porId('reportTitle').textContent = `📊 ${informe.titulo}`;
    porId('reportSubtitle').textContent = informe.subtitulo;
    porId('reportContent').replaceChildren(...nodos);
    focoAnterior = document.activeElement;
    fondo.classList.add('show');
    aplicacion.inert = true;
    fondo.firstElementChild.scrollTop = 0;
    fondo.firstElementChild.focus();
  }

  porId('closeModalBtn').addEventListener('click', cerrar);
  fondo.addEventListener('click', (evento) => {
    if (evento.target === fondo) cerrar();
  });
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrar();
  });
  porId('printReportBtn').addEventListener('click', () =>
    imprimirInforme({ ...informe, cuerpo: porId('reportContent') }),
  );
  porId('downloadReportWordBtn').addEventListener('click', async () => {
    const nombre = `Informe_ParvuLog_${informe.fecha ?? 'todas-las-fechas'}.docx`;
    descargarArchivo(await crearWordDeInforme(informe), nombre);
    mostrarAviso('📝 Informe Word descargado');
  });

  return { abrir };
}
