import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const TIPO_LABELS = {
  postulaciones_programa: 'Postulaciones por Programa SENA',
  empresas_vacantes: 'Postulaciones por empresa',
  vacantes: 'Postulaciones por vacante',
};

function buildRows(programas) {
  return programas.map(p => ({ ...p, aprendices: p.total, estado: p.preselecciones }));
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exporta el informe de empleabilidad en formato Excel (.xlsx) con plantilla institucional SENA.
 */
export async function exportarExcel({ programas, stats, tipoReporte, fechaInicio, fechaFin }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SkillMatch SENA';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Informe Empleabilidad', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  const fechaHoy = new Date().toISOString().slice(0, 10);
  const tipoLabel = TIPO_LABELS[tipoReporte] || 'Informe Consolidado';
  const rows = buildRows(programas);

  // Configurar anchos de columna
  sheet.columns = [
    { key: 'nombre', width: 42 },
    { key: 'aprendices', width: 22 },
    { key: 'postulaciones', width: 26 },
    { key: 'tasa', width: 22 },
    { key: 'estado', width: 22 },
  ];

  // Banner institucional (Filas 1-2)
  sheet.mergeCells('A1:E2');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'SKILLMATCH SENA — INFORME DE POSTULACIONES';
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A2E1A' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 22;
  sheet.getRow(2).height = 22;

  // Subtítulo con metadatos (Fila 3)
  sheet.mergeCells('A3:E3');
  const metaCell = sheet.getCell('A3');
  metaCell.value = `Informe: ${tipoLabel}   |   Periodo: ${fechaInicio} al ${fechaFin}   |   Generado: ${fechaHoy}`;
  metaCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF1A2E1A' } };
  metaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F7E0' } };
  metaCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(3).height = 22;

  sheet.getRow(4).height = 10;

  // Resumen KPIs (Filas 5-10)
  sheet.mergeCells('A5:E5');
  const kpiBanner = sheet.getCell('A5');
  kpiBanner.value = 'RESUMEN EJECUTIVO DE INDICADORES';
  kpiBanner.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0A2E1A' } };
  kpiBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDF5EB' } };
  kpiBanner.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(5).height = 22;

  const kpis = [
    ['Aprendices', Number(stats?.total_aprendices ?? 0), 'Con postulaciones'],
    ['Empresas', Number(stats?.total_empresas ?? 0), 'Con postulaciones'],
    ['Vacantes', Number(stats?.vacantes_con_postulaciones ?? 0), 'Con postulaciones'],
    ['Postulaciones Totales', Number(stats?.total_postulaciones ?? 0), 'Aplicaciones registradas'],
    ['Preselección', stats.tasaPreseleccion, 'Estado actual'],
  ];

  kpis.forEach(([label, val, desc], i) => {
    const r = sheet.getRow(6 + i);
    r.height = 20;
    r.getCell(1).value = label;
    r.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1A2E1A' } };
    r.getCell(2).value = val;
    r.getCell(2).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF2D8700' } };
    r.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.mergeCells(6 + i, 3, 6 + i, 5);
    r.getCell(3).value = desc;
    r.getCell(3).font = { name: 'Calibri', size: 10, color: { argb: 'FF5A7258' } };

    for (let c = 1; c <= 5; c++) {
      const cell = r.getCell(c);
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: i % 2 === 0 ? 'FFFFFFFF' : 'FFF7FBF6' },
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFD4E5D1' } },
        bottom: { style: 'thin', color: { argb: 'FFD4E5D1' } },
        left: { style: 'thin', color: { argb: 'FFD4E5D1' } },
        right: { style: 'thin', color: { argb: 'FFD4E5D1' } },
      };
    }
  });

  // Espacio antes de tabla principal
  const tableTitleRowIdx = 12;
  sheet.mergeCells(`A${tableTitleRowIdx}:E${tableTitleRowIdx}`);
  const tableBanner = sheet.getCell(`A${tableTitleRowIdx}`);
  tableBanner.value = 'DETALLE DEL PERIODO';
  tableBanner.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0A2E1A' } };
  tableBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDF5EB' } };
  tableBanner.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(tableTitleRowIdx).height = 24;

  // Encabezados de tabla
  const headerRowIdx = 13;
  const headers = [
    'Grupo',
    'Aprendices',
    'Postulaciones Registradas',
    'Preselección',
    'Preselecciones',
  ];
  const headerRow = sheet.getRow(headerRowIdx);
  headerRow.height = 26;
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF39A900' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: idx === 0 ? 'left' : 'center',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF2D8700' } },
      bottom: { style: 'medium', color: { argb: 'FF2D8700' } },
      left: { style: 'thin', color: { argb: 'FF2D8700' } },
      right: { style: 'thin', color: { argb: 'FF2D8700' } },
    };
  });

  // Filas de datos

  let totalPostulaciones = 0;

  rows.forEach((item, idx) => {

    totalPostulaciones += item.postulaciones;

    const r = sheet.getRow(headerRowIdx + 1 + idx);
    r.height = 22;

    r.getCell(1).value = item.nombre;
    r.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1A2E1A' } };
    r.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' };

    r.getCell(2).value = item.aprendices;
    r.getCell(2).numFmt = '#,##0';
    r.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };

    r.getCell(3).value = item.postulaciones;
    r.getCell(3).numFmt = '#,##0';
    r.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };

    r.getCell(4).value = item.tasa / 100;
    r.getCell(4).numFmt = '0%';
    r.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };

    const isMeta = item.estado > 0;
    r.getCell(5).value = item.estado;
    r.getCell(5).font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: isMeta ? 'FF2D8700' : 'FF92400E' },
    };
    r.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };

    const rowBg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF5F9F4';
    for (let c = 1; c <= 5; c++) {
      const cell = r.getCell(c);
      if (c === 5) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isMeta ? 'FFE6F7E0' : 'FFFFF0E5' },
        };
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFD4E5D1' } },
        bottom: { style: 'thin', color: { argb: 'FFD4E5D1' } },
        left: { style: 'thin', color: { argb: 'FFD4E5D1' } },
        right: { style: 'thin', color: { argb: 'FFD4E5D1' } },
      };
    }
  });

  // Fila de Totales
  const totalRowIdx = headerRowIdx + 1 + rows.length;
  const totalRow = sheet.getRow(totalRowIdx);
  totalRow.height = 24;
  totalRow.getCell(1).value = 'TOTAL CONSOLIDADO';
  totalRow.getCell(2).value = stats.total_aprendices;
  totalRow.getCell(2).numFmt = '#,##0';
  totalRow.getCell(3).value = totalPostulaciones;
  totalRow.getCell(3).numFmt = '#,##0';
  totalRow.getCell(4).value = parseFloat(stats.tasaPreseleccion) / 100;
  totalRow.getCell(4).numFmt = '0%';
  totalRow.getCell(5).value = rows.reduce((n, r) => n + r.preselecciones, 0);

  for (let c = 1; c <= 5; c++) {
    const cell = totalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0A2E1A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F7E0' } };
    cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'center' };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF39A900' } },
      bottom: { style: 'medium', color: { argb: 'FF39A900' } },
      left: { style: 'thin', color: { argb: 'FFD4E5D1' } },
      right: { style: 'thin', color: { argb: 'FFD4E5D1' } },
    };
  }

  sheet.autoFilter = `A${headerRowIdx}:E${totalRowIdx - 1}`;

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, `reporte_empleabilidad_${fechaHoy}.xlsx`);
}

