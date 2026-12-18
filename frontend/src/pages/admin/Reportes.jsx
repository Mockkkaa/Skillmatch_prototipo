import { useState, useEffect } from 'react';
import { reporteService } from '../../services';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import Toast from '../../components/common/Toast';
import { indicadores } from '../../utils/indicadores';
import { useTheme } from '../../context/ThemeContext';

// --- Chart.js ---
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';

// Registrar todos los elementos necesarios de Chart.js
ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function ReportesAdmin() {
  const { isDark } = useTheme();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tipoReporte, setTipoReporte] = useState('postulaciones_programa');
  const hoy = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format();
  const [fechaInicio, setFechaInicio] = useState(hoy.slice(0, 4) + '-01-01');
  const [fechaFin, setFechaFin] = useState(hoy);
  const [generando, setGenerando] = useState(false);
  const [exportandoExcel, setExportandoExcel] = useState(false);
  const [exportandoPDF, setExportandoPDF] = useState(false);
  const [consulta, setConsulta] = useState({ inicio: fechaInicio, fin: fechaFin, tipo: tipoReporte });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      try {
        const respuesta = (await reporteService.periodo(consulta)).data;
        if (activo) setStats(indicadores(respuesta));
      } catch {
        if (activo) setStats(null);
      } finally {
        if (activo) { setLoading(false); setGenerando(false); }
      }
    }
    cargar();
    return () => { activo = false; };
  }, [consulta]);

  const handleGenerarReporte = e => {
    e.preventDefault();
    setGenerando(true);
    setConsulta({ inicio: fechaInicio, fin: fechaFin, tipo: tipoReporte });
  };

  if (loading) return <Loading fullPage={false} />;
  if (!stats) return <p role="alert">No se pudo cargar el informe. <Button onClick={() => setConsulta({ ...consulta })}>Reintentar</Button></p>;
  const reporteGenerado = !generando && consulta.inicio === fechaInicio && consulta.fin === fechaFin && consulta.tipo === tipoReporte;
  const s = stats;
  const programas = s.grupos;

  // ============================================================
  // Datos para las gráficas
  // ============================================================

  // Colores corporativos
  const colores = {
    verde: '#10b981',
    verdeClaro: '#34d399',
    azul: '#3b82f6',
    azulClaro: '#60a5fa',
    morado: '#8b5cf6',
    moradoClaro: '#a78bfa',
    naranja: '#f59e0b',
    naranjaClaro: '#fbbf24',
    rojo: '#ef4444',
    rojoClaro: '#f87171',
    cyan: '#06b6d4',
    cyanClaro: '#22d3ee',
  };
  const chartTextColor = isDark ? '#A3C4A0' : '#64748b';
  const chartGridColor = isDark ? '#2A4228' : '#f1f5f9';
  const chartSurfaceColor = isDark ? '#152214' : '#FFFFFF';

  // --- 1. DONA: Tasa de preselección ---
  const tasaStr = s.tasaPreseleccion;
  const tasaNum = parseFloat(tasaStr);
  const tasaRestante = 100 - tasaNum;

  const doughnutData = {
    labels: ['Preselección', 'Otros estados'],
    datasets: [
      {
        data: [tasaNum, tasaRestante],
        backgroundColor: [colores.verde, isDark ? '#2A4228' : '#e5e7eb'],
        hoverBackgroundColor: [colores.verdeClaro, isDark ? '#3A5538' : '#d1d5db'],
        borderWidth: 0,
        cutout: '75%',
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 16,
          usePointStyle: true,
          pointStyleWidth: 10,
          font: { size: 13, family: "'Inter', sans-serif" },
          color: chartTextColor,
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.label}: ${ctx.parsed}%`,
        },
      },
    },
  };

  // --- 2. BARRAS: Postulaciones Gestionadas (por programa) ---
  const programaLabels = programas.map((p) => p.programa || p.nombre);
  const programaCantidades = programas.map((p) => p.postulaciones);

  const barData = {
    labels: programaLabels,
    datasets: [
      {
        label: 'Postulaciones',
        data: programaCantidades,
        backgroundColor: [
          colores.azul,
          colores.morado,
          colores.naranja,
          colores.cyan,
          colores.rojo,
        ],
        hoverBackgroundColor: [
          colores.azulClaro,
          colores.moradoClaro,
          colores.naranjaClaro,
          colores.cyanClaro,
          colores.rojoClaro,
        ],
        borderRadius: 8,
        borderSkipped: false,
        maxBarThickness: 52,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1e293b',
        titleFont: { size: 13, family: "'Inter', sans-serif" },
        bodyFont: { size: 12, family: "'Inter', sans-serif" },
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => `  ${ctx.parsed.y} postulaciones`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          font: { size: 11, family: "'Inter', sans-serif" },
          color: chartTextColor,
          maxRotation: 25,
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: chartGridColor },
        ticks: {
          font: { size: 11, family: "'Inter', sans-serif" },
          color: chartTextColor,
        },
      },
    },
  };

  // --- 3. PUNTOS (scatter/line): Promedio de Candidatos por Vacante ---
  const meses = s.meses;
  const promedioLabels = meses.map((m) => m.mes);
  const promedioDatos = meses.map((m) => parseFloat((m.total / m.vacantes).toFixed(1)));

  const lineData = {
    labels: promedioLabels,
    datasets: [
      {
        label: 'Promedio candidatos/vacante',
        data: promedioDatos,
        borderColor: colores.morado,
        backgroundColor: 'rgba(139, 92, 246, 0.12)',
        pointBackgroundColor: colores.morado,
        pointBorderColor: chartSurfaceColor,
        pointBorderWidth: 2,
        pointRadius: 7,
        pointHoverRadius: 10,
        fill: true,
        tension: 0.35,
        borderWidth: 3,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 16,
          usePointStyle: true,
          font: { size: 13, family: "'Inter', sans-serif" },
          color: chartTextColor,
        },
      },
      tooltip: {
        backgroundColor: '#1e293b',
        titleFont: { size: 13, family: "'Inter', sans-serif" },
        bodyFont: { size: 12, family: "'Inter', sans-serif" },
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => `  ${ctx.parsed.y} candidatos promedio`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          font: { size: 12, family: "'Inter', sans-serif" },
          color: chartTextColor,
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: chartGridColor },
        ticks: {
          font: { size: 11, family: "'Inter', sans-serif" },
          color: chartTextColor,
        },
      },
    },
  };

  // ============================================================

  return (
    <div className="animate-fade">
      {toast && (
        <div className="toast-container">
          <Toast message={toast} type={toast.startsWith('No se pudo') ? 'error' : 'success'} onClose={() => setToast(null)} />
        </div>
      )}

      <div className="page-header flex justify-between items-center flex-wrap gap-4 mb-6">
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: 'var(--color-navy)' }}>
            Métricas e Indicadores de Empleabilidad
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', marginTop: '4px' }}>
            El período corresponde a la fecha de postulación. El promedio incluye las vacantes con postulaciones.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={!reporteGenerado} isLoading={exportandoExcel}
            onClick={async () => {
              try {
                setExportandoExcel(true);
                const { exportarExcel } = await import('../../utils/exportReportes');
                await exportarExcel({
                  programas,
                  stats: s,
                  tipoReporte,
                  fechaInicio,
                  fechaFin,
                });
                setToast('Reporte Excel (.xlsx) descargado con plantilla institucional.');
              } catch {
                setToast('No se pudo descargar el informe.');
              } finally {
                setExportandoExcel(false);
              }
            }}
          >
            📊 Exportar Excel (.xlsx)
          </Button>
          <Button
            variant="primary"
            disabled={!reporteGenerado} isLoading={exportandoPDF}
            onClick={async () => {
              try {
                setExportandoPDF(true);
                const { exportarPDF } = await import('../../utils/exportReportes');
                await exportarPDF({
                  programas,
                  stats: s,
                  tipoReporte,
                  fechaInicio,
                  fechaFin,
                });
                setToast('Informe PDF descargado correctamente.');
              } catch {
                setToast('No se pudo descargar el informe.');
              } finally {
                setExportandoPDF(false);
              }
            }}
          >
            📄 Descargar PDF
          </Button>
        </div>
      </div>

      {/* Filter and Report Generator Bar */}
      <Card className="mb-8">
        <div className="card-body" style={{ padding: '24px' }}>
          <form onSubmit={handleGenerarReporte} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '16px', alignItems: 'flex-end' }}>
            <Select
              label="Tipo de informe consolidado"
              name="tipo" required
              value={tipoReporte}
              onChange={(e) => setTipoReporte(e.target.value)}
              options={[
                { value: 'postulaciones_programa', label: 'Postulaciones por Programa SENA' },
                { value: 'empresas_vacantes', label: 'Postulaciones por empresa' },
                { value: 'vacantes', label: 'Postulaciones por vacante' }
              ]}
            />

            <Input
              label="Fecha Desde"
              type="date"
              name="fechaInicio" required max={fechaFin}
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />

            <Input
              label="Fecha Hasta"
              type="date"
              name="fechaFin" required min={fechaInicio}
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />

            <Button type="submit" variant="primary" isLoading={generando}>
              Generar informe
            </Button>
          </form>
        </div>
      </Card>

      {!reporteGenerado && <p role="status">Genera el informe para aplicar los filtros antes de descargar.</p>}
      {reporteGenerado && <>
      {/* ===== GRÁFICAS CON CHART.JS ===== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '24px',
          marginBottom: '32px',
        }}
      >
        {/* GRÁFICA DONA - Tasa de Preselección */}
        <Card>
          <div className="card-header" style={{ borderBottom: '1px solid var(--color-border-light)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
                  fontSize: '1.1rem',
                }}
              >
                📊
              </span>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-navy)', margin: 0 }}>
                  Tasa de preselección
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0 }}>
                  Postulaciones actualmente preseleccionadas
                </p>
              </div>
            </div>
          </div>
          <div className="card-body" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '280px', height: '280px' }}>
              <Doughnut data={doughnutData} options={doughnutOptions} />
              {/* Texto central */}
              <div
                style={{
                  position: 'absolute',
                  top: '45%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span
                  style={{
                    fontSize: '2.2rem',
                    fontWeight: 800,
                    color: colores.verde,
                    lineHeight: 1,
                  }}
                >
                  {tasaNum}%
                </span>
                <br />
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                  Preselección
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* GRÁFICA BARRAS - Postulaciones Gestionadas */}
        <Card>
          <div className="card-header" style={{ borderBottom: '1px solid var(--color-border-light)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)',
                  fontSize: '1.1rem',
                }}
              >
                👥
              </span>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-navy)', margin: 0 }}>
                  Postulaciones Gestionadas
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0 }}>
                  Total: {s.total_postulaciones} postulaciones del período
                </p>
              </div>
            </div>
          </div>
          <div className="card-body" style={{ padding: '24px' }}>
            <div style={{ width: '100%', height: '300px' }}>
              <Bar data={barData} options={barOptions} />
            </div>
          </div>
        </Card>

        {/* GRÁFICA LÍNEA/PUNTOS - Promedio Candidatos por Vacante */}
        <Card>
          <div className="card-header" style={{ borderBottom: '1px solid var(--color-border-light)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)',
                  fontSize: '1.1rem',
                }}
              >
                ⚡
              </span>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-navy)', margin: 0 }}>
                  Promedio de Candidatos / Vacante
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0 }}>
                  Evolución mensual del ratio candidatos por vacante
                </p>
              </div>
            </div>
          </div>
          <div className="card-body" style={{ padding: '24px' }}>
            <div style={{ width: '100%', height: '300px' }}>
              <Line data={lineData} options={lineOptions} />
            </div>
          </div>
        </Card>
      </div>

      {/* KPI Overview (tarjetas numéricas compactas) */}
      <div className="grid grid-3 gap-6 mb-8">
        <Card className="stat-card">
          <div className="stat-icon stat-icon-green">📊</div>
          <div>
            <div className="stat-value">{s.tasaPreseleccion}</div>
            <div className="stat-label">Tasa de preselección</div>
          </div>
        </Card>

        <Card className="stat-card">
          <div className="stat-icon stat-icon-blue">👥</div>
          <div>
            <div className="stat-value">{s.total_postulaciones}</div>
            <div className="stat-label">Postulaciones Gestionadas</div>
          </div>
        </Card>

        <Card className="stat-card">
          <div className="stat-icon stat-icon-purple">⚡</div>
          <div>
            <div className="stat-value">
              {s.vacantes_con_postulaciones
                ? (s.total_postulaciones / s.vacantes_con_postulaciones).toFixed(1)
                : '0.0'}
            </div>
            <div className="stat-label">Promedio de Candidatos / Vacante</div>
          </div>
        </Card>
      </div>

      </>}
      {/* Report Results Table */}
      {reporteGenerado && (
        <Card id="reporte-print-area">
          <div className="card-header flex justify-between items-center">
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-navy)' }}>
              Resultados del Periodo: {fechaInicio} al {fechaFin}
            </h3>
            <Badge variant="success">Periodo Evaluado</Badge>
          </div>
          <div className="card-body p-0">
            <div className="table-container border-0 rounded-none">
              <table className="table">
                <thead>
                  <tr>
                    <th>Grupo</th>
                    <th>Aprendices</th>
                    <th>Postulaciones Registradas</th>
                    <th>Preselección</th>
                    <th>Preselecciones</th>
                  </tr>
                </thead>
                <tbody>
                  {programas.map((prog, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 700, color: 'var(--color-navy)' }}>
                        {prog.programa || prog.nombre}
                      </td>
                      <td>{prog.cantidad || prog.total} aprendices</td>
                      <td style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                        {prog.postulaciones} postulaciones
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div className="progress-bar" style={{ width: '80px', height: '6px' }}>
                            <div className="progress-fill" style={{ width: `${prog.tasa}%` }}></div>
                          </div>
                          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{prog.tasa}%</span>
                        </div>
                      </td>
                      <td>
                        <Badge variant={prog.preselecciones > 0 ? 'success' : 'warning'}>
                          {prog.preselecciones}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}

      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          body * { visibility: hidden; }
          #reporte-print-area, #reporte-print-area * { visibility: visible; }
          #reporte-print-area { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none; border: none; }
          .page-header, .sidebar, .header { display: none !important; }
        }
      `
        }}
      />
    </div>
  );
}
