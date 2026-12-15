const aMomento = (fechaIso) => new Date(`${fechaIso}T12:00:00`);

export const fechaLarga = (fechaIso) =>
  aMomento(fechaIso).toLocaleDateString('es-CL', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

export const fechaCorta = (fechaIso) => aMomento(fechaIso).toLocaleDateString('es-CL');
