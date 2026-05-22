// Utilidades compartidas para el manejo de dimensiones
import dimensionsConfig from '../config/dimensions.json'

/**
 * Carga la configuración de dimensiones desde localStorage o archivo JSON
 * @returns {Object} Configuración completa de dimensiones
 */
export const loadDimensionsConfig = () => {
  try {
    const stored = localStorage.getItem('dimensionWeights')
    if (stored) {
      const parsed = JSON.parse(stored)
      // Validar que la estructura sea correcta Y que los valores sean los esperados
      if (parsed.dimensions && 
          parsed.dimensions.continuidad && 
          parsed.dimensions.gestion) {
        
        // Verificar si los valores por defecto han cambiado - forzar corrección si es necesario
        const continuidad = parsed.dimensions.continuidad.weight
        const gestion = parsed.dimensions.gestion.weight
        
        // Si encontramos valores incorretos (como 65/35), usar los valores por defecto
        if ((continuidad === 65 && gestion === 35) || 
            continuidad !== 70 || 
            gestion !== 30) {
          console.warn('Dimensions Utils: Valores incorrectos detectados en localStorage:', parsed)
          console.log('Dimensions Utils: Forzando valores por defecto (70/30)')
          return dimensionsConfig
        }
        
        console.log('Dimensions Utils: Cargando desde localStorage:', parsed)
        return parsed
      }
    }
  } catch (error) {
    console.warn('Error loading dimensions from localStorage, using JSON defaults:', error)
  }
  
  console.log('Dimensions Utils: Cargando configuración por defecto desde JSON:', dimensionsConfig)
  return dimensionsConfig
}

/**
 * Guarda la configuración de dimensiones en localStorage
 * @param {Object} config - Configuración completa de dimensiones
 * @returns {boolean} True si se guardó exitosamente
 */
export const saveDimensionsConfig = (config) => {
  try {
    const configToSave = {
      ...config,
      lastUpdated: new Date().toISOString()
    }
    localStorage.setItem('dimensionWeights', JSON.stringify(configToSave))
    console.log('Dimensions Utils: Configuración guardada en localStorage:', configToSave)
    return true
  } catch (error) {
    console.error('Error saving dimensions to localStorage:', error)
    return false
  }
}

/**
 * Obtiene solo los pesos de las dimensiones
 * @returns {Object} Objeto con pesos de dimensiones
 */
export const getDimensionWeights = () => {
  const config = loadDimensionsConfig()
  return {
    continuidad: config.dimensions.continuidad.weight,
    gestion: config.dimensions.gestion.weight
  }
}

/**
 * Obtiene solo los nombres de las dimensiones
 * @returns {Object} Objeto con nombres de dimensiones
 */
export const getDimensionNames = () => {
  const config = loadDimensionsConfig()
  return {
    continuidad: config.dimensions.continuidad.name,
    gestion: config.dimensions.gestion.name
  }
}

/**
 * Valida que los pesos de las dimensiones sumen 100%
 * @param {Object} dimensions - Objeto de dimensiones
 * @returns {Object} Resultado de la validación
 */
export const validateDimensionWeights = (dimensions) => {
  const totalWeight = dimensions.continuidad.weight + dimensions.gestion.weight
  const isValid = totalWeight === 100
  
  return {
    isValid,
    totalWeight,
    errors: isValid ? [] : [`Los pesos de las dimensiones deben sumar 100% (actual: ${totalWeight}%)`]
  }
}
