import { useState, useEffect } from 'react'
import formFieldsConfig from '../config/formFields.json'

// Función para cargar campos desde localStorage o usar los por defecto
const loadFormFields = () => {
  try {
    const stored = localStorage.getItem('formFieldsConfig')
    if (stored) {
      const parsed = JSON.parse(stored)
      if (parsed.formFields) {
        console.log('FormFields: Cargando desde localStorage:', parsed)
        return parsed
      }
    }
  } catch (error) {
    console.warn('Error loading form fields from localStorage:', error)
  }
  
  console.log('FormFields: Cargando configuración por defecto desde JSON:', formFieldsConfig)
  return formFieldsConfig
}

// Función para guardar campos en localStorage
const saveFormFieldsToStorage = (config) => {
  try {
    const configToSave = {
      ...config,
      lastUpdated: new Date().toISOString()
    }
    localStorage.setItem('formFieldsConfig', JSON.stringify(configToSave))
    console.log('FormFields: Configuración guardada en localStorage:', configToSave)
    return true
  } catch (error) {
    console.error('Error saving form fields to localStorage:', error)
    return false
  }
}

export const useFormFields = () => {
  const [config, setConfig] = useState(() => loadFormFields())
  const [hasChanges, setHasChanges] = useState(false)
  const [originalConfig, setOriginalConfig] = useState(() => loadFormFields())

  // Detectar cambios
  useEffect(() => {
    const configHasChanged = JSON.stringify(config) !== JSON.stringify(originalConfig)
    setHasChanges(configHasChanged)
  }, [config, originalConfig])

  // Función para agregar nueva opción a un campo
  const addFieldOption = (fieldKey, option) => {
    const newConfig = {
      ...config,
      formFields: {
        ...config.formFields,
        [fieldKey]: {
          ...config.formFields[fieldKey],
          options: [
            ...config.formFields[fieldKey].options,
            { value: option.value, label: option.label }
          ]
        }
      }
    }
    
    setConfig(newConfig)
    // Guardar automáticamente en localStorage
    saveFormFieldsToStorage(newConfig)
  }

  // Función para eliminar opción de un campo
  const removeFieldOption = (fieldKey, optionValue) => {
    const newConfig = {
      ...config,
      formFields: {
        ...config.formFields,
        [fieldKey]: {
          ...config.formFields[fieldKey],
          options: config.formFields[fieldKey].options.filter(opt => opt.value !== optionValue)
        }
      }
    }
    
    setConfig(newConfig)
    // Guardar automáticamente en localStorage
    saveFormFieldsToStorage(newConfig)
  }

  // Función para editar opción de un campo
  const updateFieldOption = (fieldKey, oldValue, newOption) => {
    const newConfig = {
      ...config,
      formFields: {
        ...config.formFields,
        [fieldKey]: {
          ...config.formFields[fieldKey],
          options: config.formFields[fieldKey].options.map(opt => 
            opt.value === oldValue ? { value: newOption.value, label: newOption.label } : opt
          )
        }
      }
    }
    
    setConfig(newConfig)
    // Guardar automáticamente en localStorage
    saveFormFieldsToStorage(newConfig)
  }

  // Función para actualizar label de campo
  const updateFieldLabel = (fieldKey, newLabel) => {
    const newConfig = {
      ...config,
      formFields: {
        ...config.formFields,
        [fieldKey]: {
          ...config.formFields[fieldKey],
          label: newLabel
        }
      }
    }
    
    setConfig(newConfig)
    // Guardar automáticamente en localStorage
    saveFormFieldsToStorage(newConfig)
  }

  // Función para agregar nuevo campo
  const addField = (fieldKey, fieldConfig) => {
    setConfig(prev => ({
      ...prev,
      formFields: {
        ...prev.formFields,
        [fieldKey]: fieldConfig
      }
    }))
  }

  // Función para eliminar campo
  const removeField = (fieldKey) => {
    setConfig(prev => {
      const newFormFields = { ...prev.formFields }
      delete newFormFields[fieldKey]
      return {
        ...prev,
        formFields: newFormFields
      }
    })
  }

  // Función para guardar cambios
  const saveFormFieldChanges = () => {
    const success = saveFormFieldsToStorage(config)
    if (success) {
      setOriginalConfig(config)
      setHasChanges(false)
      console.log('FormFields: Cambios guardados exitosamente')
    }
    return success
  }

  // Función para resetear cambios
  const resetFormFieldChanges = () => {
    setConfig(originalConfig)
    setHasChanges(false)
  }

  // Función para resetear a valores por defecto
  const resetToDefaults = () => {
    setConfig(formFieldsConfig)
    setHasChanges(true)
  }

  // Función para exportar configuración
  const exportFormFieldsConfig = () => {
    const configToExport = {
      ...config,
      lastUpdated: new Date().toISOString()
    }
    
    const dataStr = JSON.stringify(configToExport, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = 'form-fields-config.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Función para importar configuración
  const importFormFieldsConfig = async (file) => {
    try {
      const reader = new FileReader()
      const importedConfig = await new Promise((resolve, reject) => {
        reader.onload = (e) => {
          try {
            const config = JSON.parse(e.target.result)
            if (config.formFields) {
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
      console.log('FormFields: Configuración importada:', importedConfig)
      return true
    } catch (error) {
      console.error('Error al importar configuración de campos:', error)
      return false
    }
  }

  return {
    config,
    formFields: config.formFields,
    hasChanges,
    addFieldOption,
    removeFieldOption,
    updateFieldOption,
    updateFieldLabel,
    addField,
    removeField,
    saveFormFieldChanges,
    resetFormFieldChanges,
    resetToDefaults,
    exportFormFieldsConfig,
    importFormFieldsConfig
  }
}
