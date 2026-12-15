import { crearDictado } from '../infraestructura/reconocimientoVoz.js';
import { mostrarError, ocultarError, porId } from './elementos.js';

export function crearControlDeVoz({ alRecibirFrase }) {
  const boton = porId('micBtn');
  const estado = porId('micStatus');
  const cronometro = porId('recordTimer');
  let intervalo = null;

  const dictado = crearDictado({
    Reconocimiento: window.SpeechRecognition || window.webkitSpeechRecognition,
    esAndroid: /Android/i.test(navigator.userAgent),
    alRecibirFrase: (frase) => {
      ocultarError();
      alRecibirFrase(frase);
    },
    alAvisar: mostrarError,
    alFallar: (mensaje) => {
      mostrarError(mensaje);
      pintar(false);
    },
  });

  function pintar(grabando) {
    clearInterval(intervalo);
    intervalo = null;
    boton.classList.toggle('recording', grabando);
    boton.setAttribute('aria-pressed', String(grabando));
    const accion = grabando ? 'Detener grabación' : 'Iniciar grabación';
    boton.title = accion;
    boton.setAttribute('aria-label', accion);
    porId('micRing').classList.toggle('recording', grabando);
    porId('wave').classList.toggle('show', grabando);
    porId('wave').classList.toggle('rec', grabando);
    estado.classList.toggle('active', grabando);
    estado.textContent = grabando ? 'Escuchando… hable ahora' : 'Presiona el micrófono para dictar';
  }

  function contarTiempo() {
    let segundos = 0;
    const escribir = () => {
      const dosCifras = (valor) => String(valor).padStart(2, '0');
      cronometro.textContent = `⏱ ${dosCifras(Math.floor(segundos / 60))}:${dosCifras(segundos % 60)}`;
    };
    escribir();
    intervalo = setInterval(() => {
      segundos += 1;
      escribir();
    }, 1000);
  }

  function detener() {
    dictado.detener();
    pintar(false);
  }

  function iniciar() {
    if (!dictado.disponible) {
      mostrarError('Tu navegador no soporta voz. Usa Chrome o Edge.');
      return;
    }
    ocultarError();
    pintar(true);
    contarTiempo();
    dictado.iniciar();
  }

  boton.addEventListener('click', () => (dictado.estaActivo() ? detener() : iniciar()));

  return {
    descartar: () => {
      dictado.descartar();
      pintar(false);
    },
  };
}
