const router = require('express').Router();
const pool = require('../config/database');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('FUNCIONARIO'));

// Datos mínimos para orientación. No se exponen documentos, teléfonos ni notas privadas.
router.get('/', async (req, res) => {
  const [[aprendices], [empresas], [vacantes], [postulaciones]] = await Promise.all([
    pool.query(`SELECT a.id, CONCAT_WS(' ', u.nombre, u.apellido) AS nombre, a.numero_ficha AS ficha,
        p.nombre AS programa, u.ciudad, a.estado_formacion AS estado,
        COALESCE(h.porcentaje_completado, 0) AS avance,
        EXISTS(SELECT 1 FROM notificaciones n WHERE n.usuario_id = u.id AND n.tipo = 'APE'
          AND n.created_at >= NOW() - INTERVAL 24 HOUR) AS avisado
      FROM aprendices a JOIN usuarios u ON u.id = a.usuario_id
      LEFT JOIN programas_formacion p ON p.id = a.programa_formacion_id
      LEFT JOIN hojas_vida h ON h.aprendiz_id = a.id WHERE u.activo = 1 ORDER BY avance, nombre`),
    pool.query(`SELECT e.id, e.razon_social AS empresa, e.nit, e.ciudad, e.sector, e.estado,
        (SELECT COUNT(*) FROM vacantes v WHERE v.empresa_id = e.id AND v.estado = 'PUBLICADA'
         AND (v.fecha_limite IS NULL OR v.fecha_limite >= CURDATE())) AS abiertas
      FROM empresas e ORDER BY e.razon_social`),
    pool.query(`SELECT v.id, v.cargo, e.razon_social AS empresa, v.ubicacion AS ciudad, v.modalidad,
        DATE_FORMAT(v.fecha_limite, '%Y-%m-%d') AS cierre, v.estado, p.nombre AS programa
      FROM vacantes v JOIN empresas e ON e.id = v.empresa_id
      LEFT JOIN programas_formacion p ON p.id = v.programa_formacion_id
      WHERE v.estado <> 'BORRADOR' ORDER BY v.fecha_limite IS NULL, v.fecha_limite`),
    pool.query(`SELECT p.id, CONCAT_WS(' ', u.nombre, u.apellido) AS nombre, a.numero_ficha AS ficha,
        e.razon_social AS empresa, v.cargo, DATE_FORMAT(p.created_at, '%Y-%m-%d') AS fecha, p.estado
      FROM postulaciones p JOIN aprendices a ON a.id = p.aprendiz_id
      JOIN usuarios u ON u.id = a.usuario_id JOIN vacantes v ON v.id = p.vacante_id
      JOIN empresas e ON e.id = v.empresa_id ORDER BY p.created_at DESC`),
  ]);
  res.set('Cache-Control', 'no-store').json({ aprendices, empresas, vacantes, postulaciones });
});

// Serializar por aprendiz para evitar avisos duplicados entre funcionarios.
router.post('/aprendices/:id/recordatorio', async (req, res) => {
  if (!/^[1-9][0-9]*$/.test(req.params.id)) return res.sendStatus(400);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(`SELECT a.usuario_id FROM aprendices a
      JOIN usuarios u ON u.id = a.usuario_id LEFT JOIN hojas_vida h ON h.aprendiz_id = a.id
      WHERE a.id = ? AND u.activo = 1 AND COALESCE(h.porcentaje_completado, 0) < 100 FOR UPDATE`, [req.params.id]);
    if (!rows.length) {
      await conn.rollback();
      return res.status(409).json({ message: 'El perfil ya no requiere seguimiento.' });
    }
    const id = rows[0].usuario_id;
    const [recent] = await conn.query(`SELECT id FROM notificaciones WHERE usuario_id = ? AND tipo = 'APE'
      AND created_at >= NOW() - INTERVAL 24 HOUR LIMIT 1`, [id]);
    if (recent.length) {
      await conn.rollback();
      return res.status(409).json({ message: 'Ya se envió un recordatorio en las últimas 24 horas.' });
    }
    await conn.query(`INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje, enlace)
      VALUES (?, 'APE', 'Orientación APE', 'Revisa tu hoja de vida y completa los datos pendientes de tu perfil.', '/hoja-de-vida')`, [id]);
    await conn.commit();
    res.status(201).json({ success: true });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

module.exports = router;
