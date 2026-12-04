import { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  BrandLogo,
  IconDashboard,
  IconBriefcase,
  IconPostulacion,
  IconUser,
  IconResume,
  IconGraduation,
  IconBuilding,
  IconUsers,
  IconChart,
  IconLogout
} from '../components/common/Icons';
import Avatar from '../components/common/Avatar';
import Badge from '../components/common/Badge';
import NotificationDropdown from '../components/common/NotificationDropdown';
import ThemeToggle from '../components/common/ThemeToggle';
import './DashboardLayout.css';

export default function DashboardLayout({ children }) {
  const { user, logout, isAprendiz, isEmpresa, isAdmin, isFuncionario } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    empresas: true,
    aprendices: false,
    contratos: false,
    avanzadas: false,
  });
  const location = useLocation();
  const navigate = useNavigate();

  const toggleGroup = (group) => {
    setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  useEffect(() => {
    setSidebarOpen(false);
  }, [location]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const NavItem = ({ to, icon, label }) => {
    const active =
      location.pathname === to ||
      (to !== '/dashboard' && to !== '/admin' && to !== '/empresa' && location.pathname.startsWith(to));

    return (
      <Link to={to} className={`nav-item ${active ? 'active' : ''}`}>
        <span className="nav-icon">{icon}</span>
        <span className="nav-label">{label}</span>
      </Link>
    );
  };

  // Get current section name for breadcrumb
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Panel del Aprendiz';
    if (path.startsWith('/perfil')) return 'Información Personal';
    if (path.startsWith('/hoja-de-vida')) return 'Hoja de Vida';
    if (path.startsWith('/formacion')) return 'Formación Académica';
    if (path.startsWith('/experiencia')) return 'Experiencia Laboral';
    if (path.startsWith('/postulaciones')) return 'Mis Postulaciones';
    if (path.startsWith('/ofertas')) return 'Ofertas Laborales';
    if (path === '/empresa') return 'Panel de Empresa';
    if (path.startsWith('/empresa/vacantes')) return 'Gestión de Vacantes';
    if (path.startsWith('/empresa/postulaciones')) return 'Postulaciones Recibidas';
    if (path.startsWith('/empresa/perfil')) return 'Perfil Empresarial';
    if (path === '/admin') return 'Panel de Administración';
    if (path.startsWith('/admin/usuarios')) return 'Usuarios y Roles';
    if (path.startsWith('/admin/empresas')) return 'Aprobación de Empresas';
    if (path.startsWith('/admin/vacantes')) return 'Supervisión de Vacantes';
    if (path.startsWith('/admin/reportes')) return 'Reportes y Métricas';
    if (path === '/funcionario') return 'Panel de Funcionario';
    if (path.startsWith('/funcionario/empresas')) return 'Administrar · Empresas';
    if (path.startsWith('/funcionario/aprendices')) return 'Administrar · Aprendices';
    if (path.startsWith('/funcionario/contratos')) return 'Administrar · Contratos';
    if (path.startsWith('/funcionario/reportes')) return 'Reportes';
    if (path.startsWith('/funcionario/avanzadas')) return 'Opciones Avanzadas';
    if (path.startsWith('/funcionario/mi-cuenta')) return 'Mi Cuenta';
    return 'SkillMatch';
  };

  const getRoleLabel = () => {
    if (isAprendiz()) return 'Aprendiz SENA';
    if (isEmpresa()) return 'Empresa Aliada';
    if (isAdmin()) return 'Administrador';
    if (isFuncionario()) return 'Funcionario SENA';
    return user?.rol || 'Usuario';
  };

  return (
    <div className="dashboard-layout">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)}></div>
      )}

      {/* Dark Navy Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <Link to="/" className="sidebar-brand-link">
            <BrandLogo size={32} textClass="sidebar-brand-text" />
          </Link>
          <button className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Cerrar menú">
            ✕
          </button>
        </div>

        <nav className="sidebar-nav">
          {isAprendiz() && (
            <>
              <div className="nav-section">Principal</div>
              <NavItem to="/dashboard" icon={<IconDashboard />} label="Dashboard" />
              <NavItem to="/ofertas" icon={<IconBriefcase />} label="Buscar Ofertas" />
              <NavItem to="/postulaciones" icon={<IconPostulacion />} label="Mis Postulaciones" />

              <div className="nav-section mt-4">Mi Hoja de Vida</div>
              <NavItem to="/perfil" icon={<IconUser />} label="Información Personal" />
              <NavItem to="/hoja-de-vida" icon={<IconResume />} label="Vista Previa CV" />
              <NavItem to="/formacion" icon={<IconGraduation />} label="Formación Académica" />
              <NavItem to="/experiencia" icon={<IconBuilding />} label="Experiencia Laboral" />
            </>
          )}

          {isEmpresa() && (
            <>
              <div className="nav-section">Principal</div>
              <NavItem to="/empresa" icon={<IconDashboard />} label="Dashboard" />
              <NavItem to="/empresa/vacantes" icon={<IconBriefcase />} label="Mis Vacantes" />
              <NavItem to="/empresa/postulaciones" icon={<IconUsers />} label="Postulaciones" />

              <div className="nav-section mt-4">Organización</div>
              <NavItem to="/empresa/perfil" icon={<IconBuilding />} label="Perfil Empresarial" />
            </>
          )}

          {(isAdmin() || isFuncionario()) && (
            <>
              <div className="nav-section">Administración</div>
              <NavItem to="/admin" icon={<IconDashboard />} label="Dashboard General" />
              <NavItem to="/admin/reportes" icon={<IconChart />} label="Reportes" />

              <div className="nav-section mt-4">Gestión de Plataforma</div>
              {isAdmin() && <NavItem to="/admin/usuarios" icon={<IconUsers />} label="Usuarios y Roles" />}
              <NavItem to="/admin/empresas" icon={<IconBuilding />} label="Aprobación Empresas" />
              <NavItem to="/admin/vacantes" icon={<IconBriefcase />} label="Todas las Vacantes" />
            </>
          )}

          {isFuncionario() && (
            <>
              <div className="nav-section mt-4">Administrar (SGVA)</div>

              <button
                type="button"
                className={`nav-group-btn ${openGroups.empresas ? 'open' : ''}`}
                onClick={() => toggleGroup('empresas')}
              >
                <span className="nav-group-left">
                  <span className="nav-icon"><IconBuilding /></span>
                  <span className="nav-label">Empresas</span>
                </span>
                <span className="nav-chevron">▾</span>
              </button>
              {openGroups.empresas && (
                <div className="nav-submenu">
                  <Link to="/funcionario/empresas/buscar" className={`nav-subitem ${location.pathname === '/funcionario/empresas/buscar' ? 'active' : ''}`}>Buscar/Ingresar como Empresa</Link>
                  <Link to="/funcionario/empresas/consultar" className={`nav-subitem ${location.pathname === '/funcionario/empresas/consultar' ? 'active' : ''}`}>Consultar Empresa</Link>
                  <Link to="/funcionario/empresas/cartas" className={`nav-subitem ${location.pathname === '/funcionario/empresas/cartas' ? 'active' : ''}`}>Cartas solicitadas empresas</Link>
                  <Link to="/funcionario/empresas/solicitudes" className={`nav-subitem ${location.pathname === '/funcionario/empresas/solicitudes' ? 'active' : ''}`}>Gestión de solicitudes</Link>
                  <Link to="/funcionario/empresas/regulacion" className={`nav-subitem ${location.pathname === '/funcionario/empresas/regulacion' ? 'active' : ''}`}>Regulación</Link>
                  <Link to="/funcionario/empresas/estado-cuenta" className={`nav-subitem ${location.pathname === '/funcionario/empresas/estado-cuenta' ? 'active' : ''}`}>Estado de cuenta</Link>
                  <Link to="/funcionario/empresas/cargue-masivo" className={`nav-subitem ${location.pathname === '/funcionario/empresas/cargue-masivo' ? 'active' : ''}`}>Cargue masivo contratos</Link>
                  <Link to="/funcionario/empresas/eliminar-ugpp" className={`nav-subitem ${location.pathname === '/funcionario/empresas/eliminar-ugpp' ? 'active' : ''}`}>Eliminar UGPP</Link>
                </div>
              )}

              <button
                type="button"
                className={`nav-group-btn ${openGroups.aprendices ? 'open' : ''}`}
                onClick={() => toggleGroup('aprendices')}
              >
                <span className="nav-group-left">
                  <span className="nav-icon"><IconGraduation /></span>
                  <span className="nav-label">Aprendices</span>
                </span>
                <span className="nav-chevron">▾</span>
              </button>
              {openGroups.aprendices && (
                <div className="nav-submenu">
                  <Link to="/funcionario/aprendices/buscar" className={`nav-subitem ${location.pathname === '/funcionario/aprendices/buscar' ? 'active' : ''}`}>Buscar/Ingresar como Aprendiz</Link>
                  <Link to="/funcionario/aprendices/consultar" className={`nav-subitem ${location.pathname === '/funcionario/aprendices/consultar' ? 'active' : ''}`}>Consultar Aprendiz</Link>
                  <Link to="/funcionario/aprendices/ficha" className={`nav-subitem ${location.pathname === '/funcionario/aprendices/ficha' ? 'active' : ''}`}>Consultar por ficha</Link>
                  <Link to="/funcionario/aprendices/academico" className={`nav-subitem ${location.pathname === '/funcionario/aprendices/academico' ? 'active' : ''}`}>Modificar académico</Link>
                  <Link to="/funcionario/aprendices/movimientos" className={`nav-subitem ${location.pathname === '/funcionario/aprendices/movimientos' ? 'active' : ''}`}>Consultar Movimientos</Link>
                </div>
              )}

              <button
                type="button"
                className={`nav-group-btn ${openGroups.contratos ? 'open' : ''}`}
                onClick={() => toggleGroup('contratos')}
              >
                <span className="nav-group-left">
                  <span className="nav-icon"><IconBriefcase /></span>
                  <span className="nav-label">Contratos</span>
                </span>
                <span className="nav-chevron">▾</span>
              </button>
              {openGroups.contratos && (
                <div className="nav-submenu">
                  <Link to="/funcionario/contratos/por-aprendiz" className={`nav-subitem ${location.pathname === '/funcionario/contratos/por-aprendiz' ? 'active' : ''}`}>Consultar Contratos por aprendiz</Link>
                  <Link to="/funcionario/contratos/consultar" className={`nav-subitem ${location.pathname === '/funcionario/contratos/consultar' ? 'active' : ''}`}>Consultar Contratos</Link>
                  <Link to="/funcionario/contratos/cambios-especiales" className={`nav-subitem ${location.pathname === '/funcionario/contratos/cambios-especiales' ? 'active' : ''}`}>Cambios Especiales</Link>
                  <Link to="/funcionario/contratos/suspensiones" className={`nav-subitem ${location.pathname === '/funcionario/contratos/suspensiones' ? 'active' : ''}`}>Consultar suspensiones</Link>
                  <Link to="/funcionario/contratos/prorrogas" className={`nav-subitem ${location.pathname === '/funcionario/contratos/prorrogas' ? 'active' : ''}`}>Manejo Prorrogas</Link>
                  <Link to="/funcionario/contratos/reenviar-sofia" className={`nav-subitem ${location.pathname === '/funcionario/contratos/reenviar-sofia' ? 'active' : ''}`}>Reenviar contrato a SOFIA</Link>
                </div>
              )}

              <button
                type="button"
                className={`nav-group-btn ${openGroups.avanzadas ? 'open' : ''}`}
                onClick={() => toggleGroup('avanzadas')}
              >
                <span className="nav-group-left">
                  <span className="nav-icon"><IconUsers /></span>
                  <span className="nav-label">Avanzadas</span>
                </span>
                <span className="nav-chevron">▾</span>
              </button>
              {openGroups.avanzadas && (
                <div className="nav-submenu">
                  <Link to="/funcionario/avanzadas/validar-empresa" className={`nav-subitem ${location.pathname === '/funcionario/avanzadas/validar-empresa' ? 'active' : ''}`}>Validar Empresa</Link>
                  <Link to="/funcionario/avanzadas/monitor-ws" className={`nav-subitem ${location.pathname === '/funcionario/avanzadas/monitor-ws' ? 'active' : ''}`}>Monitor Web Service</Link>
                  <Link to="/funcionario/avanzadas/historial" className={`nav-subitem ${location.pathname === '/funcionario/avanzadas/historial' ? 'active' : ''}`}>Historial Acciones</Link>
                  <Link to="/funcionario/avanzadas/cambiar-documento" className={`nav-subitem ${location.pathname === '/funcionario/avanzadas/cambiar-documento' ? 'active' : ''}`}>Cambiar Documento de Aprendiz</Link>
                  <Link to="/funcionario/avanzadas/eliminar-aprendiz" className={`nav-subitem ${location.pathname === '/funcionario/avanzadas/eliminar-aprendiz' ? 'active' : ''}`}>Eliminar aprendiz masivo</Link>
                  <Link to="/funcionario/avanzadas/mensajes" className={`nav-subitem ${location.pathname === '/funcionario/avanzadas/mensajes' ? 'active' : ''}`}>Mensajes funcionario</Link>
                </div>
              )}

              <NavItem to="/funcionario/mi-cuenta" icon={<IconUser />} label="Mi Cuenta" />
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-mini-profile">
            <Avatar
              src={user?.foto_perfil}
              name={user?.nombre || 'Usuario'}
              size="sm"
            />
            <div className="user-mini-info">
              <span className="user-mini-name">{user?.nombre || 'Usuario'}</span>
              <span className="user-mini-role">{getRoleLabel()}</span>
            </div>
          </div>
          <button className="btn-logout" onClick={handleLogout} title="Cerrar sesión">
            <IconLogout size={16} />
            <span className="nav-label">Salir</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir navegación"
            >
              <span></span><span></span><span></span>
            </button>
            <div className="header-breadcrumb">
              <span className="breadcrumb-root">Plataforma</span>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-current">{getPageTitle()}</span>
            </div>
          </div>

          <div className="header-right">
            <ThemeToggle />
            <NotificationDropdown />
            <Badge variant="primary" className="header-role-badge">
              {getRoleLabel()}
            </Badge>
            <div className="user-profile-header">
              <Avatar src={user?.foto_perfil} name={user?.nombre || 'U'} size="sm" />
              <span className="user-greeting-name">{user?.nombre?.split(' ')[0]}</span>
            </div>
          </div>
        </header>

        <main className="content-area">
          <div className="container animate-fade">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
