import { CONFIGURACION } from '../configuracion.js';
import { crear } from './elementos.js';

export function montarFirma(destino) {
  destino.append(
    crear(
      'aside',
      { clase: 'firma', id: 'firma', 'aria-label': 'Autoría' },
      crear('span', { clase: 'firma-nombre', texto: 'by Chiguin' }),
      crear('span', { clase: 'firma-version', texto: `v${CONFIGURACION.version}` }),
    ),
  );
}
