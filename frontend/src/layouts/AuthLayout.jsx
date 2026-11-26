import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/common/Icons';
import { useTheme } from '../context/ThemeContext';
import './AuthLayout.css';

export default function AuthLayout({ children, title, subtitle }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="auth-layout">
      <button
        className="theme-toggle-btn auth-theme-toggle"
        onClick={toggleTheme}
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        title={isDark ? 'Modo claro' : 'Modo oscuro'}
      >
        <span className={`theme-toggle-icon ${isDark ? 'dark' : 'light'}`}>
          {isDark ? '☀️' : '🌙'}
        </span>
      </button>
      <div className="auth-container animate-fade">
        <div className="auth-header">
          <Link to="/" className="brand-link justify-center">
            <BrandLogo size={36} />
          </Link>
          {title && <h1 className="auth-title mt-4">{title}</h1>}
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        </div>

        <div className="auth-content">{children}</div>
      </div>
    </div>
  );
}
