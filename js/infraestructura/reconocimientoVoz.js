const MENSAJES = {
  'audio-capture': 'No se detectó micrófono.',
  'not-allowed': 'Permiso de micrófono denegado.',
  'no-speech': 'No se detectó voz.',
  aborted: 'Grabación cancelada.',
};

const REINTENTOS_MAXIMOS = 3;
const ESPERA_REINICIO = 250;
const SILENCIO_PARA_RECONECTAR = 60000;

export function crearDictado({ Reconocimiento, esAndroid, alRecibirFrase, alAvisar, alFallar }) {
  let activo = false;
  let generacion = 0;
  let motor = null;
  let fallos = 0;
  let ultimaRespuesta = 0;
  let huboTexto = false;
  let vigilante = null;

  function apagarVigilante() {
    clearInterval(vigilante);
    vigilante = null;
  }

  function fallar(mensaje) {
    detener();
    alFallar(mensaje);
  }

  function abrirSesion(generacionDeSesion) {
    const sesion = new Reconocimiento();
    let siguienteResultado = 0;
    sesion.lang = 'es-CL';
    sesion.continuous = !esAndroid;
    sesion.interimResults = false;
    sesion.onresult = (evento) => {
      if (generacionDeSesion !== generacion) return;
      for (let i = evento.resultIndex; i < evento.results.length; i++) {
        if (i < siguienteResultado || !evento.results[i].isFinal) continue;
        siguienteResultado = i + 1;
        huboTexto = true;
        alRecibirFrase(evento.results[i][0].transcript);
      }
      fallos = 0;
      ultimaRespuesta = Date.now();
    };
    sesion.onerror = (evento) => {
      if (generacionDeSesion !== generacion || !activo) return;
      const reintentable = evento.error === 'network' || (esAndroid && evento.error === 'no-speech');
      if (reintentable && ++fallos <= REINTENTOS_MAXIMOS) {
        if (evento.error === 'network') alAvisar('Conexión perdida con servicio de voz. Reintentando…');
        return;
      }
      if (evento.error === 'network') fallar('Sin conexión con el servicio de voz. Puedes escribir el texto.');
      else fallar(MENSAJES[evento.error] ?? `Error: ${evento.error}`);
    };
    sesion.onend = () => {
      if (!activo || generacionDeSesion !== generacion) return;
      setTimeout(() => {
        if (activo && generacionDeSesion === generacion) abrirSesion(generacionDeSesion);
      }, ESPERA_REINICIO);
    };
    motor = sesion;
    try {
      sesion.start();
    } catch {
      fallar('No fue posible iniciar el micrófono.');
    }
  }

  function iniciar() {
    activo = true;
    fallos = 0;
    huboTexto = false;
    ultimaRespuesta = Date.now();
    generacion += 1;
    vigilante = setInterval(() => {
      if (!huboTexto || Date.now() - ultimaRespuesta <= SILENCIO_PARA_RECONECTAR) return;
      alAvisar('🔄 Sin respuesta. Reconectando…');
      ultimaRespuesta = Date.now();
      motor?.stop();
    }, 5000);
    abrirSesion(generacion);
  }

  function detener() {
    activo = false;
    apagarVigilante();
    motor?.stop();
  }

  function descartar() {
    generacion += 1;
    activo = false;
    apagarVigilante();
    motor?.abort();
  }

  return { disponible: Boolean(Reconocimiento), estaActivo: () => activo, iniciar, detener, descartar };
}
