const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { register, login, me } = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');

const registerValidations = [
  body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
  body('apellido').trim().notEmpty().withMessage('El apellido es requerido'),
  body('correo').isEmail().withMessage('Correo electrónico inválido').normalizeEmail(),
  body('contrasena').isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
  body('documento').trim().notEmpty().withMessage('El documento es requerido'),
];

const loginValidations = [
  body('correo').isEmail().withMessage('Correo electrónico inválido'),
  body('contrasena').notEmpty().withMessage('La contraseña es requerida'),
];

router.post('/register', registerValidations, register);
router.post('/login', loginValidations, login);

// Solo para el prototipo local. La cuenta se elige en el servidor.
router.post('/acceso-rapido', (req, res, next) => {
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  const origin = req.get('origin');
  const frontend = process.env.FRONTEND_URL || 'http://localhost:5173';
  if (!local || process.env.NODE_ENV === 'production' || process.env.LOCAL_QUICK_LOGIN !== 'true'
      || origin !== frontend || !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      || !req.is('application/json')) {
    return res.status(403).json({ message: 'El acceso rápido solo está disponible en el prototipo local.' });
  }
  const rol = req.body?.rol;
  if (!['APRENDIZ', 'EMPRESA', 'FUNCIONARIO', 'ADMINISTRADOR'].includes(rol)) {
    return res.status(400).json({ message: 'Rol no válido.' });
  }
  const correo = process.env['QUICK_' + rol + '_EMAIL'];
  const contrasena = process.env['QUICK_' + rol + '_PASSWORD'];
  if (!correo || !contrasena) return res.status(503).json({ message: 'Cuenta de acceso rápido sin configurar.' });
  req.quickRole = rol;
  req.body = { correo, contrasena };
  next();
}, loginValidations, login);
router.get('/me', authenticate, me);

module.exports = router;