/**
 * Genera y descarga directamente el informe de empleabilidad en formato PDF.
 */
export function exportarPDF({ programas, stats, tipoReporte, fechaInicio, fechaFin }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const fechaHoy = new Date().toISOString().slice(0, 10);
  const tipoLabel = TIPO_LABELS[tipoReporte] || 'Informe Consolidado';
  const rows = buildRows(programas);

  // Encabezado institucional
  doc.setFillColor(10, 46, 26); // #0A2E1A
  doc.rect(0, 0, 210, 34, 'F');
  doc.setFillColor(57, 169, 0); // #39A900
  doc.rect(0, 34, 210, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('SkillMatch SENA', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Informe de Métricas e Indicadores de Empleabilidad', 14, 23);

  doc.setFontSize(9);
  doc.text(`Periodo: ${fechaInicio} al ${fechaFin}`, 196, 15, { align: 'right' });
  doc.text(`Generado: ${fechaHoy}`, 196, 22, { align: 'right' });

  // Subtítulo del tipo de informe
  doc.setTextColor(26, 46, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Tipo de informe: ${tipoLabel}`, 14, 46);

  // Tarjetas KPI
  const kpiCards = [
    { label: 'Aprendices', value: String(stats?.total_aprendices ?? 0) },
    { label: 'Empresas', value: String(stats?.total_empresas ?? 0) },
    { label: 'Postulaciones', value: String(stats?.total_postulaciones ?? 0) },
    { label: 'Preselección', value: String(stats.tasaPreseleccion) },
  ];

  const cardWidth = 43;
  const gap = 3.3;
  kpiCards.forEach((kpi, idx) => {
    const x = 14 + idx * (cardWidth + gap);
    const y = 52;
    doc.setFillColor(245, 249, 244);
    doc.setDrawColor(212, 229, 209);
    doc.roundedRect(x, y, cardWidth, 20, 2.5, 2.5, 'FD');

    doc.setTextColor(90, 114, 88);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(kpi.label, x + cardWidth / 2, y + 7, { align: 'center' });

    doc.setTextColor(45, 135, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(kpi.value, x + cardWidth / 2, y + 15.5, { align: 'center' });
  });

  // Tabla de resultados
  const tableBody = rows.map((r) => [
    r.nombre,
    `${r.aprendices} aprendices`,
    `${r.postulaciones} postulaciones`,
    `${r.tasa}%`,
    r.estado,
  ]);

  autoTable(doc, {
    startY: 80,
    head: [[
      'Grupo',
      'Aprendices',
      'Postulaciones',
      'Preselección',
      'Preselecciones',
    ]],
    body: tableBody,
    theme: 'grid',
    headStyles: {
      fillColor: [57, 169, 0],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'left', fontStyle: 'bold', textColor: [26, 46, 26] },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'center', fontStyle: 'bold' },
      4: { halign: 'center', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [245, 249, 244],
    },
    styles: {
      fontSize: 9,
      cellPadding: 4,
      lineColor: [212, 229, 209],
      lineWidth: 0.25,
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 4) {
        const isMeta = Number(data.cell.raw) > 0;
        data.cell.styles.textColor = isMeta ? [45, 135, 0] : [146, 64, 14];
        data.cell.styles.fillColor = isMeta ? [230, 247, 224] : [255, 240, 229];
      }
    },
  });

  // Pie de página
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 120);
    doc.text(
      'SkillMatch SENA — Plataforma de Gestión de Empleo',
      14,
      doc.internal.pageSize.height - 10
    );
    doc.text(
      `Página ${i} de ${pageCount}`,
      196,
      doc.internal.pageSize.height - 10,
      { align: 'right' }
    );
  }

  doc.save(`reporte_empleabilidad_${fechaHoy}.pdf`);
}

// Ambas descargas usan los mismos datos guardados en la hoja de vida.
export async function exportarHojaVida(data, formato) {
  const unir = (...values) => values.filter(Boolean).join(' · ');
  const fecha = value => value?.slice(0, 10);
  const periodo = item => [fecha(item.fecha_inicio),
    item.en_curso || item.actualmente_trabaja || item.actualmente_cursando
      ? 'Actualidad' : fecha(item.fecha_fin)].filter(Boolean).join(' - ');
  const nombre = [data.nombre, data.apellido].filter(Boolean).join(' ');
  const filas = [
    ['Contacto', unir(data.correo || data.email, data.telefono, data.ciudad)],
    ['Programa', data.programa || data.programa_formacion],
    ['Perfil profesional', data.perfil_profesional],
    ['Objetivo', data.objetivo_profesional],
    ['Disponibilidad', unir(data.disponibilidad, data.modalidad_preferida)],
    ...(data.formacion || []).map(f => ['Formación', unir(f.titulo || f.programa, f.institucion, periodo(f), f.descripcion)]),
    ...(data.experiencias || []).map(e => ['Experiencia', unir(e.cargo, e.empresa, periodo(e), e.descripcion)]),
    ...(data.certificaciones || []).map(c => ['Certificación', unir(c.nombre, c.entidad_emisora, fecha(c.fecha_obtencion), c.url_certificado)]),
    ...(data.habilidades || []).map(h => ['Habilidad', unir(h.nombre, h.nivel)]),
  ].filter(([, detalle]) => detalle);
  const archivo = 'Hoja_de_vida_' + nombre.replace(/[^\p{L}\d]+/gu, '_');

  if (formato === 'pdf') {
    const area = document.getElementById('cv-print-area');
    if (!area) throw new Error('Vista de la hoja de vida no disponible');
    return descargarVistaPDF(area, archivo);
  }

  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet('Hoja de vida', { views: [{ state: 'frozen', ySplit: 2 }] });
  hoja.columns = [{ width: 26 }, { width: 78 }];
  hoja.addRow(['Hoja de vida · ' + nombre]);
  hoja.mergeCells('A1:B1');
  hoja.addRow(['Sección', 'Detalle']);
  hoja.addRows(filas);
  hoja.eachRow((fila, i) => {
    fila.height = i <= 2 ? 30 : Math.min(409, 20 * Math.ceil(String(fila.getCell(2).value).length / 64) + 12);
    fila.eachCell((celda, j) => {
      celda.alignment = { vertical: 'middle', wrapText: true, indent: 1 };
      celda.font = { bold: i <= 2 || j === 1, size: i === 1 ? 15 : 11,
        color: { argb: i <= 2 ? 'FFFFFFFF' : 'FF122E44' } };
      celda.fill = { type: 'pattern', pattern: 'solid', fgColor: {
        argb: i === 1 ? 'FF122E44' : i === 2 ? 'FF007041' : i % 2 ? 'FFF0F7F4' : 'FFFFFFFF',
      } };
    });
  });
  triggerBlobDownload(new Blob([await libro.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }), archivo + '.xlsx');
}

// Conserva las medidas, el tema y la tipografía de la vista curricular.
async function descargarVistaPDF(area, archivo) {
  const { default: html2canvas } = await import('html2canvas');
  await document.fonts.ready;
  await Promise.all([...area.querySelectorAll('img')].map(img => img.decode().catch(() => {})));
  const bounds = area.getBoundingClientRect();
  const scale = Math.min(2, 15000 / bounds.height);
  const canvas = await html2canvas(area, {
    scale, useCORS: true, logging: false,
    backgroundColor: getComputedStyle(area).backgroundColor,
  });
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const ancho = 194;
  const alto = Math.floor(canvas.width * 281 / ancho);
  // Evitar saltos sobre títulos, registros y líneas de párrafo.
  const bloques = [];
  const registrar = rect => {
    if (rect.height * scale < alto * 0.9) bloques.push([
      Math.floor((rect.top - bounds.top) * scale),
      Math.ceil((rect.bottom - bounds.top) * scale),
    ]);
  };
  area.querySelectorAll(':scope > div, h3, h4, [data-cv-item]').forEach(el => registrar(el.getBoundingClientRect()));
  const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    for (const rect of range.getClientRects()) registrar(rect);
  }
  const pagina = document.createElement('canvas');
  pagina.width = canvas.width;
  for (let inicio = 0; inicio < canvas.height;) {
    let fin = Math.min(canvas.height, inicio + alto);
    if (fin < canvas.height) {
      for (const [top, bottom] of bloques.sort((a, b) => b[0] - a[0])) {
        if (top < fin && bottom > fin && top > inicio + alto * 0.25) fin = top;
      }
    }
    pagina.height = fin - inicio;
    pagina.getContext('2d').drawImage(canvas, 0, -inicio);
    if (inicio) pdf.addPage();
    pdf.addImage(pagina, 'PNG', 8, 8, ancho, pagina.height * ancho / pagina.width);
    inicio = fin;
  }
  pdf.save(archivo + '.pdf');
}

export async function exportarAPE({ titulo, columnas, filas, formato, fecha }) {
  const encabezado = 'SENA APE · ' + titulo + ' · ' + fecha;
  const archivo = 'APE_' + titulo + '_' + fecha;
  if (formato === 'pdf') {
    const pdf = new jsPDF({ orientation: 'landscape' });
    pdf.setFontSize(15).setTextColor(15, 69, 50).text(encabezado, 14, 16);
    autoTable(pdf, { startY: 23, head: [columnas], body: filas,
      headStyles: { fillColor: [20, 100, 65] }, styles: { cellPadding: 3, fontSize: 9 },
      rowPageBreak: 'avoid' });
    pdf.save(archivo + '.pdf');
    return;
  }
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet(titulo, { views: [{ state: 'frozen', ySplit: 2 }] });
  hoja.addRow([encabezado]);
  hoja.mergeCells(1, 1, 1, columnas.length);
  hoja.addRow(columnas);
  hoja.addRows(filas);
  hoja.columns.forEach((col, i) => {
    col.width = filas.reduce((n, row) => Math.min(60, Math.max(n, String(row[i]).length + 4)), 23);
    col.alignment = { wrapText: true, vertical: 'middle' };
  });
  for (const index of [1, 2]) {
    const row = hoja.getRow(index);
    row.height = 25;
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: index === 1 ? 'FF103C30' : 'FF146441' } };
  }
  hoja.autoFilter = { from: { row: 2, column: 1 }, to: { row: filas.length + 2, column: columnas.length } };
  triggerBlobDownload(new Blob([await libro.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }), archivo + '.xlsx');
}
