const ETIQUETAS = new Map([
  ['exploración', '🔍 Exploración'],
  ['arte', '🎨 Arte'],
  ['motricidad', '🤸 Motricidad'],
  ['lenguaje', '📖 Lenguaje'],
  ['matemática', '🔢 Matemática'],
  ['socioafectivo', '💛 Socioafectivo'],
  ['rutina', '🌅 Rutina'],
  ['otro', '📝 Otro'],
]);

export const CATEGORIAS = Object.freeze([...ETIQUETAS.keys()]);

export function etiquetaDeCategoria(categoria) {
  return ETIQUETAS.get(categoria) ?? categoria;
}
