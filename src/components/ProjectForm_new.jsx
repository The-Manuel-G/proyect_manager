import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { Switch } from '@/components/ui/switch.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Progress } from '@/components/ui/progress.jsx'
import { AlertCircle, CheckCircle, Save, X, ArrowLeft, ArrowRight, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx'
import { calculateProjectScore, validateCategoryWeights } from '../lib/calculations'
import { useFormFields } from '../hooks/useFormFields'

const FORM_STEPS = [
  { id: 'basic', title: 'Información Básica', description: 'Datos generales del proyecto' },
  { id: 'financial', title: 'Información Financiera', description: 'Presupuestos y montos' },
  { id: 'evaluation', title: 'Evaluación', description: 'Criterios de evaluación binaria' },
  { id: 'review', title: 'Revisión', description: 'Confirmar datos y guardar' }
]

export default function ProjectForm({ categories, project, onSave, onCancel }) {
  const { config: formFieldsConfig } = useFormFields()
  const [currentStep, setCurrentStep] = useState(0)
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    descripcionAdicional: '',
    clasificacion: '',
    año: new Date().getFullYear(),
    origenCapital: '',
    moneda: '',
    monto: '',
    presupuestoAsignado: '',
    presupuestoRequerido: '',
    tipo: '',
    evaluations: {}
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // Cargar datos del proyecto si estamos editando
  useEffect(() => {
    if (project) {
      console.log('🔍 ProjectForm: Cargando proyecto para editar:', {
        id: project.id,
        nombre: project.nombre,
        evaluaciones: project.evaluations
      })
      
      // Para proyectos existentes, preservar las evaluaciones completamente
      // y solo agregar categorías faltantes con valor 0
      const projectEvaluations = project.evaluations || {}
      const completeEvaluations = { ...projectEvaluations }
      
      // Solo agregar categorías que no existen en el proyecto con valor 0
      Object.keys(categories).forEach(key => {
        if (!(key in completeEvaluations)) {
          completeEvaluations[key] = 0
        }
      })
      
      setFormData({
        nombre: project.nombre || '',
        descripcion: project.descripcion || '',
        descripcionAdicional: project.descripcionAdicional || '',
        clasificacion: project.clasificacion || '',
        año: project.año || new Date().getFullYear(),
        origenCapital: project.origenCapital || '',
        moneda: project.moneda || '',
        monto: project.monto ? project.monto.toString() : '',
        presupuestoAsignado: project.presupuestoAsignado ? project.presupuestoAsignado.toString() : '',
        presupuestoRequerido: project.presupuestoRequerido ? project.presupuestoRequerido.toString() : '',
        tipo: project.tipo || '',
        evaluations: completeEvaluations
      })
    } else {
      // Si es un nuevo proyecto, establecer valores por defecto desde la configuración
      const defaultValues = {}
      if (formFieldsConfig?.formFields) {
        Object.keys(formFieldsConfig.formFields).forEach(fieldKey => {
          const field = formFieldsConfig.formFields[fieldKey]
          if (field.options && field.options.length > 0) {
            defaultValues[fieldKey] = field.options[0].value
          }
        })
      }
      
      // Para nuevos proyectos, inicializar evaluaciones con 0
      const initialEvaluations = {}
      Object.keys(categories).forEach(key => {
        initialEvaluations[key] = 0
      })
      
      setFormData(prev => ({ 
        ...prev, 
        ...defaultValues,
        evaluations: initialEvaluations
      }))
    }
  }, [project, formFieldsConfig, categories])

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Limpiar error del campo si existe
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }))
    }
    // Limpiar mensajes de error general
    if (errorMessage) {
      setErrorMessage('')
    }
  }

  // Función específica para manejar campos numéricos
  const updateNumericField = (field, value) => {
    // Permitir cadena vacía o valores numéricos válidos
    if (value === '' || (!isNaN(value) && parseFloat(value) >= 0)) {
      updateField(field, value)
    }
  }

  const updateEvaluation = (category, value) => {
    setFormData(prev => ({
      ...prev,
      evaluations: {
        ...prev.evaluations,
        [category]: value ? 1 : 0
      }
    }))
  }

  // Función para renderizar campos dinámicos de formulario
  const renderDynamicField = (fieldKey, fieldConfig) => {
    if (!fieldConfig || fieldConfig.type !== 'select') return null

    return (
      <div key={fieldKey} className="space-y-2">
        <Label htmlFor={fieldKey}>{fieldConfig.label}</Label>
        <Select 
          value={formData[fieldKey] || ''} 
          onValueChange={(value) => updateField(fieldKey, value)}
        >
          <SelectTrigger>
            <SelectValue placeholder={`Seleccione ${fieldConfig.label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {fieldConfig.options?.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors[fieldKey] && (
          <p className="text-sm text-red-500">{errors[fieldKey]}</p>
        )}
      </div>
    )
  }

  const validateStep = (step) => {
    const newErrors = {}

    switch (step) {
      case 0: // Información básica
        if (!formData.nombre.trim()) {
          newErrors.nombre = 'El nombre del proyecto es obligatorio'
        } else if (formData.nombre.trim().length < 3) {
          newErrors.nombre = 'El nombre debe tener al menos 3 caracteres'
        }
        
        if (!formData.descripcion.trim()) {
          newErrors.descripcion = 'La descripción es obligatoria'
        } else if (formData.descripcion.trim().length < 10) {
          newErrors.descripcion = 'La descripción debe tener al menos 10 caracteres'
        }
        
        if (formData.año < 2020 || formData.año > 2030) {
          newErrors.año = 'El año debe estar entre 2020 y 2030'
        }
        break
      
      case 1: // Información financiera
        const monto = parseFloat(formData.monto) || 0
        const presupuestoAsignado = parseFloat(formData.presupuestoAsignado) || 0
        const presupuestoRequerido = parseFloat(formData.presupuestoRequerido) || 0
        
        if (monto < 0) {
          newErrors.monto = 'El monto no puede ser negativo'
        }
        if (presupuestoAsignado < 0) {
          newErrors.presupuestoAsignado = 'El presupuesto asignado no puede ser negativo'
        }
        if (presupuestoRequerido < 0) {
          newErrors.presupuestoRequerido = 'El presupuesto requerido no puede ser negativo'
        }
        if (presupuestoAsignado > 0 && presupuestoRequerido > 0 && presupuestoAsignado > presupuestoRequerido) {
          newErrors.presupuestoAsignado = 'El presupuesto asignado no puede ser mayor al requerido'
        }
        break
        
      case 2: // Evaluación
        const totalEvaluations = Object.keys(categories).length
        const completedEvaluations = Object.values(formData.evaluations).filter(val => val === 1).length
        
        if (totalEvaluations > 0 && completedEvaluations === 0) {
          newErrors.evaluations = 'Debe completar al menos una evaluación'
        }
        break
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, FORM_STEPS.length - 1))
    }
  }

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0))
  }

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return

    setIsSubmitting(true)
    setErrorMessage('')
    
    try {
      // Convertir campos numéricos string a números para guardar
      const dataToSave = {
        ...formData,
        monto: parseFloat(formData.monto) || 0,
        presupuestoAsignado: parseFloat(formData.presupuestoAsignado) || 0,
        presupuestoRequerido: parseFloat(formData.presupuestoRequerido) || 0
      }
      
      if (project) {
        await onSave(project.id, dataToSave)
      } else {
        await onSave(dataToSave)
      }
      
      setShowSuccessMessage(true)
      setTimeout(() => setShowSuccessMessage(false), 3000)
      
    } catch (error) {
      console.error('Error al guardar:', error)
      setErrorMessage(error.message || 'Error al guardar el proyecto')
    } finally {
      setIsSubmitting(false)
    }
  }

  const scores = calculateProjectScore(formData.evaluations, categories)
  const progress = ((currentStep + 1) / FORM_STEPS.length) * 100

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Mensajes de estado */}
      {showSuccessMessage && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Proyecto guardado exitosamente y redirigido al dashboard
          </AlertDescription>
        </Alert>
      )}

      {errorMessage && (
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {errorMessage}
          </AlertDescription>
        </Alert>
      )}

      {/* Progreso */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>
                {project ? 'Editar Proyecto' : 'Nuevo Proyecto'}
              </CardTitle>
              <CardDescription>
                {FORM_STEPS[currentStep].description}
              </CardDescription>
            </div>
            <Badge variant="outline">
              Paso {currentStep + 1} de {FORM_STEPS.length}
            </Badge>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{FORM_STEPS[currentStep].title}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        </CardHeader>
      </Card>

      {/* Contenido del formulario */}
      <Card>
        <CardContent className="pt-6">
          {currentStep === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre del Proyecto *</Label>
                  <Input
                    id="nombre"
                    value={formData.nombre}
                    onChange={(e) => updateField('nombre', e.target.value)}
                    placeholder="Ingrese el nombre del proyecto"
                    className={errors.nombre ? 'border-red-500' : ''}
                  />
                  {errors.nombre && (
                    <p className="text-sm text-red-500">{errors.nombre}</p>
                  )}
                </div>

                <div className="space-y-2">
                  {formFieldsConfig?.formFields?.clasificacion ? (
                    // Renderizar como select dinámico si está configurado
                    <>
                      <Label htmlFor="clasificacion">{formFieldsConfig.formFields.clasificacion.label}</Label>
                      <Select 
                        value={formData.clasificacion || ''} 
                        onValueChange={(value) => updateField('clasificacion', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={`Seleccione ${formFieldsConfig.formFields.clasificacion.label.toLowerCase()}`} />
                        </SelectTrigger>
                        <SelectContent>
                          {formFieldsConfig.formFields.clasificacion.options?.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </>
                  ) : (
                    // Fallback a input text si no está configurado como select
                    <>
                      <Label htmlFor="clasificacion">Clasificación/Categoría</Label>
                      <Input
                        id="clasificacion"
                        value={formData.clasificacion}
                        onChange={(e) => updateField('clasificacion', e.target.value)}
                        placeholder="Ej: Infraestructura, Desarrollo, etc."
                      />
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="descripcion">Descripción *</Label>
                <Textarea
                  id="descripcion"
                  value={formData.descripcion}
                  onChange={(e) => updateField('descripcion', e.target.value)}
                  placeholder="Descripción detallada del proyecto"
                  rows={3}
                  className={errors.descripcion ? 'border-red-500' : ''}
                />
                {errors.descripcion && (
                  <p className="text-sm text-red-500">{errors.descripcion}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="descripcionAdicional">Descripción Adicional</Label>
                <Textarea
                  id="descripcionAdicional"
                  value={formData.descripcionAdicional}
                  onChange={(e) => updateField('descripcionAdicional', e.target.value)}
                  placeholder="Información adicional (opcional)"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="año">Año</Label>
                <Input
                  id="año"
                  type="number"
                  value={formData.año}
                  onChange={(e) => updateField('año', parseInt(e.target.value) || new Date().getFullYear())}
                  min="2020"
                  max="2030"
                  className={errors.año ? 'border-red-500' : ''}
                />
                {errors.año && (
                  <p className="text-sm text-red-500">{errors.año}</p>
                )}
              </div>

             
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-4">
              {/* Campos dinámicos de formulario */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {formFieldsConfig?.formFields && Object.entries(formFieldsConfig.formFields).map(([fieldKey, fieldConfig]) => 
                  renderDynamicField(fieldKey, fieldConfig)
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="monto">Monto</Label>
                  <Input
                    id="monto"
                    type="number"
                    value={formData.monto}
                    onChange={(e) => updateNumericField('monto', e.target.value)}
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className={errors.monto ? 'border-red-500' : ''}
                  />
                  {errors.monto && (
                    <p className="text-sm text-red-500">{errors.monto}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="presupuestoAsignado">Presupuesto Asignado</Label>
                  <Input
                    id="presupuestoAsignado"
                    type="number"
                    value={formData.presupuestoAsignado}
                    onChange={(e) => updateNumericField('presupuestoAsignado', e.target.value)}
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className={errors.presupuestoAsignado ? 'border-red-500' : ''}
                  />
                  {errors.presupuestoAsignado && (
                    <p className="text-sm text-red-500">{errors.presupuestoAsignado}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="presupuestoRequerido">Presupuesto Requerido</Label>
                  <Input
                    id="presupuestoRequerido"
                    type="number"
                    value={formData.presupuestoRequerido}
                    onChange={(e) => updateNumericField('presupuestoRequerido', e.target.value)}
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className={errors.presupuestoRequerido ? 'border-red-500' : ''}
                  />
                  {errors.presupuestoRequerido && (
                    <p className="text-sm text-red-500">{errors.presupuestoRequerido}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold">Evaluación por Criterios</h3>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 w-8 p-0">
                        <Info className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="text-blue-800 flex items-center gap-2">
                          📋 Guía de Criterios de Evaluación
                        </DialogTitle>
                        <DialogDescription className="text-blue-600">
                          Descripción de qué evalúa cada criterio y sus indicadores clave (KPI)
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-3 mt-4">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
                          <div className="space-y-3">
                            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                              <h4 className="font-semibold text-blue-800 mb-1">🔒 Seguridad Tecnológica</h4>
                              <p className="text-gray-600 mb-2"><strong className="text-black">¿Qué Evalúa?</strong> Protección de infraestructura y sistemas tecnológicos.</p>
                              <p className="text-xs text-gray-500"><strong className="text-black">KPI:</strong> % cobertura antivirus, % activos con parcheo actualizado, presencia de SIEM.</p>
                            </div>
                            
                            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                              <h4 className="font-semibold text-blue-800 mb-1">👥 Seguridad Humana</h4>
                              <p className="text-gray-600 mb-2"><strong className="text-black">¿Qué Evalúa?</strong> Protección de personas, planes de emergencia, capacitación.</p>
                              <p className="text-xs text-gray-500"><strong className="text-black">KPI:</strong> % empleados capacitados, cantidad de simulacros, plan de evacuación vigente.</p>
                            </div>
                            
                            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                              <h4 className="font-semibold text-blue-800 mb-1">🏢 Seguridad Comercial</h4>
                              <p className="text-gray-600 mb-2"><strong className="text-black">¿Qué Evalúa?</strong> Riesgos reputacionales y de marca, protección de clientes.</p>
                              <p className="text-xs text-gray-500"><strong className="text-black">KPI:</strong> NPS, cumplimiento contractual, protocolos de respuesta a incidentes comerciales.</p>
                            </div>
                            
                            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                              <h4 className="font-semibold text-blue-800 mb-1">🏗️ Seguridad Patrimonial</h4>
                              <p className="text-gray-600 mb-2"><strong className="text-black">¿Qué Evalúa?</strong> Protección física de activos (instalaciones, equipos).</p>
                              <p className="text-xs text-gray-500"><strong className="text-black">KPI:</strong> % cobertura CCTV, control de accesos, % auditorías físicas completadas.</p>
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                              <h4 className="font-semibold text-green-800 mb-1">📋 Cumplimiento Normativo</h4>
                              <p className="text-gray-600 mb-2"><strong className="text-black">¿Qué Evalúa?</strong> Obedece a normas legales y regulatorias.</p>
                              <p className="text-xs text-gray-500"><strong className="text-black">KPI:</strong> ISO/NIST/SOX cumplidas, cantidad de hallazgos, políticas y procedimientos vigentes.</p>
                            </div>
                            
                            <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                              <h4 className="font-semibold text-green-800 mb-1">💰 Eficiencia Financiera</h4>
                              <p className="text-gray-600 mb-2"><strong className="text-black">¿Qué Evalúa?</strong> Relación costo-beneficio, optimización presupuestaria.</p>
                              <p className="text-xs text-gray-500"><strong className="text-black">KPI:</strong> ROI, TCO, % ahorro proyectado, costos evitados.</p>
                            </div>
                            
                            <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                              <h4 className="font-semibold text-green-800 mb-1">🤖 Automatización</h4>
                              <p className="text-gray-600 mb-2"><strong className="text-black">¿Qué Evalúa?</strong> Grado de automatización de tareas y procesos.</p>
                              <p className="text-xs text-gray-500"><strong className="text-black">KPI:</strong> Número de procesos automatizados, reducción de tiempos, uso de RPA o scripts.</p>
                            </div>
                            
                            <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                              <h4 className="font-semibold text-green-800 mb-1">📊 Gestión del Dato</h4>
                              <p className="text-gray-600 mb-2"><strong className="text-black">¿Qué Evalúa?</strong> Calidad, gobierno y uso estratégico de la información.</p>
                              <p className="text-xs text-gray-500"><strong className="text-black">KPI:</strong> % calidad del dato, existencia de catálogo de datos, implementación de DQ rules.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
                <p className="text-muted-foreground">
                  Marque "Sí" (1) o "No" (0) para cada criterio de evaluación
                </p>
              </div>

              {errors.evaluations && (
                <Alert className="border-red-200 bg-red-50">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-800">
                    {errors.evaluations}
                  </AlertDescription>
                </Alert>
              )}

              {/* Continuidad Operativa */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Continuidad Operativa (70%)</CardTitle>
                  <CardDescription>
                    Criterios relacionados con la continuidad y seguridad operacional
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.entries(categories)
                    .filter(([key, category]) => category.dimension === 'continuidad')
                    .map(([key, category]) => {
                      // Mapear los criterios con sus descripciones y KPIs
                      const criterioInfo = {
                        seguridadTecnologica: {
                          icono: "🔒",
                          descripcion: "Protección de infraestructura y sistemas tecnológicos",
                          kpi: "% cobertura antivirus, % activos con parcheo actualizado, presencia de SIEM"
                        },
                        seguridadHumana: {
                          icono: "👥",
                          descripcion: "Protección de personas, planes de emergencia, capacitación",
                          kpi: "% empleados capacitados, cantidad de simulacros, plan de evacuación vigente"
                        },
                        seguridadComercial: {
                          icono: "🏢",
                          descripcion: "Riesgos reputacionales y de marca, protección de clientes",
                          kpi: "NPS, cumplimiento contractual, protocolos de respuesta a incidentes comerciales"
                        },
                        seguridadPatrimonial: {
                          icono: "🏗️",
                          descripcion: "Protección física de activos (instalaciones, equipos)",
                          kpi: "% cobertura CCTV, control de accesos, % auditorías físicas completadas"
                        },
                        cumplimientoNormativo: {
                          icono: "📋",
                          descripcion: "Obedece a normas legales y regulatorias",
                          kpi: "ISO/NIST/SOX cumplidas, cantidad de hallazgos, políticas y procedimientos vigentes"
                        }
                      }
                      
                      const info = criterioInfo[key] || { icono: "", descripcion: "", kpi: "" }
                      
                      return (
                        <div key={key} className="flex items-start justify-between p-4 border rounded-lg bg-gray-50">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                              <Label htmlFor={key} className="text-base font-medium flex items-center gap-2">
                                <span className="text-lg">{info.icono}</span>
                                {category.name}
                              </Label>
                              <div className="flex items-center space-x-2">
                                <Label htmlFor={key} className="text-sm">No</Label>
                                <Switch
                                  id={key}
                                  checked={formData.evaluations[key] === 1}
                                  onCheckedChange={(checked) => updateEvaluation(key, checked)}
                                />
                                <Label htmlFor={key} className="text-sm">Sí</Label>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-sm">
                              <div>
                                <p className="text-muted-foreground">Peso: {category.weight}%</p>
                                {info.descripcion && (
                                  <p className="text-gray-600 mt-1"><strong className="text-black">¿Qué Evalúa?</strong> {info.descripcion}</p>
                                )}
                              </div>
                              {info.kpi && (
                                <div className="bg-blue-50 p-2 rounded border border-blue-100">
                                  <p className="text-xs text-blue-800 font-medium mb-1"><strong className="text-black">KPI:</strong></p>
                                  <p className="text-xs text-blue-700">{info.kpi}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                </CardContent>
              </Card>

              {/* Gestión de Riesgo */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Gestión de Riesgo (30%)</CardTitle>
                  <CardDescription>
                    Criterios relacionados con la gestión de riesgos y eficiencia
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.entries(categories)
                    .filter(([key, category]) => category.dimension === 'gestion')
                    .map(([key, category]) => {
                      // Mapear los criterios con sus descripciones y KPIs
                      const criterioInfo = {
                        eficienciaFinanciera: {
                          icono: "💰",
                          descripcion: "Relación costo-beneficio, optimización presupuestaria",
                          kpi: "ROI, TCO, % ahorro proyectado, costos evitados"
                        },
                        automatizacion: {
                          icono: "🤖",
                          descripcion: "Grado de automatización de tareas y procesos",
                          kpi: "Número de procesos automatizados, reducción de tiempos, uso de RPA o scripts"
                        },
                        gestionDato: {
                          icono: "📊",
                          descripcion: "Calidad, gobierno y uso estratégico de la información",
                          kpi: "% calidad del dato, existencia de catálogo de datos, implementación de DQ rules"
                        }
                      }
                      
                      const info = criterioInfo[key] || { icono: "", descripcion: "", kpi: "" }
                      
                      return (
                        <div key={key} className="flex items-start justify-between p-4 border rounded-lg bg-gray-50">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                              <Label htmlFor={key} className="text-base font-medium flex items-center gap-2">
                                <span className="text-lg">{info.icono}</span>
                                {category.name}
                              </Label>
                              <div className="flex items-center space-x-2">
                                <Label htmlFor={key} className="text-sm">No</Label>
                                <Switch
                                  id={key}
                                  checked={formData.evaluations[key] === 1}
                                  onCheckedChange={(checked) => updateEvaluation(key, checked)}
                                />
                                <Label htmlFor={key} className="text-sm">Sí</Label>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-sm">
                              <div>
                                <p className="text-muted-foreground">Peso: {category.weight}%</p>
                                {info.descripcion && (
                                  <p className="text-gray-600 mt-1"><strong className="text-black">¿Qué Evalúa?</strong> {info.descripcion}</p>
                                )}
                              </div>
                              {info.kpi && (
                                <div className="bg-green-50 p-2 rounded border border-green-100">
                                  <p className="text-xs text-green-800 font-medium mb-1"><strong className="text-black">KPI:</strong></p>
                                  <p className="text-xs text-green-700">{info.kpi}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                </CardContent>
              </Card>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-2">Revisión Final</h3>
                <p className="text-muted-foreground">
                  Revise los datos antes de guardar el proyecto
                </p>
              </div>

              {/* Resumen de puntajes */}
              <Card>
                <CardHeader>
                  <CardTitle>Resultados de Evaluación</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{scores.total}%</div>
                      <p className="text-sm text-muted-foreground">Puntaje Total</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{scores.continuidad}%</div>
                      <p className="text-sm text-muted-foreground">Continuidad Operativa</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{scores.gestion}%</div>
                      <p className="text-sm text-muted-foreground">Gestión de Riesgo</p>
                    </div>
                  </div>
                  <div className="mt-4 text-center">
                    <Badge className={`text-lg px-4 py-2 ${
                      scores.classification === 'Cumple en forma y fondo' ? 'bg-green-100 text-green-800' :
                      scores.classification === 'Requiere mejoras' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {scores.classification}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Resumen de datos */}
              <Card>
                <CardHeader>
                  <CardTitle>Resumen del Proyecto</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium">Nombre</Label>
                      <p className="text-sm">{formData.nombre}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Clasificación</Label>
                      <p className="text-sm">{formData.clasificacion || 'No especificada'}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Origen del Capital</Label>
                      <p className="text-sm">{formData.origenCapital}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Monto</Label>
                      <p className="text-sm">{formData.moneda} ${(parseFloat(formData.monto) || 0).toLocaleString()}</p>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Descripción</Label>
                    <p className="text-sm">{formData.descripcion}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Botones de navegación */}
      <div className="flex justify-between">
        <div className="flex gap-2">
          {currentStep > 0 && (
            <Button variant="outline" onClick={prevStep}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Anterior
            </Button>
          )}
          <Button variant="outline" onClick={onCancel}>
            <X className="h-4 w-4 mr-2" />
            Cancelar
          </Button>
        </div>

        <div className="flex gap-2">
          {currentStep < FORM_STEPS.length - 1 ? (
            <Button onClick={nextStep}>
              Siguiente
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <>Guardando...</>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {project ? 'Actualizar' : 'Guardar'} Proyecto
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

