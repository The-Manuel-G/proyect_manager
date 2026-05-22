import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx'
import { Save, AlertCircle, CheckCircle, RotateCcw, Settings as SettingsIcon, Printer, Download, Upload, Plus, Trash2, Edit, Info, BookOpen, Shield, Target, TrendingUp, ChevronDown, ChevronRight } from 'lucide-react'
import { validateCategoryWeights } from '../lib/calculations'
import { useDimensions } from '../hooks/useDimensions'
import { useFormFields } from '../hooks/useFormFields'
import { getCurrentExchangeRate, setExchangeRate, resetExchangeRate } from '../lib/currencyService'

const DEFAULT_CATEGORIES = {
  // Continuidad Operativa (70%)
  seguridadTecnologica: { name: 'Seguridad Tecnológica', weight: 30, dimension: 'continuidad' },
  seguridadHumana: { name: 'Seguridad Humana', weight: 30, dimension: 'continuidad' },
  seguridadComercial: { name: 'Seguridad Comercial', weight: 20, dimension: 'continuidad' },
  seguridadPatrimonial: { name: 'Seguridad Patrimonial', weight: 10, dimension: 'continuidad' },
  cumplimientoNormativo: { name: 'Cumplimiento Normativo', weight: 10, dimension: 'continuidad' },
  
  // Gestión de Riesgo (30%)
  eficienciaFinanciera: { name: 'Eficiencia Financiera', weight: 50, dimension: 'gestion' },
  automatizacion: { name: 'Automatización', weight: 30, dimension: 'gestion' },
  gestionDato: { name: 'Gestión del Dato', weight: 20, dimension: 'gestion' }
}

