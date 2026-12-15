import { contenedorDePagina, crear, crearBoton, porId } from './elementos.js';

const MARGEN = 8;

export function montarNavegacion() {
  const fondoDeInforme = porId('reportModal');
  const contenedorActivo = () =>
    fondoDeInforme.classList.contains('show') ? fondoDeInforme.firstElementChild : contenedorDePagina();

  function desplazar(sentido) {
    const contenedor = contenedorActivo();
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    contenedor.scrollBy({ top: sentido * contenedor.clientHeight * 0.75, behavior: suave ? 'smooth' : 'auto' });
  }

  const subir = crearBoton({ clase: 'flecha', id: 'subirBtn', title: 'Subir', 'aria-label': 'Subir', texto: '↑' }, () => desplazar(-1));
  const bajar = crearBoton({ clase: 'flecha', id: 'bajarBtn', title: 'Bajar', 'aria-label': 'Bajar', texto: '↓' }, () => desplazar(1));
  document.body.append(crear('nav', { clase: 'flechas', 'aria-label': 'Desplazamiento' }, subir, bajar));

  function actualizar() {
    const { scrollTop, scrollHeight, clientHeight } = contenedorActivo();
    subir.hidden = scrollTop <= MARGEN;
    bajar.hidden = scrollTop + clientHeight >= scrollHeight - MARGEN;
  }

  document.addEventListener('scroll', actualizar, { capture: true, passive: true });
  window.addEventListener('resize', actualizar);
  const observador = new ResizeObserver(actualizar);
  for (const elemento of [document.body, porId('aplicacion'), ...porId('aplicacion').children]) observador.observe(elemento);
  new MutationObserver(actualizar).observe(fondoDeInforme, { attributes: true, attributeFilter: ['class'] });
  actualizar();
}
