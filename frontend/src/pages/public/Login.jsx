import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Alert from '../../components/common/Alert';
import { getDashboardPath } from '../../routes/ProtectedRoute';

export default function Login() {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const iniciarSesion = async (solicitud, rapido = false) => {
    setError('');
    setIsLoading(true);
    try {
      const { data } = await solicitud();
      if (!data.success || !data.token || !data.user?.rol) throw new Error('Respuesta inválida');
      login(data.token, data.user);
      const from = location.state?.from?.pathname;
      navigate(!rapido && from && from !== '/login' ? from : getDashboardPath(data.user.rol), { replace: true });
    } catch (error) {
      const status = error.response?.status;
      if (!status || status >= 500) {
        setError('No se pudo iniciar sesión. Verifica el servidor, la base de datos y la configuración de acceso.');
      } else if (rapido && status === 401) {
        setError('La cuenta de acceso rápido no está disponible. Verifica sus credenciales o inicia sesión manualmente.');
      } else {
        setError(error.response.data?.message || 'No se pudo iniciar sesión.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const accesoRapido = rol => iniciarSesion(() => authService.accesoRapido(rol), true);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    if (!data.correo || !data.contrasena) {
      setError('Por favor completa todos los campos.');
      return;
    }

    await iniciarSesion(() => authService.login(data));
  };

  return (
    <>
      {error && <Alert variant="error" className="mb-6">{error}</Alert>}

      <form onSubmit={handleSubmit}>
        <Input
          label="Correo electrónico institucional o corporativo"
          id="correo"
          name="correo"
          type="email"
          placeholder="tu@correo.com"
          required
        />

        <Input
          label="Contraseña"
          id="contrasena"
          name="contrasena"
          type="password"
          placeholder="••••••••"
          required
        />

        <div className="mt-4">
          <Button type="submit" fullWidth isLoading={isLoading}>
            Iniciar sesión
          </Button>
        </div>
      </form>

      {import.meta.env.DEV && (
      <div
        style={{
          marginTop: '24px',
          padding: '16px',
          background: 'var(--color-surface-2)',
          borderRadius: 'var(--radius-lg)',
          border: '1px dashed var(--color-border)'
        }}
      >
        <p
          style={{
            fontSize: 'var(--font-size-xs)',
            fontWeight: 700,
            color: 'var(--color-text-secondary)',
            textAlign: 'center',
            marginBottom: '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}
        >
          Acceso rápido · Red local
        </p>
        <div className="quick-login-grid">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={isLoading}
            onClick={() => accesoRapido('APRENDIZ')}
          >
            👨‍🎓 Aprendiz
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={isLoading}
            onClick={() => accesoRapido('EMPRESA')}
          >
            🏢 Empresa
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={isLoading}
            onClick={() => accesoRapido('FUNCIONARIO')}
          >
            🏛️ Funcionario SENA APE
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={isLoading}
            onClick={() => accesoRapido('ADMINISTRADOR')}
          >
            ⚙️ Admin
          </button>
        </div>
      </div>

      )}
      <div className="auth-links">
        <p>¿Aún no tienes cuenta en SKILLMATCH?</p>
        <div className="flex justify-center gap-4 mt-2">
          <Link to="/register" className="text-primary font-medium hover:underline">
            Soy Aprendiz
          </Link>
          <span className="text-muted">|</span>
          <Link to="/register-empresa" className="text-primary font-medium hover:underline">
            Soy Empresa
          </Link>
        </div>
      </div>
    </>
  );
}