export default function Settings({ categories, onUpdateCategories }) {
  const [localCategories, setLocalCategories] = useState(categories)
  const [validation, setValidation] = useState({ isValid: true, errors: [] })
  const [hasChanges, setHasChanges] = useState(false)
  
  // Hook para manejar las dimensiones dinámicamente
  const {
    dimensions,
    validation: dimensionValidation,
    hasChanges: hasDimensionChanges,
    updateDimensionWeight,
    updateDimensionName,
    saveDimensionChanges,
    resetToDefaults: resetDimensionsToDefaults,
    resetChanges: resetDimensionChanges,
    exportConfig,
    importConfig
  } = useDimensions()

  // Hook para manejar campos de formulario dinámicamente
  const {
    formFields,
    hasChanges: hasFormFieldChanges,
    addFieldOption,
    removeFieldOption,
    updateFieldOption,
    updateFieldLabel,
    saveFormFieldChanges,
    resetFormFieldChanges,
    resetToDefaults: resetFormFieldsToDefaults,
    exportFormFieldsConfig,
    importFormFieldsConfig
  } = useFormFields()

  // Estados para manejar formularios de edición
  const [editingField, setEditingField] = useState(null)
  const [editingOption, setEditingOption] = useState(null)
  const [newOptionData, setNewOptionData] = useState({ value: '', label: '' })

  // Estados para manejar tasas de cambio
  const [exchangeRates, setExchangeRates] = useState({ 'USD/DOP': getCurrentExchangeRate() })
  const [editingRate, setEditingRate] = useState(null)
  const [newRate, setNewRate] = useState('')
  const [exchangeRateState, setExchangeRateState] = useState(getCurrentExchangeRate())
  const [exchangeRateInput, setExchangeRateInput] = useState(getCurrentExchangeRate().toString())
  const [exchangeRateError, setExchangeRateError] = useState('')
  const [hasExchangeRateChanges, setHasExchangeRateChanges] = useState(false)

  // Estado para controlar la visibilidad de la sección INFO
  const [showInfoSection, setShowInfoSection] = useState(false)

  useEffect(() => {
    setLocalCategories(categories)
  }, [categories])

  useEffect(() => {
    const newValidation = validateCategoryWeights(localCategories)
    setValidation(newValidation)
    
    // Verificar si hay cambios en categorías
    const hasChanges = JSON.stringify(localCategories) !== JSON.stringify(categories)
    setHasChanges(hasChanges)
  }, [localCategories, categories])

  // Debug: Verificar valores de dimensiones cargados
  useEffect(() => {
    console.log('🔍 Settings Debug - Dimensiones cargadas:', {
      continuidad: dimensions.continuidad.weight,
      gestion: dimensions.gestion.weight,
      total: dimensions.continuidad.weight + dimensions.gestion.weight
    })
    
    // Mostrar alerta si los valores no son los correctos
    if (dimensions.continuidad.weight !== 70 || dimensions.gestion.weight !== 30) {
      console.warn('⚠️ VALORES INCORRECTOS DETECTADOS:', {
        esperado: { continuidad: 70, gestion: 30 },
        actual: { 
          continuidad: dimensions.continuidad.weight, 
          gestion: dimensions.gestion.weight 
        }
      })
    }
  }, [dimensions])

  const updateCategoryWeight = (categoryKey, weight) => {
    const numericWeight = Math.max(0, Math.min(100, parseFloat(weight) || 0))
    setLocalCategories(prev => ({
      ...prev,
      [categoryKey]: {
        ...prev[categoryKey],
        weight: numericWeight
      }
    }))
  }

  const updateCategoryName = (categoryKey, name) => {
    setLocalCategories(prev => ({
      ...prev,
      [categoryKey]: {
        ...prev[categoryKey],
        name: name.trim()
      }
    }))
  }

  const handleSave = () => {
    let success = true
    
    // Guardar cambios en categorías si existen
    if (validation.isValid && hasChanges) {
      onUpdateCategories(localCategories)
      setHasChanges(false)
      console.log('Categorías guardadas')
    }
    
    // Guardar cambios en dimensiones si existen
    if (dimensionValidation.isValid && hasDimensionChanges) {
      console.log('Guardando dimensiones...', { dimensions })
      success = saveDimensionChanges()
      console.log('Resultado del guardado:', success)
    }
    
    // Guardar cambios en campos de formulario si existen
    if (hasFormFieldChanges) {
      console.log('Guardando campos de formulario...')
      success = saveFormFieldChanges()
      console.log('Resultado del guardado de campos:', success)
    }
    
    // Guardar cambios en tasa de cambio si existen
    if (hasExchangeRateChanges) {
      handleExchangeRateSave()
    }
    
    return success
  }

  const handleReset = () => {
    setLocalCategories(categories)
    setHasChanges(false)
    resetDimensionChanges()
    resetFormFieldChanges()
    
    // Reset exchange rate changes
    const currentRate = getCurrentExchangeRate()
    setExchangeRateState(currentRate)
    setExchangeRateInput(currentRate.toString())
    setExchangeRateError('')
    setHasExchangeRateChanges(false)
  }

  // Exchange rate handlers
  const handleExchangeRateChange = (value) => {
    setExchangeRateInput(value)
    setExchangeRateError('')
    
    const numValue = parseFloat(value)
    if (isNaN(numValue) || numValue <= 0) {
      setExchangeRateError('Ingrese una tasa válida mayor a 0')
      setHasExchangeRateChanges(false)
      return
    }
    
    const currentRate = getCurrentExchangeRate()
    const hasChanged = Math.abs(numValue - currentRate) > 0.001
    setHasExchangeRateChanges(hasChanged)
    
    if (hasChanged) {
      setExchangeRateState(numValue)
    }
  }

  const handleExchangeRateSave = () => {
    const numValue = parseFloat(exchangeRateInput)
    if (isNaN(numValue) || numValue <= 0) {
      setExchangeRateError('Ingrese una tasa válida mayor a 0')
      return false
    }
    
    const success = setExchangeRate(numValue)
    if (success) {
      setExchangeRateState(numValue)
      setHasExchangeRateChanges(false)
      setExchangeRateError('')
    } else {
      setExchangeRateError('Error al guardar la tasa de cambio')
    }
    return success
  }

  const handleExchangeRateReset = () => {
    const defaultRate = resetExchangeRate()
    setExchangeRateState(defaultRate)
    setExchangeRateInput(defaultRate.toString())
    setExchangeRateError('')
    setHasExchangeRateChanges(false)
  }

  const handleRestoreDefaults = () => {
    // Limpiar localStorage para forzar valores por defecto
    localStorage.removeItem('dimensionWeights')
    localStorage.removeItem('formFieldsConfig')
    
    setLocalCategories(DEFAULT_CATEGORIES)
    resetDimensionsToDefaults()
    resetFormFieldsToDefaults()
    
    // Recargar la página para asegurar que los hooks carguen los valores correctos
    window.location.reload()
  }

  const handlePrint = () => {
    window.print();
  }

  const handleExportConfig = () => {
    exportConfig()
  }

  const handleImportConfig = async (event) => {
    const file = event.target.files[0]
    if (file) {
      const success = await importConfig(file)
      if (success) {
        alert('Configuración importada exitosamente')
      } else {
        alert('Error al importar la configuración')
      }
    }
  }

  const handleAddOption = (fieldKey) => {
    if (newOptionData.value && newOptionData.label) {
      addFieldOption(fieldKey, newOptionData)
      setNewOptionData({ value: '', label: '' })
    }
  }

  const handleRemoveOption = (fieldKey, optionValue) => {
    removeFieldOption(fieldKey, optionValue)
  }

  // Funciones para manejar tasas de cambio
  const handleUpdateExchangeRate = (currency) => {
    if (newRate && !isNaN(newRate) && newRate > 0) {
      const success = setExchangeRate(parseFloat(newRate))
      if (success) {
        setExchangeRates({ 'USD/DOP': getCurrentExchangeRate() })
        setEditingRate(null)
        setNewRate('')
      }
    }
  }

  const handleCancelRateEdit = () => {
    setEditingRate(null)
    setNewRate('')
  }

  // Agrupar categorías por dimensión
  const continuityCategories = Object.entries(localCategories).filter(
    ([key, category]) => category.dimension === 'continuidad'
  )
  const managementCategories = Object.entries(localCategories).filter(
    ([key, category]) => category.dimension === 'gestion'
  )

  // Calcular totales por dimensión
  const continuityTotal = continuityCategories.reduce((sum, [key, category]) => sum + category.weight, 0)
  const managementTotal = managementCategories.reduce((sum, [key, category]) => sum + category.weight, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <SettingsIcon className="h-6 w-6" />
            Configuración
          </h2>
          <p className="text-muted-foreground">
            Ajuste los pesos, nombres de las categorías y campos de formulario
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowInfoSection(!showInfoSection)}
            className="flex items-center gap-2"
          >
            <Info className="h-4 w-4" />
            Fundamento
            {showInfoSection ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </Button>
          <Button variant="outline" onClick={handleRestoreDefaults}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Valores por Defecto
          </Button>
          <Button 
            variant="outline" 
            onClick={() => {
              localStorage.clear()
              window.location.reload()
            }}
            className="text-red-600 hover:text-red-700"
          >
            🗑️ Limpiar Cache
          </Button>
          {(hasChanges || hasDimensionChanges || hasFormFieldChanges || hasExchangeRateChanges) && (
            <Button variant="outline" onClick={handleReset}>
              Cancelar
            </Button>
          )}
          <Button 
            onClick={handleSave} 
            disabled={
              (!hasChanges && !hasDimensionChanges && !hasFormFieldChanges && !hasExchangeRateChanges) || 
              (!validation.isValid || !dimensionValidation.isValid)
            }
          >
            <Save className="h-4 w-4 mr-2" />
            Guardar Cambios
          </Button>
        </div>
      </div>

      {/* Sección INFO - Fundamento Metodológico */}
      {showInfoSection && (
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800 flex items-center gap-2">
            <Info className="h-5 w-5" />
            Fundamento Metodológico de la Matriz de Clasificación de Proyectos
          </CardTitle>
          <CardDescription className="text-blue-600">
            Comprende la base teórica y metodológica que sustenta el sistema de evaluación y clasificación de proyectos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Introducción */}
          <div className="bg-blue-100 p-4 rounded-lg border border-blue-200">
            <h4 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Introducción
            </h4>
            <p className="text-blue-700 text-sm">
              La matriz de clasificación de proyectos utilizada en este sistema se inspira en una{' '}
              <span className="font-semibold">rúbrica estructurada basada en estándares de desempeño</span>, 
              cuyo propósito es evaluar de manera objetiva y transparente el grado de cumplimiento de los criterios 
              establecidos para cada proyecto.
            </p>
          </div>

          {/* Modelos de Referencia Internacional */}
          <div className="bg-teal-50 p-4 rounded-lg border border-teal-200">
            <h4 className="font-semibold text-teal-800 mb-3 flex items-center gap-2">
              <Target className="h-4 w-4" />
              Modelos de Referencia Internacional
            </h4>
            <p className="text-teal-700 text-sm mb-3">
              Este enfoque es compatible con modelos reconocidos internacionalmente, tales como:
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="bg-white p-3 rounded border border-teal-100">
                  <h5 className="font-medium text-teal-800 mb-1">📚 Rúbricas Educativas</h5>
                  <p className="text-xs text-teal-600">
                    Utilizadas para valorar el cumplimiento de competencias o resultados de aprendizaje
                  </p>
                </div>
                
                <div className="bg-white p-3 rounded border border-teal-100">
                  <h5 className="font-medium text-teal-800 mb-1">📊 Estándares PMI</h5>
                  <p className="text-xs text-teal-600">
                    (Project Management Institute) - Definen lineamientos para la gestión efectiva de proyectos, incluyendo criterios de éxito y control de calidad
                  </p>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="bg-white p-3 rounded border border-teal-100">
                  <h5 className="font-medium text-teal-800 mb-1">🎯 Modelo CIPP</h5>
                  <p className="text-xs text-teal-600">
                    (Context, Input, Process, Product) - Ampliamente aplicado para la evaluación integral de programas y proyectos
                  </p>
                </div>
                
                <div className="bg-white p-3 rounded border border-teal-100">
                  <h5 className="font-medium text-teal-800 mb-1">🔄 Modelo CMMI</h5>
                  <p className="text-xs text-teal-600">
                    (Capability Maturity Model Integration) - Centrado en la mejora continua de procesos a través de niveles de madurez y evaluación estructurada
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Relación con la ISO 31000 */}
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
            <h4 className="font-semibold text-purple-800 mb-2 flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Relación con la ISO 31000 (Gestión de Riesgos)
            </h4>
            <p className="text-purple-700 text-sm mb-3">
              La clasificación de proyectos se alinea con los principios de gestión de riesgos de la ISO 31000:
            </p>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full flex-shrink-0"></div>
                <span className="text-sm text-purple-700">
                  <span className="font-medium">Alto riesgo</span> → Requiere mejoras
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full flex-shrink-0"></div>
                <span className="text-sm text-purple-700">
                  <span className="font-medium">Riesgo medio</span> → Cumple condiciones mínimas
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full flex-shrink-0"></div>
                <span className="text-sm text-purple-700">
                  <span className="font-medium">Bajo riesgo o aceptable</span> → Cumple en forma y fondo
                </span>
              </div>
            </div>
          </div>

          {/* Matriz de Clasificación */}
          <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h4 className="font-semibold text-amber-800 mb-3 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Matriz de Clasificación de Proyectos
            </h4>
            <p className="text-amber-700 text-sm mb-3">
              Esta matriz clasifica los proyectos en tres niveles principales:
            </p>
            
            <div className="space-y-3">
              <div className="bg-white p-3 rounded border border-amber-100">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <h5 className="font-medium text-green-800">Cumple en forma y fondo</h5>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Puntaje ≥ 72%</span>
                </div>
                <p className="text-xs text-amber-600 ml-5">
                  Proyectos que cumplen satisfactoriamente con la mayoría de criterios críticos y están listos para implementación.
                </p>
              </div>
              
              <div className="bg-white p-3 rounded border border-amber-100">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <h5 className="font-medium text-yellow-800">Cumple condiciones mínimas</h5>
                  <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded">Puntaje 52% - 72%</span>
                </div>
                <p className="text-xs text-amber-600 ml-5">
                  Proyectos que requieren ajustes menores o seguimiento específico antes de la implementación completa.
                </p>
              </div>
              
              <div className="bg-white p-3 rounded border border-amber-100">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <h5 className="font-medium text-red-800">Requiere mejoras</h5>
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Puntaje &lt; 52%</span>
                </div>
                <p className="text-xs text-amber-600 ml-5">
                  Proyectos que necesitan reestructuración significativa o acciones correctivas antes de continuar.
                </p>
              </div>
            </div>
          </div>

          {/* Aplicación Práctica */}
          <div className="bg-pink-50 p-4 rounded-lg border border-pink-200">
            <h4 className="font-semibold text-pink-800 mb-3">🎯 Aplicación Práctica</h4>
            <p className="text-pink-700 text-sm mb-3">
              Dicha clasificación permite identificar con claridad:
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-white p-3 rounded border border-pink-100">
                <h5 className="font-medium text-green-800 mb-1">🟢 Áreas de Cumplimiento</h5>
                <p className="text-xs text-pink-600">
                  Aspectos satisfactorios que pueden servir como fortalezas o mejores prácticas.
                </p>
              </div>
              
              <div className="bg-white p-3 rounded border border-pink-100">
                <h5 className="font-medium text-yellow-800 mb-1">🟡 Áreas de Seguimiento</h5>
                <p className="text-xs text-pink-600">
                  Aspectos que requieren monitoreo continuo y mejoras incrementales.
                </p>
              </div>
              
              <div className="bg-white p-3 rounded border border-pink-100">
                <h5 className="font-medium text-red-800 mb-1">🔴 Acciones Correctivas</h5>
                <p className="text-xs text-pink-600">
                  Aspectos críticos que necesitan intervención inmediata y reestructuración.
                </p>
              </div>
            </div>
          </div>

          {/* Beneficios del Sistema Metodológico */}
          <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200">
            <h4 className="font-semibold text-emerald-800 mb-3">✨ Beneficios del Sistema Metodológico</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full mt-1.5 flex-shrink-0"></div>
                  <div>
                    <h5 className="font-medium text-emerald-800 text-sm">🔍 Transparencia</h5>
                    <p className="text-xs text-emerald-600">
                      Proceso de evaluación completamente auditable y comprensible para todas las partes interesadas.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full mt-1.5 flex-shrink-0"></div>
                  <div>
                    <h5 className="font-medium text-emerald-800 text-sm">📊 Comparabilidad</h5>
                    <p className="text-xs text-emerald-600">
                      Permite comparar proyectos de diferentes naturalezas bajo criterios estandarizados.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full mt-1.5 flex-shrink-0"></div>
                  <div>
                    <h5 className="font-medium text-emerald-800 text-sm">⚡ Eficiencia</h5>
                    <p className="text-xs text-emerald-600">
                      Optimiza el proceso de evaluación y acelera la toma de decisiones informadas.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full mt-1.5 flex-shrink-0"></div>
                  <div>
                    <h5 className="font-medium text-emerald-800 text-sm">🎯 Gestión de Riesgos</h5>
                    <p className="text-xs text-emerald-600">
                      Identifica proactivamente riesgos potenciales y áreas de vulnerabilidad en los proyectos.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Conclusión */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h4 className="font-semibold text-gray-800 mb-2">📋 Conclusión</h4>
            <p className="text-gray-700 text-sm">
              La implementación de esta matriz metodológica garantiza un proceso de evaluación robusto, científicamente fundamentado y 
              alineado con las mejores prácticas internacionales en gestión de proyectos y evaluación de riesgos. Su aplicación sistemática 
              contribuye significativamente a la <span className="font-semibold">toma de decisiones informadas</span> y al{' '}
              <span className="font-semibold">éxito sostenible</span> de las iniciativas organizacionales.
            </p>
          </div>
        </CardContent>
      </Card>
      )}

      {/* Botones de exportar/importar/imprimir */}
      <div className="flex justify-end mb-4 no-print gap-2">
        <Button variant="outline" onClick={handleExportConfig} className="rounded-xl">
          <Download className="h-4 w-4 mr-2" />
          Exportar Configuración
        </Button>
        
        <label className="inline-flex items-center">
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() => document.getElementById('import-config').click()}
          >
            <Upload className="h-4 w-4 mr-2" />
            Importar Configuración
          </Button>
          <input
            id="import-config"
            type="file"
            accept=".json"
            onChange={handleImportConfig}
            className="hidden"
          />
        </label>
        
        <Button variant="outline" onClick={handlePrint} className="rounded-xl">
          <Printer className="h-4 w-4 mr-2" />
          Imprimir
        </Button>
      </div>

      {/* Alertas de validación */}
      {!validation.isValid && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              <p className="font-medium">Los pesos de categorías no están correctamente configurados:</p>
              <ul className="list-disc list-inside space-y-1">
                {validation.errors.map((error, index) => (
                  <li key={index} className="text-sm">{error}</li>
                ))}
              </ul>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {!dimensionValidation.isValid && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              <p className="font-medium">Los pesos de dimensiones no están correctamente configurados:</p>
              <ul className="list-disc list-inside space-y-1">
                {dimensionValidation.errors.map((error, index) => (
                  <li key={index} className="text-sm">{error}</li>
                ))}
              </ul>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {(hasChanges || hasDimensionChanges || hasFormFieldChanges) && validation.isValid && dimensionValidation.isValid && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            Hay cambios pendientes. Haga clic en "Guardar Cambios" para aplicarlos.
          </AlertDescription>
        </Alert>
      )}

      {/* Tabs principales */}
      <Tabs defaultValue="dimensions" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="dimensions">Dimensiones</TabsTrigger>
          <TabsTrigger value="categories">Categorías</TabsTrigger>
          <TabsTrigger value="form-fields">Campos de Formulario</TabsTrigger>
          {/* <TabsTrigger value="exchange-rates">Tasas de Cambio</TabsTrigger> */}
        </TabsList>

        {/* Tab de Dimensiones */}
        <TabsContent value="dimensions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Sistema de Evaluación - Configuración de Dimensiones</CardTitle>
              <CardDescription>
                Configure los pesos de las dimensiones principales. Los pesos deben sumar exactamente 100%
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="p-4 border rounded-lg">
                      <Label htmlFor="continuidad-weight" className="text-blue-600 font-semibold">
                        {dimensions.continuidad.name}
                      </Label>
                      <div className="mt-2 space-y-2">
                        <Input
                          id="continuidad-weight"
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={dimensions.continuidad.weight}
                          onChange={(e) => updateDimensionWeight('continuidad', e.target.value)}
                          className="text-lg font-bold"
                        />
                        <p className="text-sm text-muted-foreground">
                          {dimensions.continuidad.description}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="p-4 border rounded-lg">
                      <Label htmlFor="gestion-weight" className="text-green-600 font-semibold">
                        {dimensions.gestion.name}
                      </Label>
                      <div className="mt-2 space-y-2">
                        <Input
                          id="gestion-weight"
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={dimensions.gestion.weight}
                          onChange={(e) => updateDimensionWeight('gestion', e.target.value)}
                          className="text-lg font-bold"
                        />
                        <p className="text-sm text-muted-foreground">
                          {dimensions.gestion.description}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Total de dimensiones */}
                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Total de Dimensiones:</span>
                    <Badge variant={
                      (dimensions.continuidad.weight + dimensions.gestion.weight) === 100 
                        ? "default" 
                        : "destructive"
                    }>
                      {dimensions.continuidad.weight + dimensions.gestion.weight}%
                    </Badge>
                  </div>
                  {(dimensions.continuidad.weight + dimensions.gestion.weight) !== 100 && (
                    <p className="text-sm text-red-600 mt-1">
                      Los pesos de las dimensiones deben sumar exactamente 100%
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Categorías */}
        <TabsContent value="categories" className="space-y-4">
          <Tabs defaultValue="continuidad" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="continuidad">
                {dimensions.continuidad.name} ({dimensions.continuidad.weight}%)
                <Badge 
                  variant={continuityTotal === 100 ? "default" : "destructive"} 
                  className="ml-2"
                >
                  {continuityTotal}%
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="gestion">
                {dimensions.gestion.name} ({dimensions.gestion.weight}%)
                <Badge 
                  variant={managementTotal === 100 ? "default" : "destructive"} 
                  className="ml-2"
                >
                  {managementTotal}%
                </Badge>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="continuidad" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{dimensions.continuidad.name} ({dimensions.continuidad.weight}%)</CardTitle>
                  <CardDescription>
                    Los pesos de estas categorías deben sumar exactamente 100%
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {continuityCategories.map(([key, category]) => (
                    <div key={key} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg">
                      <div className="space-y-2">
                        <Label htmlFor={`name-${key}`}>Nombre de la Categoría</Label>
                        <Input
                          id={`name-${key}`}
                          value={category.name}
                          onChange={(e) => updateCategoryName(key, e.target.value)}
                          placeholder="Nombre de la categoría"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`weight-${key}`}>Peso (%)</Label>
                        <Input
                          id={`weight-${key}`}
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={category.weight}
                          onChange={(e) => updateCategoryWeight(key, e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Contribución Final</Label>
                        <div className="p-2 bg-muted rounded text-center">
                          <span className="font-medium">
                            {((category.weight / 100) * dimensions.continuidad.weight).toFixed(1)}%
                          </span>
                          <p className="text-xs text-muted-foreground">
                            del puntaje total
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Total de la Dimensión:</span>
                      <Badge variant={continuityTotal === 100 ? "default" : "destructive"}>
                        {continuityTotal}%
                      </Badge>
                    </div>
                    {continuityTotal !== 100 && (
                      <p className="text-sm text-red-600 mt-1">
                        Los pesos deben sumar exactamente 100%
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="gestion" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{dimensions.gestion.name} ({dimensions.gestion.weight}%)</CardTitle>
                  <CardDescription>
                    Los pesos de estas categorías deben sumar exactamente 100%
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {managementCategories.map(([key, category]) => (
                    <div key={key} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg">
                      <div className="space-y-2">
                        <Label htmlFor={`name-${key}`}>Nombre de la Categoría</Label>
                        <Input
                          id={`name-${key}`}
                          value={category.name}
                          onChange={(e) => updateCategoryName(key, e.target.value)}
                          placeholder="Nombre de la categoría"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`weight-${key}`}>Peso (%)</Label>
                        <Input
                          id={`weight-${key}`}
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={category.weight}
                          onChange={(e) => updateCategoryWeight(key, e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Contribución Final</Label>
                        <div className="p-2 bg-muted rounded text-center">
                          <span className="font-medium">
                            {((category.weight / 100) * dimensions.gestion.weight).toFixed(1)}%
                          </span>
                          <p className="text-xs text-muted-foreground">
                            del puntaje total
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Total de la Dimensión:</span>
                      <Badge variant={managementTotal === 100 ? "default" : "destructive"}>
                        {managementTotal}%
                      </Badge>
                    </div>
                    {managementTotal !== 100 && (
                      <p className="text-sm text-red-600 mt-1">
                        Los pesos deben sumar exactamente 100%
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Tab de Campos de Formulario */}
        <TabsContent value="form-fields" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Gestión de Campos de Formulario</CardTitle>
              <CardDescription>
                Configure las opciones de los campos de formulario que aparecerán en el registro de proyectos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {formFields && Object.entries(formFields).map(([fieldKey, field]) => (
                <div key={fieldKey} className="p-4 border rounded-lg space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-semibold text-lg">{field.label}</h4>
                    <Badge variant="outline">{field.type}</Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Opciones disponibles:</Label>
                    <div className="space-y-2">
                      {field.options?.map((option, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <span className="font-medium">{option.label}</span>
                            <span className="text-muted-foreground ml-2">({option.value})</span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveOption(fieldKey, option.value)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Agregar nueva opción:</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Valor"
                        value={newOptionData.value}
                        onChange={(e) => setNewOptionData(prev => ({ ...prev, value: e.target.value }))}
                      />
                      <Input
                        placeholder="Etiqueta"
                        value={newOptionData.label}
                        onChange={(e) => setNewOptionData(prev => ({ ...prev, label: e.target.value }))}
                      />
                      <Button
                        onClick={() => handleAddOption(fieldKey)}
                        disabled={!newOptionData.value || !newOptionData.label}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              {hasFormFieldChanges && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Hay cambios pendientes en los campos de formulario. Haga clic en "Guardar Cambios" para aplicarlos.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Tasas de Cambio - Oculto, funcionalidad movida a Reports */}
        {/*
        <TabsContent value="exchange-rates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración de Tasas de Cambio</CardTitle>
              <CardDescription>
                Configure la tasa de cambio USD/DOP utilizada para los cálculos de conversión
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="p-4 border rounded-lg">
                    <Label htmlFor="usd-dop-rate" className="text-blue-600 font-semibold">
                      Tasa USD/DOP
                    </Label>
                    <div className="mt-2 space-y-2">
                      <Input
                        id="usd-dop-rate"
                        type="number"
                        min="0"
                        step="0.01"
                        value={exchangeRateInput}
                        onChange={(e) => handleExchangeRateChange(e.target.value)}
                        className="text-lg font-bold"
                        placeholder="58.50"
                      />
                      {exchangeRateError && (
                        <p className="text-sm text-red-600">{exchangeRateError}</p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        Tasa actual: 1 USD = {exchangeRateState} DOP
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-semibold mb-2">Acciones</h4>
                    <div className="space-y-2">
                      <Button 
                        onClick={handleExchangeRateReset}
                        variant="outline"
                        className="w-full"
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Restaurar Tasa por Defecto
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        La tasa por defecto es 58.50 DOP por USD
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {hasExchangeRateChanges && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Hay cambios pendientes en la tasa de cambio. Haga clic en "Guardar Cambios" para aplicarlos.
                  </AlertDescription>
                </Alert>
              )}

              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-semibold mb-2">Información</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• La tasa de cambio se aplica a todos los cálculos de conversión en el sistema</li>
                  <li>• Los cambios se guardan automáticamente al hacer clic en "Guardar Cambios"</li>
                  <li>• La tasa se almacena localmente en el navegador</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        */}

      </Tabs>
    </div>
  )
}
