export function indicadores(datos) {
  const porcentaje = (n, total) => total ? Number((100 * n / total).toFixed(1)) : 0;
  const total = datos.grupos.reduce((n, g) => n + g.postulaciones, 0);
  const pre = datos.grupos.reduce((n, g) => n + g.preselecciones, 0);
  return { ...datos, total_postulaciones: total, tasaPreseleccion: porcentaje(pre, total) + '%',
    grupos: datos.grupos.map(g => ({ ...g, tasa: porcentaje(g.preselecciones, g.postulaciones) })) };
}
