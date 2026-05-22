// Importar utilidades de dimensiones
import { getDimensionWeights as getWeights, getDimensionNames as getNames } from './dimensionUtils.js'

/**
 * Calcula el puntaje de un proyecto basado en las evaluaciones y categorías
 * @param {Object} evaluations - Evaluaciones binarias (0 o 1) por categoría
 * @param {Object} categories - Configuración de categorías con pesos
 * @param {Object} dimensionWeights - Pesos de las dimensiones (opcional, se obtiene automáticamente si no se proporciona)
 * @returns {Object} Objeto con puntajes calculados
 */
export function calculateProjectScore(evaluations, categories, dimensionWeights = null) {
  if (!evaluations || !categories) {
    return {
      total: 0,
      continuidad: 0,
      gestion: 0,
      classification: 'Requiere mejoras'
    }
  }

  // Obtener pesos de dimensiones (usar los proporcionados o cargar dinámicamente)
  const weights = dimensionWeights || getWeights()
  

  // Calcular puntajes por dimensión
  const continuityScore = calculateDimensionScore(evaluations, categories, 'continuidad')
  const managementScore = calculateDimensionScore(evaluations, categories, 'gestion')

  // Calcular puntaje total ponderado
  const totalScore = (
    (continuityScore * weights.continuidad / 100) +
    (managementScore * weights.gestion / 100)
  )

  return {
    total: Math.round(totalScore * 100) / 100,
    continuidad: Math.round(continuityScore * 100) / 100,
    gestion: Math.round(managementScore * 100) / 100,
    classification: getClassification(totalScore)
  }
}

/**
 * Calcula el puntaje de una dimensión específica
 * @param {Object} evaluations - Evaluaciones binarias
 * @param {Object} categories - Configuración de categorías
 * @param {string} dimension - Dimensión a calcular ('continuidad' o 'gestion')
 * @returns {number} Puntaje de la dimensión (0-100)
 */
function calculateDimensionScore(evaluations, categories, dimension) {
  const dimensionCategories = Object.entries(categories).filter(
    ([key, category]) => category.dimension === dimension
  )

  if (dimensionCategories.length === 0) return 0

  let totalWeightedScore = 0
  let totalWeight = 0

  dimensionCategories.forEach(([key, category]) => {
    const evaluation = evaluations[key] || 0
    const weight = category.weight || 0
    
    totalWeightedScore += evaluation * weight
    totalWeight += weight
  })

  return totalWeight > 0 ? (totalWeightedScore / totalWeight) * 100 : 0
}

/**
 * Obtiene la clasificación basada en el puntaje total
 * @param {number} score - Puntaje total (0-100)
 * @returns {string} Clasificación del proyecto
 */
export function getClassification(score) {
  if (score > 72) {
  return 'Cumple'
  } else if (score >= 52) {
  return 'Cumple Parcial'
  } else {
    return 'Requiere mejoras'
  }
}

/**
 * Obtiene el color de la clasificación para la UI
 * @param {string} classification - Clasificación del proyecto
 * @returns {string} Clase CSS para el color
 */
export function getClassificationColor(classification) {
  switch (classification) {
  case 'Cumple':
  case 'Cumple en forma y fondo': // compatibilidad con valores antiguos
      return 'text-green-600 bg-green-50 border-green-200'
  case 'Cumple Parcial':
  case 'Cumple condiciones mínimas': // compatibilidad con valores antiguos
      return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    case 'Requiere mejoras':
      return 'text-red-600 bg-red-50 border-red-200'
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200'
  }
}

/**
 * Valida que los pesos de las categorías sumen 100% por dimensión
 * @param {Object} categories - Configuración de categorías
 * @returns {Object} Resultado de la validación
 */
export function validateCategoryWeights(categories) {
  const continuityTotal = Object.values(categories)
    .filter(cat => cat.dimension === 'continuidad')
    .reduce((sum, cat) => sum + (cat.weight || 0), 0)

  const managementTotal = Object.values(categories)
    .filter(cat => cat.dimension === 'gestion')
    .reduce((sum, cat) => sum + (cat.weight || 0), 0)

  return {
    isValid: continuityTotal === 100 && managementTotal === 100,
    continuityTotal,
    managementTotal,
    errors: [
      ...(continuityTotal !== 100 ? [`Continuidad Operativa: ${continuityTotal}% (debe ser 100%)`] : []),
      ...(managementTotal !== 100 ? [`Gestión de Riesgo: ${managementTotal}% (debe ser 100%)`] : [])
    ]
  }
}

/**
 * Obtiene los nombres de las dimensiones desde localStorage o valores por defecto
 * @returns {Object} Objeto con nombres de dimensiones
 */
const getDimensionNames = () => {
  return getNames()
}

/**
 * Exporta los datos de proyectos para Excel
 * @param {Array} projects - Lista de proyectos
 * @param {Object} categories - Configuración de categorías
 * @returns {Array} Datos formateados para exportación
 */
export function formatProjectsForExport(projects, categories) {
  // Obtener pesos y nombres dinámicos usando las utilidades compartidas
  const weights = getWeights()
  const names = getNames()
  
  
  return projects.map(project => {
    const scores = calculateProjectScore(project.evaluations, categories)
    
    return {
      'Nombre del Proyecto': project.nombre || '',
      'Descripción': project.descripcion || '',
      'Clasificación': project.clasificacion || '',
      'Año': project.año || '',
  'Origen del Capital': project.origenCapital === 'Propio' ? 'SICORP' : (project.origenCapital || ''),
      'Moneda': project.moneda || 'USD',
      'Monto': project.monto || 0,
      'Presupuesto Asignado': project.presupuestoAsignado || 0,
      'Presupuesto Requerido': project.presupuestoRequerido || 0,
      'Puntaje Total (%)': scores.total,
      [`${names.continuidad} (${weights.continuidad}%)`]: scores.continuidad,
      [`${names.gestion} (${weights.gestion}%)`]: scores.gestion,
      'Clasificación Final': scores.classification,
      'Fecha Creación': project.createdAt ? new Date(project.createdAt).toLocaleDateString() : '',
      'Última Actualización': project.updatedAt ? new Date(project.updatedAt).toLocaleDateString() : ''
    }
  })
}

