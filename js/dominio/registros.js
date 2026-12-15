const CAMPOS_DE_TEXTO = {
  educadora: 'Educadora sin especificar',
  nivel: 'Nivel sin especificar',
  cat: 'otro',
  actNombre: 'Actividad sin título',
  participantes: '—',
  text: '',
  observaciones: '',
  logros: '',
  time: '',
  date: '',
};

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const FECHA_CHILENA = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/;

export function fechaIsoLocal(momento = new Date()) {
  const dosCifras = (valor) => String(valor).padStart(2, '0');
  return `${momento.getFullYear()}-${dosCifras(momento.getMonth() + 1)}-${dosCifras(momento.getDate())}`;
}

export function fechaDeRegistro(registro) {
  if (FECHA_ISO.test(registro.fecha ?? '')) return registro.fecha;
  const partes = FECHA_CHILENA.exec(registro.date ?? '');
  if (partes) return `${partes[3]}-${partes[2].padStart(2, '0')}-${partes[1].padStart(2, '0')}`;
  return fechaIsoLocal(new Date(registro.id));
}

export function normalizarRegistro(candidato) {
  if (!candidato || typeof candidato !== 'object' || Array.isArray(candidato)) return null;
  if (!Number.isSafeInteger(candidato.id) || candidato.id < 0) return null;
  if (typeof candidato.text !== 'string') return null;
  const registro = { ...candidato };
  for (const [campo, porDefecto] of Object.entries(CAMPOS_DE_TEXTO)) {
    const valor = registro[campo];
    if (valor === undefined || valor === null) registro[campo] = porDefecto;
    else if (typeof valor === 'number') registro[campo] = String(valor);
    else if (typeof valor !== 'string') return null;
  }
  if (registro.fecha !== undefined && !FECHA_ISO.test(registro.fecha)) return null;
  return registro;
}

export function identificadorLibre(registros, propuesto) {
  const usados = new Set(registros.map((registro) => registro.id));
  let identificador = propuesto;
  while (usados.has(identificador)) identificador += 1;
  return identificador;
}

export function crearRegistro(datos, identificador, momento) {
  return normalizarRegistro({
    ...datos,
    id: identificador,
    fecha: fechaIsoLocal(momento),
    date: momento.toLocaleDateString('es-CL'),
    time: momento.toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }),
  });
}

export function ordenarPorReciente(registros) {
  return [...registros].sort(
    (a, b) => fechaDeRegistro(b).localeCompare(fechaDeRegistro(a)) || b.id - a.id,
  );
}

export function filtrarPorFecha(registros, fecha) {
  return fecha ? registros.filter((registro) => fechaDeRegistro(registro) === fecha) : registros;
}

export function resumirRegistros(registros) {
  const conteo = new Map();
  let participaciones = 0;
  for (const registro of registros) {
    conteo.set(registro.cat, (conteo.get(registro.cat) ?? 0) + 1);
    const cantidad = Number.parseInt(registro.participantes, 10);
    if (!Number.isNaN(cantidad)) participaciones += cantidad;
  }
  return {
    total: registros.length,
    participaciones,
    categorias: [...conteo].sort((a, b) => b[1] - a[1]),
    educadoras: [...new Set(registros.map((registro) => registro.educadora))],
    niveles: [...new Set(registros.map((registro) => registro.nivel))],
  };
}
