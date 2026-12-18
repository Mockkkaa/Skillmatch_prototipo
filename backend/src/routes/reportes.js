const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/auth');
const { getReportes } = require('../controllers/reporteController');

router.get('/', authenticate, authorize('ADMINISTRADOR', 'FUNCIONARIO'), getReportes);

const pool = require('../config/database');

router.get('/periodo', authenticate, authorize('ADMINISTRADOR', 'FUNCIONARIO'), async (req, res) => {
  const { inicio, fin, tipo } = req.query;
  const fechaValida = fecha => typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    && Number.isFinite(Date.parse(fecha)) && new Date(fecha).toISOString().slice(0, 10) === fecha;
  const grupos = {
    postulaciones_programa: "COALESCE(p.nombre, 'Sin programa')",
    empresas_vacantes: 'e.razon_social',
    vacantes: "CONCAT(v.cargo, ' · ', e.razon_social, ' #', v.id)",
  };
  if (!fechaValida(inicio) || !fechaValida(fin) || inicio > fin || typeof tipo !== 'string' || !Object.hasOwn(grupos, tipo)) {
    return res.status(400).json({ message: 'Revisa el periodo y el tipo de informe.' });
  }
  const origen = `FROM postulaciones s
    JOIN aprendices a ON a.id = s.aprendiz_id
    LEFT JOIN programas_formacion p ON p.id = a.programa_formacion_id
    JOIN vacantes v ON v.id = s.vacante_id JOIN empresas e ON e.id = v.empresa_id
    WHERE s.created_at >= ? AND s.created_at < DATE_ADD(?, INTERVAL 1 DAY)`;
  const consultar = async sql => (await pool.query(sql, [inicio, fin]))[0];
  const [gruposPeriodo, meses, [totales]] = await Promise.all([
    consultar(`SELECT ${grupos[tipo]} AS nombre, COUNT(DISTINCT a.id) AS total, COUNT(*) AS postulaciones,
      COUNT(CASE WHEN s.estado = 'PRESELECCIONADO' THEN 1 END) AS preselecciones
      ${origen} GROUP BY 1 ORDER BY postulaciones DESC, nombre`),
    consultar(`SELECT DATE_FORMAT(s.created_at, '%Y-%m') AS mes, COUNT(*) AS total,
      COUNT(DISTINCT v.id) AS vacantes ${origen} GROUP BY 1 ORDER BY mes`),
    consultar(`SELECT COUNT(DISTINCT a.id) AS total_aprendices, COUNT(DISTINCT e.id) AS total_empresas,
      COUNT(DISTINCT v.id) AS vacantes_con_postulaciones ${origen}`),
  ]);
  res.json({ grupos: gruposPeriodo, meses, ...totales });
});

module.exports = router;
