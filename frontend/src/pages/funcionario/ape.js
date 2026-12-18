export const secciones = {
  aprendices: { titulo: 'Aprendices', columnas: { nombre: 'Aprendiz', ficha: 'Ficha', programa: 'Programa', ciudad: 'Ciudad', avance: 'Hoja de vida', estado: 'Formación' } },
  empresas: { titulo: 'Empresas', columnas: { empresa: 'Razón social', nit: 'NIT', ciudad: 'Ciudad', sector: 'Sector', abiertas: 'Vacantes vigentes', estado: 'Estado' } },
  vacantes: { titulo: 'Vacantes', columnas: { cargo: 'Cargo', empresa: 'Empresa', programa: 'Programa', ciudad: 'Ubicación', modalidad: 'Modalidad', cierre: 'Cierre', estado: 'Estado' } },
  postulaciones: { titulo: 'Postulaciones', columnas: { nombre: 'Aprendiz', ficha: 'Ficha', cargo: 'Cargo', empresa: 'Empresa', fecha: 'Fecha', estado: 'Estado' } },
};

export const normalizar = valor => String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const etiqueta = valor => String(valor ?? 'Sin registrar').replaceAll('_', ' ').toLowerCase().replace(/^./, c => c.toUpperCase());
export const mostrar = (fila, clave) => {
  if (clave === 'avance') return fila.avance + '%';
  if (clave === 'estado' || clave === 'modalidad') return etiqueta(fila[clave]);
  return fila[clave] ?? '—';
};

export function fechaColombia(dias = 0) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(Date.now() + dias * 86400000);
}

export function clasificar(datos) {
  const hoy = fechaColombia();
  const semana = fechaColombia(7);
  const vacantes = datos.vacantes.map(v => {
    const publicada = normalizar(v.estado) === 'publicada';
    const vencida = publicada && v.cierre && v.cierre < hoy;
    return { ...v, estado: vencida ? 'VENCIDA' : v.estado,
      proxima: publicada && v.cierre >= hoy && v.cierre <= semana };
  });
  return { ...datos, vacantes };
}
