export function descargarArchivo(blob, nombre) {
  const enlace = document.createElement('a');
  const direccion = URL.createObjectURL(blob);
  enlace.href = direccion;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(direccion), 10000);
}

export async function copiarAlPortapapeles(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}
