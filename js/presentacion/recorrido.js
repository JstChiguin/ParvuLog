import { CLAVES, CONFIGURACION } from '../configuracion.js';
import { contenedorDePagina, crear, crearBoton, porId } from './elementos.js';

const PASOS = [
  [null, 'Te damos la bienvenida a ParvuLog', 'Tu bitácora de aula. Este recorrido muestra cada función; puedes omitirlo y volver a verlo con el botón Ayuda.'],
  ['#zonaContexto', 'Educadora y sala', 'Elige quién registra y el nivel. La fecha de hoy aparece a la derecha.'],
  ['#zonaCategorias', 'Tipo de actividad', 'Marca el área trabajada. Si no eliges ninguna, se guarda como «Otro».'],
  ['#micRing', 'Dictado por voz', 'Presiona para dictar y vuelve a presionar para detener. La voz la procesa tu navegador y puede enviarse a su proveedor.'],
  ['#zonaDescripcion', 'Descripción', 'Escribe o corrige el texto. Desde aquí puedes copiarlo, guardarlo o limpiar el formulario.'],
  ['#zonaComplementos', 'Datos complementarios', 'Nombre de la actividad, participantes, observaciones y logros. No escribas datos que identifiquen a niñas o niños.'],
  ['#saveBtn', 'Guardar', 'Agrega el registro a la bitácora. Si estás editando, actualiza ese mismo registro.'],
  ['#zonaFechas', 'Consulta por fecha', 'Revisa los registros de un día determinado o de todas las fechas.'],
  ['#historyList', 'Tus registros', 'Cada registro permite copiar, imprimir, exportar a Word, editar y borrar.'],
  ['#zonaInformes', 'Informes e impresión', 'Genera un informe de lo que estás viendo, imprímelo o borra esos registros.'],
  ['#zonaRespaldo', 'Respaldos', 'Los registros viven solo en este navegador. Exporta un respaldo y restáuralo cuando lo necesites.'],
  ['#ayudaBtn', 'Listo', 'Con este botón puedes repetir el recorrido cuando quieras.'],
];

export function crearRecorrido(almacen) {
  const aplicacion = porId('aplicacion');
  let capa = null;
  let foco = null;
  let tarjeta = null;
  let paso = 0;

  function cerrar() {
    if (!capa) return;
    capa.remove();
    capa = null;
    aplicacion.inert = false;
    document.body.classList.remove('en-recorrido');
    document.removeEventListener('keydown', alTeclear);
    window.removeEventListener('resize', ubicar);
    try {
      almacen.setItem(CLAVES.recorrido, CONFIGURACION.version);
    } catch (error) {
      console.error('No se pudo recordar el recorrido:', error.name);
    }
    contenedorDePagina().scrollTo({ top: 0 });
    porId('ayudaBtn').focus();
  }

  function colocar(elemento, medidas) {
    for (const [propiedad, valor] of Object.entries(medidas)) elemento.style[propiedad] = `${valor}px`;
  }

  const acotar = (valor, minimo, maximo) => Math.max(minimo, Math.min(valor, maximo));

  function ubicar() {
    const [selector] = PASOS[paso];
    const ancho = document.documentElement.clientWidth;
    const alto = window.innerHeight;
    const anchoTarjeta = tarjeta.offsetWidth;
    const altoTarjeta = tarjeta.offsetHeight;
    const limiteInferior = alto - 60;
    foco.classList.toggle('con-borde', Boolean(selector));

    if (!selector) {
      colocar(foco, { left: ancho / 2, top: alto / 2, width: 0, height: 0 });
      colocar(tarjeta, { left: (ancho - anchoTarjeta) / 2, top: Math.max((alto - altoTarjeta) / 2, 8) });
      return;
    }

    const objetivo = document.querySelector(selector);
    const previo = objetivo.getBoundingClientRect();
    const holgura = ancho < 700 ? 12 : Math.max((limiteInferior - previo.height - altoTarjeta) / 2, 12);
    const contenedor = contenedorDePagina();
    contenedor.scrollTo({ top: contenedor.scrollTop + previo.top - holgura, behavior: 'instant' });

    const caja = objetivo.getBoundingClientRect();
    let arriba = caja.top - 6;
    let abajo = caja.bottom + 6;
    let posicion;
    if (limiteInferior - abajo >= altoTarjeta + 10) posicion = abajo + 10;
    else if (arriba >= altoTarjeta + 18) posicion = arriba - altoTarjeta - 10;
    else if (arriba + caja.height / 2 < alto / 2) {
      posicion = limiteInferior - altoTarjeta;
      abajo = Math.min(abajo, posicion - 8);
    } else {
      posicion = 8;
      arriba = Math.max(arriba, posicion + altoTarjeta + 8);
    }

    colocar(foco, {
      left: Math.max(caja.left - 6, 2),
      top: arriba,
      width: Math.min(caja.width + 12, ancho - 4),
      height: Math.max(abajo - arriba, 24),
    });
    colocar(tarjeta, {
      left: acotar(caja.left + caja.width / 2 - anchoTarjeta / 2, 12, ancho - anchoTarjeta - 12),
      top: posicion,
    });
  }

  function mostrar(nuevoPaso) {
    paso = nuevoPaso;
    const [, titulo, explicacion] = PASOS[paso];
    const esUltimo = paso === PASOS.length - 1;
    const anterior = crearBoton({ clase: 'btn-sm', texto: '← Anterior' }, () => mostrar(paso - 1));
    anterior.disabled = paso === 0;
    const siguiente = crearBoton(
      { clase: 'btn-sm primary', texto: esUltimo ? 'Finalizar' : 'Siguiente →' },
      () => (esUltimo ? cerrar() : mostrar(paso + 1)),
    );
    tarjeta.replaceChildren(
      crear('p', { clase: 'recorrido-paso', texto: `Paso ${paso + 1} de ${PASOS.length}` }),
      crear('h2', { id: 'recorridoTitulo', texto: titulo }),
      crear('p', { texto: explicacion }),
      crear(
        'div',
        { clase: 'recorrido-botones' },
        crearBoton({ clase: 'btn-sm', texto: 'Omitir' }, cerrar),
        anterior,
        siguiente,
      ),
    );
    ubicar();
    siguiente.focus({ preventScroll: true });
  }

  function alTeclear(evento) {
    if (evento.key === 'Escape') cerrar();
    if (evento.key === 'ArrowRight' && paso < PASOS.length - 1) mostrar(paso + 1);
    if (evento.key === 'ArrowLeft' && paso > 0) mostrar(paso - 1);
  }

  function abrir() {
    if (capa) return;
    foco = crear('div', { clase: 'recorrido-foco' });
    tarjeta = crear('div', { clase: 'recorrido-tarjeta', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'recorridoTitulo' });
    capa = crear('div', { clase: 'recorrido', id: 'recorrido' }, foco, tarjeta);
    document.body.append(capa);
    document.body.classList.add('en-recorrido');
    aplicacion.inert = true;
    document.addEventListener('keydown', alTeclear);
    window.addEventListener('resize', ubicar);
    mostrar(0);
  }

  porId('ayudaBtn').addEventListener('click', abrir);

  return {
    abrirSiEsPrimeraVez: () => {
      if (!almacen.getItem(CLAVES.recorrido)) abrir();
    },
  };
}
