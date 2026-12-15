import { etiquetaDeCategoria } from '../dominio/categorias.js';
import { crear, porId } from './elementos.js';

const FIRMA_DE_DOCUMENTO = 'ParvuLog · by Chiguin';

function imprimir(contenido, pie = FIRMA_DE_DOCUMENTO) {
  const area = porId('areaImpresion');
  area.replaceChildren(...contenido, crear('hr'), crear('p', { clase: 'pie-impreso', texto: pie }));
  document.body.classList.add('imprimiendo');
  window.print();
}

window.addEventListener('afterprint', () => {
  document.body.classList.remove('imprimiendo');
  porId('areaImpresion').replaceChildren();
});

function ficha(registro) {
  const dato = (rotulo, valor) => (valor ? crear('p', {}, crear('strong', { texto: `${rotulo}: ` }), valor) : null);
  return [
    crear('h2', { texto: registro.actNombre }),
    crear('span', { clase: 'hi-cat-badge', 'data-cat': registro.cat, texto: etiquetaDeCategoria(registro.cat) }),
    dato('Educadora', registro.educadora),
    dato('Nivel / Sala', registro.nivel),
    dato('Fecha', registro.time),
    dato('Participantes', registro.participantes),
    crear('p', { texto: registro.text }),
    dato('Logros', registro.logros),
    dato('Observaciones', registro.observaciones),
  ].filter(Boolean);
}

export const imprimirRegistro = (registro) => imprimir(ficha(registro));

export const imprimirBitacora = (registros) =>
  imprimir([
    crear('h1', { texto: 'Bitácora Diaria · ParvuLog' }),
    ...registros.flatMap((registro) => [crear('hr'), ...ficha(registro)]),
  ]);

export const imprimirInforme = ({ titulo, subtitulo, cuerpo }) =>
  imprimir(
    [crear('h1', { texto: `📊 ${titulo}` }), crear('p', { texto: subtitulo }), cuerpo.cloneNode(true)],
    'ParvuLog · Bitácora de Aula · by Chiguin',
  );
