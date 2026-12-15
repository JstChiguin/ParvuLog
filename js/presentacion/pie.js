import { CONFIGURACION } from '../configuracion.js';
import { copiarAlPortapapeles } from '../infraestructura/archivos.js';
import { crear, crearBoton, mostrarAviso } from './elementos.js';

export function montarPie(destino) {
  const { nombre, correo, portafolio } = CONFIGURACION;
  const copiar = crearBoton(
    { clase: 'pie-copiar', title: 'Copiar correo', 'aria-label': 'Copiar correo de contacto', texto: '📋' },
    async () => {
      const copiado = await copiarAlPortapapeles(correo);
      if (copiado) {
        copiar.textContent = '✓';
        setTimeout(() => (copiar.textContent = '📋'), 2000);
      }
      mostrarAviso(copiado ? '✓ Correo copiado' : `No fue posible copiar. Escribe a ${correo}`);
    },
  );
  destino.className = 'pie';
  destino.append(
    crear('span', { texto: `© ${new Date().getFullYear()} · ${nombre}` }),
    crear(
      'div',
      { clase: 'pie-contacto' },
      crear('span', { texto: '¿Necesitas una aplicación?' }),
      crear('span', {}, 'Contacto: ', crear('a', { href: `mailto:${correo}`, texto: correo })),
      copiar,
      crear('a', { href: portafolio, target: '_blank', rel: 'noopener noreferrer', texto: 'Ver portafolio' }),
    ),
  );
}
