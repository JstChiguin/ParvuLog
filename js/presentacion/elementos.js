export const porId = (identificador) => document.getElementById(identificador);

export function contenedorDePagina() {
  const aplicacion = porId('aplicacion');
  return getComputedStyle(aplicacion).overflowY === 'auto' ? aplicacion : document.scrollingElement;
}

export function crear(etiqueta, propiedades = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(propiedades)) {
    if (nombre === 'clase') elemento.className = valor;
    else if (nombre === 'texto') elemento.textContent = valor;
    else elemento.setAttribute(nombre, valor);
  }
  elemento.append(...hijos.flat().filter(Boolean));
  return elemento;
}

export const crearBoton = (propiedades, alPulsar) => {
  const boton = crear('button', { type: 'button', ...propiedades });
  boton.addEventListener('click', alPulsar);
  return boton;
};

let temporizadorDeAviso;

export function mostrarAviso(mensaje) {
  const aviso = porId('toast');
  aviso.textContent = mensaje;
  aviso.classList.add('show');
  clearTimeout(temporizadorDeAviso);
  temporizadorDeAviso = setTimeout(() => aviso.classList.remove('show'), 2800);
}

export function mostrarError(mensaje) {
  const banda = porId('errorBanner');
  banda.textContent = `⚠ ${mensaje}`;
  banda.classList.add('show');
}

export function ocultarError() {
  porId('errorBanner').classList.remove('show');
}

export function intentarPersistir(accion) {
  try {
    accion();
    return true;
  } catch (error) {
    console.error('Error de almacenamiento:', error.name);
    mostrarError('No fue posible guardar: el almacenamiento del navegador está lleno o bloqueado. Exporta un respaldo.');
    return false;
  }
}
