import ExcelJS from 'exceljs'
import { formatProjectsForExport, calculateProjectScore } from './calculations'

/**
 * Exporta los proyectos a un archivo Excel con formato profesional
 * @param {Array} projects - Lista de proyectos
 * @param {Object} categories - Configuración de categorías
 * @param {string} filename - Nombre del archivo (opcional)
 */
export async function exportProjectsToExcel(projects, categories, filename = 'Evaluacion_Proyectos_Dimensiones.xlsx') {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Evaluación de Proyectos');

    // Definir columnas
    sheet.columns = [
      { header: 'Nombre', key: 'nombre', width: 30 },
      { header: 'Descripción', key: 'descripcion', width: 40 },
      { header: 'Descripción2', key: 'descripcionAdicional', width: 30 },
      { header: 'Clasificación', key: 'clasificacion', width: 18 },
      { header: 'Año', key: 'año', width: 8 },
  { header: 'Origen del Capital', key: 'origenCapital', width: 18 },
      { header: 'Moneda', key: 'moneda', width: 10 },
      { header: 'Monto', key: 'monto', width: 15, style: { numFmt: '#,##0.00' } },
      { header: 'Presupuesto Asignado', key: 'presupuestoAsignado', width: 18, style: { numFmt: '#,##0.00' } },
      { header: 'Presupuesto Requerido', key: 'presupuestoRequerido', width: 18, style: { numFmt: '#,##0.00' } },
      { header: 'Puntaje Total (%)', key: 'puntajeTotal', width: 15 },
      { header: 'Continuidad Operativa (70%)', key: 'continuidad', width: 20 },
      { header: 'Gestión de Riesgo (30%)', key: 'gestion', width: 18 },
      { header: 'Clasificación Final', key: 'clasificacionFinal', width: 22 },
      { header: 'Fecha Creación', key: 'createdAt', width: 20 },
      { header: 'Última Actualización', key: 'updatedAt', width: 20 },
    ];

    // Encabezado con color
    sheet.getRow(1).eachCell(cell => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '366092' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin', color: { argb: '000000' } },
        left: { style: 'thin', color: { argb: '000000' } },
        bottom: { style: 'thin', color: { argb: '000000' } },
        right: { style: 'thin', color: { argb: '000000' } },
      };
    });

    // Agregar filas de proyectos
    projects.forEach((project, idx) => {
      const scores = categories ? calculateProjectScore(project.evaluations, categories) : {};
      const row = sheet.addRow({
        nombre: project.nombre,
        descripcion: project.descripcion,
        descripcionAdicional: project.descripcionAdicional,
        clasificacion: project.clasificacion,
        año: project.año,
  origenCapital: project.origenCapital === 'Propio' ? 'SICORP' : project.origenCapital,
        moneda: project.moneda,
        monto: project.monto,
        presupuestoAsignado: project.presupuestoAsignado,
        presupuestoRequerido: project.presupuestoRequerido,
        puntajeTotal: scores.total,
        continuidad: scores.continuidad,
        gestion: scores.gestion,
        clasificacionFinal: scores.classification,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        tipo: project.tipo || 'N/A',
      });
      // Filas alternas con color
      if (idx % 2 === 0) {
        row.eachCell(cell => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F3F6FB' } };
        });
      }
      // Colorear clasificación final
      const classifCell = row.getCell('clasificacionFinal');
      if (classifCell.value === 'Cumple en forma y fondo') {
        classifCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'D4EDDA' } };
      } else if (classifCell.value === 'Requiere mejoras') {
        classifCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3CD' } };
      } else if (classifCell.value === 'No cumple condiciones mínimas') {
        classifCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8D7DA' } };
      }
      // Bordes para todas las celdas
      row.eachCell(cell => {
        cell.border = {
          top: { style: 'thin', color: { argb: '000000' } },
          left: { style: 'thin', color: { argb: '000000' } },
          bottom: { style: 'thin', color: { argb: '000000' } },
          right: { style: 'thin', color: { argb: '000000' } },
        };
      });
    });

    // Ajustar altura de filas
    sheet.eachRow(row => { row.height = 22; });

    // --- Hoja de Resumen ---
    const resumenSheet = workbook.addWorksheet('Resumen');
    resumenSheet.columns = [
      { header: 'Métrica', key: 'metrica', width: 32 },
      { header: 'Valor', key: 'valor', width: 18 },
      { header: 'Porcentaje', key: 'porcentaje', width: 18 },
    ];
    // Encabezado con color
    resumenSheet.getRow(1).eachCell(cell => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '366092' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin', color: { argb: '000000' } },
        left: { style: 'thin', color: { argb: '000000' } },
        bottom: { style: 'thin', color: { argb: '000000' } },
        right: { style: 'thin', color: { argb: '000000' } },
      };
    });
    // Calcular datos
    const totalProjects = projects.length;
    const totalAmount = projects.reduce((sum, project) => sum + (project.monto || 0), 0);
    const totalPresupuestoAsignado = projects.reduce((sum, project) => sum + (project.presupuestoAsignado || 0), 0);
    const totalPresupuestoRequerido = projects.reduce((sum, project) => sum + (project.presupuestoRequerido || 0), 0);
    // Clasificaciones
    const classifStats = projects.reduce((acc, project) => {
      const scores = categories ? calculateProjectScore(project.evaluations, categories) : {};
      acc[scores.classification] = (acc[scores.classification] || 0) + 1;
      return acc;
    }, {});
    // Promedios
    const avgScores = projects.reduce((acc, project) => {
      const scores = categories ? calculateProjectScore(project.evaluations, categories) : {};
      acc.total += scores.total || 0;
      acc.continuidad += scores.continuidad || 0;
      acc.gestion += scores.gestion || 0;
      return acc;
    }, { total: 0, continuidad: 0, gestion: 0 });
    if (totalProjects > 0) {
      avgScores.total /= totalProjects;
      avgScores.continuidad /= totalProjects;
      avgScores.gestion /= totalProjects;
    }
    // Agregar filas
    const resumenRows = [
      { metrica: 'ESTADÍSTICAS GENERALES', valor: '', porcentaje: '' },
      { metrica: 'Total de Proyectos', valor: totalProjects, porcentaje: '' },
      { metrica: 'Monto Total', valor: totalAmount, porcentaje: '' },
      { metrica: 'Presupuesto Asignado Total', valor: totalPresupuestoAsignado, porcentaje: '' },
      { metrica: 'Presupuesto Requerido Total', valor: totalPresupuestoRequerido, porcentaje: '' },
      { metrica: '', valor: '', porcentaje: '' },
      { metrica: 'PUNTAJES PROMEDIO', valor: '', porcentaje: '' },
      { metrica: 'Puntaje Total', valor: avgScores.total.toFixed(2), porcentaje: avgScores.total.toFixed(1) + '%' },
      { metrica: 'Continuidad Operativa', valor: avgScores.continuidad.toFixed(2), porcentaje: avgScores.continuidad.toFixed(1) + '%' },
      { metrica: 'Gestión de Riesgo', valor: avgScores.gestion.toFixed(2), porcentaje: avgScores.gestion.toFixed(1) + '%' },
      { metrica: '', valor: '', porcentaje: '' },
      { metrica: 'DISTRIBUCIÓN POR CLASIFICACIÓN', valor: '', porcentaje: '' },
      { metrica: 'Cumple en forma y fondo', valor: classifStats['Cumple en forma y fondo'] || 0, porcentaje: totalProjects > 0 ? (((classifStats['Cumple en forma y fondo'] || 0) / totalProjects) * 100).toFixed(1) + '%' : '0%' },
      { metrica: 'Requiere mejoras', valor: classifStats['Requiere mejoras'] || 0, porcentaje: totalProjects > 0 ? (((classifStats['Requiere mejoras'] || 0) / totalProjects) * 100).toFixed(1) + '%' : '0%' },
      { metrica: 'No cumple condiciones mínimas', valor: classifStats['No cumple condiciones mínimas'] || 0, porcentaje: totalProjects > 0 ? (((classifStats['No cumple condiciones mínimas'] || 0) / totalProjects) * 100).toFixed(1) + '%' : '0%' },
    ];
    resumenRows.forEach((row, idx) => {
      const r = resumenSheet.addRow(row);
      // Títulos de sección con fondo
      if (row.metrica && row.valor === '' && row.porcentaje === '') {
        r.eachCell(cell => {
          cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '4472C4' } };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        });
      } else if (idx % 2 === 0) {
        r.eachCell(cell => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F3F6FB' } };
        });
      }
      r.eachCell(cell => {
        cell.border = {
          top: { style: 'thin', color: { argb: '000000' } },
          left: { style: 'thin', color: { argb: '000000' } },
          bottom: { style: 'thin', color: { argb: '000000' } },
          right: { style: 'thin', color: { argb: '000000' } },
        };
      });
    });

    // Descargar archivo
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    return { success: true, filename };
  } catch (error) {
    console.error('Error al exportar a Excel:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Crea los datos para la hoja de resumen
 * @param {Array} projects - Lista de proyectos
 * @param {Object} categories - Configuración de categorías
 * @returns {Array} Datos formateados para la hoja de resumen
 */
function createSummarySheet(projects, categories) {
  const totalProjects = projects.length
  const totalAmount = projects.reduce((sum, project) => sum + (project.monto || 0), 0)
  const totalPresupuestoAsignado = projects.reduce((sum, project) => sum + (project.presupuestoAsignado || 0), 0)
  const totalPresupuestoRequerido = projects.reduce((sum, project) => sum + (project.presupuestoRequerido || 0), 0)
  
  // Calcular estadísticas de clasificación
  const classifications = projects.reduce((acc, project) => {
    const scores = calculateProjectScore(project.evaluations, categories)
    acc[scores.classification] = (acc[scores.classification] || 0) + 1
    return acc
  }, {})

  // Calcular promedios de puntajes
  const avgScores = projects.reduce((acc, project) => {
    const scores = calculateProjectScore(project.evaluations, categories)
    acc.total += scores.total
    acc.continuidad += scores.continuidad
    acc.gestion += scores.gestion
    return acc
  }, { total: 0, continuidad: 0, gestion: 0 })

  if (totalProjects > 0) {
    avgScores.total /= totalProjects
    avgScores.continuidad /= totalProjects
    avgScores.gestion /= totalProjects
  }

  return [
    { Métrica: "ESTADÍSTICAS GENERALES", Valor: "", Porcentaje: "" },
    { Métrica: "Total de Proyectos", Valor: totalProjects, Porcentaje: "" },
    { Métrica: "Monto Total", Valor: totalAmount, Porcentaje: "" },
    { Métrica: "Presupuesto Asignado Total", Valor: totalPresupuestoAsignado, Porcentaje: "" },
    { Métrica: "Presupuesto Requerido Total", Valor: totalPresupuestoRequerido, Porcentaje: "" },
    { Métrica: "", Valor: "", Porcentaje: "" },
    { Métrica: "PUNTAJES PROMEDIO", Valor: "", Porcentaje: "" },
    { Métrica: "Puntaje Total", Valor: avgScores.total.toFixed(2), Porcentaje: avgScores.total.toFixed(1) + "%" },
    { Métrica: "Continuidad Operativa", Valor: avgScores.continuidad.toFixed(2), Porcentaje: avgScores.continuidad.toFixed(1) + "%" },
    { Métrica: "Gestión de Riesgo", Valor: avgScores.gestion.toFixed(2), Porcentaje: avgScores.gestion.toFixed(1) + "%" },
    { Métrica: "", Valor: "", Porcentaje: "" },
    { Métrica: "DISTRIBUCIÓN POR CLASIFICACIÓN", Valor: "", Porcentaje: "" },
    { Métrica: "Cumple en forma y fondo", Valor: classifications["Cumple en forma y fondo"] || 0, Porcentaje: totalProjects > 0 ? (((classifications["Cumple en forma y fondo"] || 0) / totalProjects) * 100).toFixed(1) + "%" : "0%" },
    { Métrica: "Requiere mejoras", Valor: classifications["Requiere mejoras"] || 0, Porcentaje: totalProjects > 0 ? (((classifications["Requiere mejoras"] || 0) / totalProjects) * 100).toFixed(1) + "%" : "0%" },
    { Métrica: "No cumple condiciones mínimas", Valor: classifications["No cumple condiciones mínimas"] || 0, Porcentaje: totalProjects > 0 ? (((classifications["No cumple condiciones mínimas"] || 0) / totalProjects) * 100).toFixed(1) + "%" : "0%" }
  ]
}

/**
 * Crea los datos para la hoja de configuración de categorías
 * @param {Object} categories - Configuración de categorías
 * @returns {Array} Datos formateados para la hoja de configuración
 */
function createCategoriesSheet(categories) {
  const data = [
    { Categoría: "CONTINUIDAD OPERATIVA (70%)", Peso: "", Dimensión: "", "Contribución Final": "" }
  ]

  // Agregar categorías de continuidad operativa
  Object.entries(categories)
    .filter(([key, category]) => category.dimension === 'continuidad')
    .forEach(([key, category]) => {
      data.push({
        Categoría: category.name,
        Peso: category.weight + "%",
        Dimensión: "Continuidad Operativa",
        "Contribución Final": ((category.weight / 100) * 70).toFixed(1) + "%"
      })
    })

  data.push({ Categoría: "", Peso: "", Dimensión: "", "Contribución Final": "" })
  data.push({ Categoría: "GESTIÓN DE RIESGO (30%)", Peso: "", Dimensión: "", "Contribución Final": "" })

  // Agregar categorías de gestión de riesgo
  Object.entries(categories)
    .filter(([key, category]) => category.dimension === 'gestion')
    .forEach(([key, category]) => {
      data.push({
        Categoría: category.name,
        Peso: category.weight + "%",
        Dimensión: "Gestión de Riesgo",
        "Contribución Final": ((category.weight / 100) * 30).toFixed(1) + "%"
      })
    })

  return data
}

