import { etiquetaDeCategoria } from '../dominio/categorias.js';
import { fechaIsoLocal, filtrarPorFecha } from '../dominio/registros.js';
import { nombreDeArchivo } from '../dominio/texto.js';
import { copiarAlPortapapeles, descargarArchivo } from '../infraestructura/archivos.js';
import { crearWordDeRegistro } from '../infraestructura/documentosWord.js';
import { crear, crearBoton, intentarPersistir, mostrarAviso, porId } from './elementos.js';
import { fechaCorta } from './fechas.js';
import { imprimirBitacora, imprimirRegistro } from './impresion.js';

function textoCompleto(registro) {
  return [
    `Educadora: ${registro.educadora}`,
    `Nivel: ${registro.nivel}`,
    `Actividad: ${registro.actNombre}`,
    `Categoría: ${etiquetaDeCategoria(registro.cat)}`,
    `Fecha: ${registro.time}`,
    `Participantes: ${registro.participantes}`,
    '',
    registro.text,
    ...(registro.observaciones ? ['', `Observaciones: ${registro.observaciones}`] : []),
    ...(registro.logros ? ['', `Logros: ${registro.logros}`] : []),
  ].join('\n');
}

export function crearHistorial({ bitacora, alEditar, alEliminar, alPedirInforme }) {
  const contenedor = porId('historyList');
  const campoDeFecha = porId('fechaConsulta');
  let fecha = fechaIsoLocal();
  let siguiendoHoy = true;

  const visibles = () => filtrarPorFecha(bitacora.listar(), fecha);

  function eliminar(identificadores, pregunta, confirmacion) {
    if (!confirm(pregunta)) return;
    if (!intentarPersistir(() => bitacora.eliminar(identificadores))) return;
    alEliminar(identificadores);
    pintar();
    mostrarAviso(confirmacion);
  }

  const ACCIONES = [
    ['📋', 'Copiar', async (registro) => {
      mostrarAviso((await copiarAlPortapapeles(textoCompleto(registro))) ? '✓ Copiado' : 'No fue posible copiar.');
    }],
    ['🖨️', 'Imprimir', imprimirRegistro],
    ['📝', 'Exportar Word', async (registro) => {
      descargarArchivo(await crearWordDeRegistro(registro), `Bitacora_${nombreDeArchivo(registro.actNombre)}.docx`);
      mostrarAviso('📝 Word descargado');
    }],
    ['✏️', 'Editar', (registro) => alEditar(registro)],
    ['🗑️', 'Borrar', (registro) =>
      eliminar([registro.id], '¿Borrar esta entrada de la bitácora?', '🗑️ Entrada eliminada')],
  ];

  function tarjeta(registro) {
    const extra = (clase, texto) => crear('div', { clase, texto });
    return crear(
      'div',
      { clase: 'history-item', 'data-cat': registro.cat },
      crear(
        'div',
        { clase: 'history-meta' },
        crear(
          'div',
          { clase: 'hi-top' },
          crear('span', { clase: 'hi-edu', texto: registro.educadora }),
          crear('span', { clase: 'hi-cat-badge', 'data-cat': registro.cat, texto: etiquetaDeCategoria(registro.cat) }),
          crear('span', { clase: 'hi-sala', texto: `📍 ${registro.nivel}` }),
        ),
        extra('hi-meta-nombre', registro.actNombre),
        extra('hi-text', registro.text),
        registro.observaciones && extra('hi-extras', `⚠️ ${registro.observaciones}`),
        registro.logros && extra('hi-extras', `⭐ ${registro.logros}`),
        extra('hi-time', `🕐 ${registro.time} · 👥 ${registro.participantes} niños`),
      ),
      crear(
        'div',
        { clase: 'hi-actions' },
        ACCIONES.map(([icono, nombre, accion]) =>
          crearBoton(
            { clase: 'hi-copy', title: nombre, 'aria-label': `${nombre}: ${registro.actNombre}`, texto: icono },
            () => accion(registro),
          ),
        ),
      ),
    );
  }

  function mensajeVacio(total) {
    if (!fecha) return 'Aún no hay actividades registradas.';
    const base = fecha === fechaIsoLocal()
      ? 'Aún no hay actividades registradas hoy.'
      : 'No hay actividades registradas en esta fecha.';
    return total ? `${base} Hay ${total} en otras fechas: usa «Todas las fechas».` : base;
  }

  function pintar() {
    const todos = bitacora.listar();
    const mostrados = filtrarPorFecha(todos, fecha);
    contenedor.replaceChildren(
      ...(mostrados.length
        ? mostrados.map(tarjeta)
        : [crear('p', { clase: 'no-history', texto: mensajeVacio(todos.length) })]),
    );
    campoDeFecha.value = fecha ?? '';
    porId('todasBtn').setAttribute('aria-pressed', String(!fecha));
    porId('clearHistoryBtn').textContent = fecha ? '🗑 Borrar fecha' : '🗑 Borrar todo';
    let titulo = 'Bitácora completa';
    if (fecha) titulo = fecha === fechaIsoLocal() ? 'Bitácora del día' : `Bitácora del ${fechaCorta(fecha)}`;
    porId('tituloBitacora').textContent = `📒 ${titulo}`;
  }

  function consultar(nuevaFecha) {
    fecha = nuevaFecha;
    siguiendoHoy = nuevaFecha === fechaIsoLocal();
    pintar();
  }

  campoDeFecha.addEventListener('change', () => consultar(campoDeFecha.value || null));
  porId('hoyBtn').addEventListener('click', () => consultar(fechaIsoLocal()));
  porId('todasBtn').addEventListener('click', () => consultar(null));
  porId('generateReportBtn').addEventListener('click', () => alPedirInforme(visibles(), fecha));
  porId('printHistoryBtn').addEventListener('click', () => {
    const registros = visibles();
    if (registros.length) imprimirBitacora(registros);
    else mostrarAviso('No hay entradas para imprimir.');
  });
  porId('clearHistoryBtn').addEventListener('click', () => {
    const registros = visibles();
    if (!registros.length) {
      mostrarAviso('No hay entradas para borrar.');
      return;
    }
    const alcance = fecha ? `del ${fechaCorta(fecha)}` : 'de TODAS las fechas';
    eliminar(
      registros.map((registro) => registro.id),
      `¿Borrar ${registros.length} registro(s) ${alcance}? Esta acción no se puede deshacer.`,
      '✓ Bitácora limpiada',
    );
  });

  return {
    pintar,
    mostrarRecienGuardado: (registroNuevo) => {
      if (registroNuevo && fecha) consultar(fechaIsoLocal());
      else pintar();
    },
    actualizarDia: () => {
      if (siguiendoHoy && fecha !== fechaIsoLocal()) consultar(fechaIsoLocal());
    },
  };
}
