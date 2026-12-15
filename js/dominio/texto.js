export function unirFrase(texto, frase) {
  const nueva = frase.trim();
  if (!nueva) return texto;
  if (!texto) return nueva;
  return /\s$/.test(texto) ? `${texto}${nueva}` : `${texto} ${nueva}`;
}

export function nombreDeArchivo(texto) {
  return texto.replace(/[\\/:*?"<>|\s]+/g, '_');
}
