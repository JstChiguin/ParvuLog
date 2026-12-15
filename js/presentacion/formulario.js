import { CATEGORIAS, etiquetaDeCategoria } from '../dominio/categorias.js';
import { unirFrase } from '../dominio/texto.js';
import { copiarAlPortapapeles } from '../infraestructura/archivos.js';
import { contenedorDePagina, crear, crearBoton, intentarPersistir, mostrarAviso, ocultarError, porId } from './elementos.js';

const CAMPOS = ['actividadNombre', 'participantes', 'observaciones', 'logros'];

export function crearFormulario({ bitacora, alGuardar, alDescartarDictado }) {
  const caja = porId('transcriptBox');
  const educadora = porId('educadoraSelect');
  const nivel = porId('nivelSelect');
  let categoria = '';
  let identificadorEditado = null;

  const botonesDeCategoria = CATEGORIAS.map((nombre) =>
    crearBoton(
      { clase: 'pill', 'data-cat': nombre, 'aria-pressed': 'false', texto: etiquetaDeCategoria(nombre) },
      () => elegirCategoria(nombre),
    ),
  );
  porId('pillGroup').append(...botonesDeCategoria);

  function elegirCategoria(nombre) {
    categoria = nombre;
    for (const boton of botonesDeCategoria) {
      const activo = boton.dataset.cat === nombre;
      boton.classList.toggle('active', activo);
      boton.setAttribute('aria-pressed', String(activo));
    }
  }

  function ajustarAltura() {
    caja.style.height = 'auto';
    caja.style.height = `${Math.min(Math.max(caja.scrollHeight + 3, 160), 360)}px`;
  }

  function fijarTexto(texto) {
    caja.value = texto;
    ajustarAltura();
    caja.scrollTop = caja.scrollHeight;
  }

  function marcarEdicion(identificador) {
    identificadorEditado = identificador;
    porId('avisoEdicion').hidden = identificador === null;
  }

  function limpiar() {
    fijarTexto('');
    for (const campo of CAMPOS) porId(campo).value = '';
    elegirCategoria('');
    marcarEdicion(null);
  }

  const hayBorrador = () => [caja, ...CAMPOS.map(porId)].some((campo) => campo.value.trim() !== '');

  function seleccionar(lista, valor, valorSinDato) {
    if (valor === valorSinDato) {
      lista.value = '';
      return;
    }
    if (![...lista.options].some((opcion) => opcion.value === valor)) lista.append(crear('option', { texto: valor }));
    lista.value = valor;
  }

  function editar(registro) {
    if (hayBorrador() && !confirm('Hay texto sin guardar en el formulario. ¿Reemplazarlo por el registro a editar?')) return;
    alDescartarDictado();
    seleccionar(educadora, registro.educadora, 'Educadora sin especificar');
    seleccionar(nivel, registro.nivel, 'Nivel sin especificar');
    fijarTexto(registro.text);
    porId('actividadNombre').value = registro.actNombre;
    porId('participantes').value = registro.participantes === '—' ? '' : registro.participantes;
    porId('observaciones').value = registro.observaciones;
    porId('logros').value = registro.logros;
    elegirCategoria(registro.cat);
    marcarEdicion(registro.id);
    mostrarAviso('✏️ Cargado para editar');
    contenedorDePagina().scrollTo({ top: 0, behavior: 'smooth' });
  }

  function guardar() {
    const texto = caja.value.trim();
    if (!texto) {
      mostrarAviso('Dicta o escribe la descripción primero.');
      return;
    }
    const datos = {
      educadora: educadora.value || 'Educadora sin especificar',
      nivel: nivel.value || 'Nivel sin especificar',
      cat: categoria || 'otro',
      actNombre: porId('actividadNombre').value.trim() || 'Actividad sin título',
      participantes: porId('participantes').value || '—',
      text: texto,
      observaciones: porId('observaciones').value.trim(),
      logros: porId('logros').value.trim(),
    };
    const eraEdicion = identificadorEditado !== null;
    let guardado;
    if (!intentarPersistir(() => (guardado = bitacora.guardar(datos, identificadorEditado)))) return;
    limpiar();
    ocultarError();
    alGuardar(guardado, eraEdicion);
    mostrarAviso(eraEdicion ? '✅ Registro actualizado' : '✅ Actividad guardada en la bitácora');
  }

  porId('saveBtn').addEventListener('click', guardar);
  porId('clearBtn').addEventListener('click', () => {
    alDescartarDictado();
    limpiar();
    ocultarError();
  });
  porId('copyBtn').addEventListener('click', async () => {
    const texto = caja.value.trim();
    if (!texto) {
      mostrarAviso('No hay texto para copiar.');
      return;
    }
    mostrarAviso((await copiarAlPortapapeles(texto)) ? '✓ Texto copiado' : 'No fue posible copiar.');
  });
  caja.addEventListener('input', ajustarAltura);

  return {
    editar,
    agregarFrase: (frase) => fijarTexto(unirFrase(caja.value, frase)),
    olvidarEdicion: (identificadores) => {
      if (identificadores.includes(identificadorEditado)) marcarEdicion(null);
    },
  };
}
