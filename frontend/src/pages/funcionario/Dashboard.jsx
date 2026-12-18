import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import { IconGraduation, IconBuilding, IconBriefcase, IconPostulacion } from '../../components/common/Icons';
import { clasificar, etiqueta, fechaColombia, mostrar, normalizar, secciones } from './ape';
import './ape.css';

const prioridades = {
  aprendices: ['Hojas de vida incompletas', a => a.avance < 100, IconGraduation],
  empresas: ['Empresas pendientes', e => normalizar(e.estado) === 'pendiente', IconBuilding],
  vacantes: ['Cierre en 7 días', v => v.proxima, IconBriefcase],
  postulaciones: ['Postulaciones por revisar', p => ['enviada', 'en_revision'].includes(normalizar(p.estado)), IconPostulacion],
};
const porPagina = 10;

export default function DashboardFuncionario() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const [version, setVersion] = useState(0);
  const [mensaje, setMensaje] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const ruta = pathname.split('/')[2];
  const inicio = !ruta;
  const modulo = pathname.endsWith('/movimientos') ? 'postulaciones'
    : pathname.endsWith('/validar-empresa') ? 'empresas' : ruta;
  const tipo = inicio ? 'aprendices' : modulo;
  const actualizar = () => { setDatos(null); setError(false); setMensaje(''); setVersion(v => v + 1); };

  useEffect(() => {
    const controller = new AbortController();
    async function cargar() {
      try {
        const resultado = (await api.get('/ape', { signal: controller.signal })).data;
        if (!controller.signal.aborted) setDatos(clasificar(resultado));
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    cargar();
    return () => controller.abort();
  }, [version]);
  useEffect(() => { setMensaje(''); }, [pathname]);

  async function recordar(aprendiz) {
    if (!window.confirm('¿Enviar a ' + aprendiz.nombre + ' un aviso interno para completar su hoja de vida?')) return;
    setOcupado(true);
    try {
      await api.post('/ape/aprendices/' + aprendiz.id + '/recordatorio');
      setDatos(prev => ({ ...prev, aprendices: prev.aprendices.map(a => a.id === aprendiz.id ? { ...a, avisado: 1 } : a) }));
      setMensaje('Recordatorio enviado a ' + aprendiz.nombre + '.');
    } catch (err) {
      setMensaje(err.response?.data?.message || 'No se pudo enviar el aviso. Inténtalo de nuevo.');
    } finally { setOcupado(false); }
  }

  if (ruta === 'mi-cuenta') return <div className="ape-box"><h2>{user.nombre} {user.apellido}</h2><p>{user.correo || user.email} · Funcionario SENA</p></div>;
  const servicioExterno = pathname.split('/').some(segmento =>
    ['cartas', 'regulacion', 'estado-cuenta', 'cargue-masivo', 'eliminar-ugpp', 'academico'].includes(segmento));
  if (servicioExterno || !Object.hasOwn(secciones, tipo)) return <div className="ape-box">
    <h2>Servicio SGVA no conectado</h2>
    <p>Esta operación requiere una integración externa. En el panel APE puedes consultar aprendices, empresas, vacantes y postulaciones.</p>
    <Link to="/funcionario">Volver al panel APE</Link>
  </div>;
  if (error) return <div className="ape-box" role="alert">No se pudieron consultar los registros. <Button onClick={actualizar}>Reintentar</Button></div>;
  if (!datos) return <Loading fullPage={false} />;
  const prioridad = inicio || params.has('prioridad') || pathname.endsWith('/solicitudes');
  return <section className="ape">
    <div className="ape-line">
      <div>
        <div className="ape-kicker">SENA · Agencia Pública de Empleo</div>
        <h1>{inicio ? 'Orientación y seguimiento' : secciones[tipo].titulo}</h1>
        <p>{'Consulta del ' + fechaColombia() + ' · Hora de Colombia'}</p>
      </div>
      <Button variant="ghost" disabled={ocupado} onClick={actualizar}>Actualizar</Button>
    </div>
    {inicio && <div className="ape-grid">
      {Object.entries(prioridades).map(([clave, [texto, filtro, Icono]]) =>
        <Link key={clave} to={'/funcionario/' + clave + '?prioridad=1'} className="ape-stat">
          <div className="ape-line"><span className="ape-symbol"><Icono /></span><span aria-hidden="true">↗</span></div>
          <strong>{datos[clave].filter(filtro).length}</strong>{texto}
        </Link>)}
    </div>}
    {mensaje && <p role="status" className="ape-message">{mensaje}</p>}
    <Listado key={pathname + params.toString()} {...{ tipo, prioridad, inicio, recordar, ocupado, setMensaje }}
      filas={datos[tipo]} ficha={pathname.endsWith('/ficha')} />
  </section>;
}

function Listado({ tipo, prioridad, inicio, recordar, ocupado, setMensaje, filas, ficha }) {
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState('');
  const [solo, setSolo] = useState(prioridad);
  const [pagina, setPagina] = useState(0);
  const [exportando, setExportando] = useState(false);
  const { columnas, titulo } = secciones[tipo];
  const claves = Object.keys(columnas);
  const [nombreFiltro, criterio] = prioridades[tipo];
  const orientacion = tipo === 'aprendices';
  const busqueda = normalizar(texto);
  const resultados = filas.filter(fila => (!solo || criterio(fila)) && (!estado || fila.estado === estado)
    && (ficha ? normalizar(fila.ficha) : normalizar(claves.map(c => mostrar(fila, c)).join(' '))).includes(busqueda));
  const cambiar = setter => valor => { setter(valor); setPagina(0); };
  const limpiar = () => { setSolo(false); setTexto(''); setEstado(''); setPagina(0); };
  const descargar = async formato => {
    setExportando(true);
    try {
      const { exportarAPE } = await import('../../utils/exportReportes');
      await exportarAPE({ titulo, columnas: Object.values(columnas), formato, fecha: fechaColombia(),
        filas: resultados.map(f => claves.map(c => mostrar(f, c))) });
    } catch { setMensaje('No se pudo descargar el archivo. Inténtalo de nuevo.'); }
    finally { setExportando(false); }
  };
  return <div className="ape-box">
    <div className="ape-line">
      <h2>{inicio ? 'Seguimiento de aprendices' : 'Resultados'} <small>({resultados.length})</small></h2>
      <div className="ape-tools">
        {['xlsx', 'pdf'].map(ext => <Button key={ext} size="sm" variant={ext === 'pdf' ? 'primary' : 'ghost'}
          disabled={!resultados.length || exportando} onClick={() => descargar(ext)}>
          {ext === 'xlsx' ? 'Excel (.xlsx)' : 'Descargar PDF'}
        </Button>)}
      </div>
    </div>
    <div className="ape-tools">
      <input type="search" aria-label="Buscar registros" placeholder={ficha ? 'Número de ficha' : orientacion ? 'Nombre, ficha, programa o ciudad' : 'Buscar en los resultados'}
        value={texto} onChange={e => cambiar(setTexto)(e.target.value)} />
      <select aria-label="Filtrar por estado" value={estado} onChange={e => cambiar(setEstado)(e.target.value)}>
        <option value="">Todos los estados</option>
        {[...new Set(filas.map(f => f.estado).filter(Boolean))].map(e => <option key={e} value={e}>{etiqueta(e)}</option>)}
      </select>
      <label><input type="checkbox" checked={solo} onChange={e => cambiar(setSolo)(e.target.checked)} /> {nombreFiltro}</label>
      <Button variant="ghost" size="sm" onClick={limpiar}>Limpiar</Button>
    </div>
    <div className="ape-table">
      <table aria-label={titulo}>
        <thead><tr>{Object.values(columnas).map(c => <th key={c}>{c}</th>)}{orientacion && <th>Seguimiento</th>}</tr></thead>
        <tbody>{resultados.slice(pagina * porPagina, (pagina + 1) * porPagina).map(f => <tr key={f.id}>
          {claves.map(c => <td key={c}>
            {c === 'avance' && <progress value={f.avance} max="100" aria-label="Perfil completo" />}
            {mostrar(f, c)}
          </td>)}
          {orientacion && <td>{f.avance >= 100 ? 'Completa' : f.avisado ? 'Avisado' :
            <Button variant="ghost" size="sm" disabled={ocupado} onClick={() => recordar(f)}>Enviar aviso</Button>}</td>}
        </tr>)}</tbody>
      </table>
    </div>
    {!resultados.length && <p className="ape-message">No hay registros para estos filtros.</p>}
    {resultados.length > porPagina && <div className="ape-line">
      <Button size="sm" variant="ghost" disabled={!pagina} onClick={() => setPagina(pagina - 1)}>Anterior</Button>
      Página {pagina + 1} de {Math.ceil(resultados.length / porPagina)}
      <Button size="sm" variant="ghost" disabled={(pagina + 1) * porPagina >= resultados.length} onClick={() => setPagina(pagina + 1)}>Siguiente</Button>
    </div>}
  </div>;
}
