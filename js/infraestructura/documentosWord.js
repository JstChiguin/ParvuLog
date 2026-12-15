import { etiquetaDeCategoria } from '../dominio/categorias.js';

function crearFabrica() {
  const { Document, Packer, Paragraph, TextRun } = window.docx;
  const linea = (text, estilo = {}) => new Paragraph({ children: [new TextRun({ text, ...estilo })] });
  const bloque = (texto, estilo = {}) => texto.split('\n').map((parte) => linea(parte, estilo));
  const empaquetar = (children) => Packer.toBlob(new Document({ sections: [{ children }] }));
  const firma = () => linea('by Chiguin', { italics: true, size: 18 });
  return { linea, bloque, empaquetar, firma };
}

export function crearWordDeRegistro(registro) {
  const { linea, bloque, empaquetar, firma } = crearFabrica();
  const seccion = (titulo, texto) => (texto ? [linea(titulo, { bold: true }), ...bloque(texto), linea('')] : []);
  return empaquetar([
    linea('Bitácora ParvuLog — Actividad', { bold: true, size: 32 }),
    linea(''),
    linea(`Actividad: ${registro.actNombre}`),
    linea(`Categoría: ${etiquetaDeCategoria(registro.cat)}`),
    linea(`Educadora: ${registro.educadora}`),
    linea(`Nivel / Sala: ${registro.nivel}`),
    linea(`Fecha: ${registro.time}`),
    linea(`Participantes: ${registro.participantes}`),
    linea(''),
    linea('Descripción:', { bold: true }),
    ...bloque(registro.text, { size: 24 }),
    linea(''),
    ...seccion('Logros / Aprendizajes:', registro.logros),
    ...seccion('Observaciones / Necesidades:', registro.observaciones),
    firma(),
  ]);
}

export function crearWordDeInforme({ titulo, subtitulo, registros }) {
  const { linea, bloque, empaquetar, firma } = crearFabrica();
  return empaquetar([
    linea(`${titulo} — ParvuLog`, { bold: true, size: 36 }),
    linea(subtitulo, { italics: true, size: 22 }),
    linea(''),
    ...registros.flatMap((registro) => [
      linea(registro.actNombre, { bold: true, size: 26 }),
      linea(`Categoría: ${etiquetaDeCategoria(registro.cat)} | Participantes: ${registro.participantes} | ${registro.time}`),
      ...bloque(registro.text, { size: 22 }),
      ...(registro.logros ? bloque(`Logros: ${registro.logros}`) : []),
      ...(registro.observaciones ? bloque(`Observaciones: ${registro.observaciones}`) : []),
      linea(''),
    ]),
    firma(),
  ]);
}
