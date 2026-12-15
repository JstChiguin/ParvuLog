import { crearBitacora } from './aplicacion/bitacora.js';
import { CLAVES } from './configuracion.js';
import { crearRepositorio } from './infraestructura/almacenamiento.js';
import { mostrarError, porId } from './presentacion/elementos.js';
import { montarFirma } from './presentacion/firma.js';
import { crearFormulario } from './presentacion/formulario.js';
import { crearHistorial } from './presentacion/historial.js';
import { crearInforme } from './presentacion/informe.js';
import { montarNavegacion } from './presentacion/navegacion.js';
import { montarPie } from './presentacion/pie.js';
import { crearRecorrido } from './presentacion/recorrido.js';
import { iniciarRespaldos } from './presentacion/respaldos.js';
import { crearControlDeVoz } from './presentacion/voz.js';

function obtenerAlmacen() {
  try {
    window.localStorage.getItem(CLAVES.registros);
    return window.localStorage;
  } catch {
    const memoria = new Map();
    mostrarError('El navegador bloquea el almacenamiento: los registros se perderán al cerrar esta pestaña.');
    return {
      getItem: (clave) => memoria.get(clave) ?? null,
      setItem: (clave, valor) => memoria.set(clave, String(valor)),
    };
  }
}

montarFirma(document.body);
montarPie(porId('piePagina'));

const almacen = obtenerAlmacen();
const repositorio = crearRepositorio(almacen);
const bitacora = crearBitacora(repositorio);
const informe = crearInforme();

let formulario;
let historial;
const voz = crearControlDeVoz({ alRecibirFrase: (frase) => formulario.agregarFrase(frase) });

formulario = crearFormulario({
  bitacora,
  alDescartarDictado: voz.descartar,
  alGuardar: (registro, eraEdicion) => historial.mostrarRecienGuardado(eraEdicion ? null : registro),
});

historial = crearHistorial({
  bitacora,
  alEditar: formulario.editar,
  alEliminar: formulario.olvidarEdicion,
  alPedirInforme: informe.abrir,
});

function actualizarFechaVisible() {
  porId('dateChip').textContent = new Date().toLocaleDateString('es-CL', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  historial.actualizarDia();
}

historial.pintar();
iniciarRespaldos({ bitacora, repositorio, alImportar: historial.pintar });
actualizarFechaVisible();
setInterval(actualizarFechaVisible, 60000);
window.addEventListener('storage', historial.pintar);
montarNavegacion();
crearRecorrido(almacen).abrirSiEsPrimeraVez();
