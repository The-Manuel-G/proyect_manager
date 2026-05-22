import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx'
import { Save, AlertCircle, CheckCircle, RotateCcw, Settings as SettingsIcon, Printer, Download, Upload, Plus, Trash2, Edit } from 'lucide-react'
import { validateCategoryWeights } from '../lib/calculations'
import { useDimensions } from '../hooks/useDimensions'
import { useFormFields } from '../hooks/useFormFields'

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
    
    return success
  }

  const handleReset = () => {
    setLocalCategories(categories)
    setHasChanges(false)
    resetDimensionChanges()
    resetFormFieldChanges()
  }

  const handleRestoreDefaults = () => {
    setLocalCategories(DEFAULT_CATEGORIES)
    resetDimensionsToDefaults()
    resetFormFieldsToDefaults()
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
          <Button variant="outline" onClick={handleRestoreDefaults}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Valores por Defecto
          </Button>
          {(hasChanges || hasDimensionChanges || hasFormFieldChanges) && (
            <Button variant="outline" onClick={handleReset}>
              Cancelar
            </Button>
          )}
          <Button 
            onClick={handleSave} 
            disabled={
              (!hasChanges && !hasDimensionChanges && !hasFormFieldChanges) || 
              (!validation.isValid || !dimensionValidation.isValid)
            }
          >
            <Save className="h-4 w-4 mr-2" />
            Guardar Cambios
          </Button>
        </div>
      </div>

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
      </Tabs>
    </div>
  )
}
