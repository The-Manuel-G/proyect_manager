import { useState, useEffect } from 'react'
import { 
  loadDimensionsConfig, 
  saveDimensionsConfig, 
  validateDimensionWeights as validateWeights 
} from '../lib/dimensionUtils.js'
import dimensionsConfig from '../config/dimensions.json'

// Función para validar que los pesos sumen 100%
const validateDimensionWeights = (dimensions) => {
  return validateWeights(dimensions)
}

export const useDimensions = () => {
  const [config, setConfig] = useState(() => loadDimensionsConfig())
  const [validation, setValidation] = useState({ isValid: true, errors: [] })
  const [hasChanges, setHasChanges] = useState(false)
  const [originalConfig, setOriginalConfig] = useState(() => loadDimensionsConfig())

  // Validar automáticamente cuando cambien las dimensiones
  useEffect(() => {
    const newValidation = validateDimensionWeights(config.dimensions)
    setValidation(newValidation)
    
    // Detectar cambios comparando con la configuración original
    const configHasChanged = JSON.stringify(config) !== JSON.stringify(originalConfig)
    setHasChanges(configHasChanged)
    
    console.log('Estado del hook:', {
      hasChanges: configHasChanged,
      isValid: newValidation.isValid,
      continuidad: config.dimensions.continuidad.weight,
      gestion: config.dimensions.gestion.weight
    })
  }, [config, originalConfig])

  // Función para actualizar el peso de una dimensión
  const updateDimensionWeight = (dimensionKey, weight) => {
    const numericWeight = Math.max(0, Math.min(100, parseFloat(weight) || 0))
    const otherKey = dimensionKey === 'continuidad' ? 'gestion' : 'continuidad'
    const otherWeight = 100 - numericWeight

    console.log(`Actualizando ${dimensionKey}: ${numericWeight}%, ${otherKey}: ${otherWeight}%`)

    setConfig(prev => ({
      ...prev,
      dimensions: {
        ...prev.dimensions,
        [dimensionKey]: {
          ...prev.dimensions[dimensionKey],
          weight: numericWeight
        },
        [otherKey]: {
          ...prev.dimensions[otherKey],
          weight: otherWeight
        }
      }
    }))
  }

  // Función para actualizar el nombre de una dimensión
  const updateDimensionName = (dimensionKey, name) => {
    setConfig(prev => ({
      ...prev,
      dimensions: {
        ...prev.dimensions,
        [dimensionKey]: {
          ...prev.dimensions[dimensionKey],
          name: name.trim()
        }
      }
    }))
  }

  // Función para guardar los cambios
  const saveDimensionChanges = () => {
    if (validation.isValid) {
      const success = saveDimensionsConfig(config)
      if (success) {
        setOriginalConfig(config) // Actualizar la configuración original
        setHasChanges(false)
        console.log('Hook: Dimensiones guardadas exitosamente:', config)
      }
      return success
    }
    console.log('Hook: No se puede guardar - validación falló')
    return false
  }

  // Función para resetear a valores por defecto
  const resetToDefaults = () => {
    console.log('Reseteando a valores por defecto')
    setConfig(dimensionsConfig)
    setHasChanges(true) // Marcar como que hay cambios
  }

  // Función para resetear cambios sin guardar
  const resetChanges = () => {
    console.log('Cancelando cambios')
    setConfig(originalConfig)
    setHasChanges(false)
  }

  // Función para exportar configuración
  const exportConfig = () => {
    const configToExport = {
      ...config,
      lastUpdated: new Date().toISOString()
    }
    
    const dataStr = JSON.stringify(configToExport, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = 'dimensions-config.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Función para importar configuración
  const importConfig = async (file) => {
    try {
      const reader = new FileReader()
      const importedConfig = await new Promise((resolve, reject) => {
        reader.onload = (e) => {
          try {
            const config = JSON.parse(e.target.result)
            if (config.dimensions && 
                config.dimensions.continuidad && 
                config.dimensions.gestion) {
              resolve(config)
            } else {
              reject(new Error('Formato de archivo JSON inválido'))
            }
          } catch (error) {
            reject(new Error('Error al leer el archivo JSON'))
          }
        }
        reader.onerror = () => reject(new Error('Error al leer el archivo'))
        reader.readAsText(file)
      })
      
      setConfig(importedConfig)
      setHasChanges(true)
      console.log('Hook: Configuración importada:', importedConfig)
      return true
    } catch (error) {
      console.error('Error al importar configuración:', error)
      return false
    }
  }

  // Función para obtener los pesos como objeto simple (compatibilidad)
  const getDimensionWeights = () => ({
    continuidad: config.dimensions.continuidad.weight,
    gestion: config.dimensions.gestion.weight
  })

  return {
    config,
    dimensions: config.dimensions,
    validation,
    hasChanges,
    updateDimensionWeight,
    updateDimensionName,
    saveDimensionChanges,
    resetToDefaults,
    resetChanges,
    exportConfig,
    importConfig,
    getDimensionWeights
  }
}
