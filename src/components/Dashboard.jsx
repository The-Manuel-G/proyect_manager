import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { Switch } from '@/components/ui/switch.jsx'
import {
  Search,
  Edit,
  Trash2,
  Undo,
  Redo,
  Filter,
  SortAsc,
  SortDesc,
  PlusCircle,
  Printer,
  Upload,
  Eye,
  Download,
  Calculator,
  ChevronDown,
  ChevronUp,
  Info,
  TrendingUp,
  TrendingDown,
  ArrowUp,
  ArrowDown,
  Minus
} from 'lucide-react'
import { calculateProjectScore, getClassificationColor } from '../lib/calculations'
import { exportProjectsToExcel } from '../lib/excelExport'
import { formatCurrency, convertAmount } from '../lib/currencyService'

function Dashboard({
  projects = [],
  categories = {},
  showPercentages = true,
  onTogglePercentages = () => {},
  onEditProject = () => {},
  onDeleteProject = () => {},
  onUpdateProject = () => {},
  onUndo = () => {},
  onRedo = () => {},
  canUndo = false,
  canRedo = false,
  onNewProject = () => {},
  onOpenMassUpload = () => {},
  onViewProject = null
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterOrigin, setFilterOrigin] = useState('all')
  const [filterClassification, setFilterClassification] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [sortField, setSortField] = useState('total')
  const [sortDirection, setSortDirection] = useState('desc')
  const [showCalculationInfo, setShowCalculationInfo] = useState(false)
  const [showMethodologicalFoundation, setShowMethodologicalFoundation] = useState(false)

  // Resetear filtros cuando cambien las categorías para evitar filtros obsoletos
  useEffect(() => {
    setFilterClassification('all')
  }, [categories])

  // Calcular estadísticas
  const stats = useMemo(() => {
    const totalProjects = projects.length
    
    // Calcular totales separados por moneda (SIN conversión)
    const amountsByCurrency = projects.reduce((acc, project) => {
      const currency = project.moneda || 'USD'
      if (!acc[currency]) {
        acc[currency] = { total: 0, count: 0 }
      }
      acc[currency].total += parseFloat(project.monto) || 0
      acc[currency].count += 1
      return acc
    }, {})
    
    const budgetsByCurrency = projects.reduce((acc, project) => {
      const currency = project.moneda || 'USD'
      if (!acc.presupuestoTotals) acc.presupuestoTotals = {}
      if (!acc.requeridoTotals) acc.requeridoTotals = {}
      
      if (!acc.presupuestoTotals[currency]) {
        acc.presupuestoTotals[currency] = { total: 0, count: 0 }
      }
      if (!acc.requeridoTotals[currency]) {
        acc.requeridoTotals[currency] = { total: 0, count: 0 }
      }
      
      const presupuesto = parseFloat(project.presupuestoAsignado) || 0
      const requerido = parseFloat(project.presupuestoRequerido) || 0
      
      if (presupuesto > 0) {
        acc.presupuestoTotals[currency].total += presupuesto
        acc.presupuestoTotals[currency].count += 1
      }
      
      if (requerido > 0) {
        acc.requeridoTotals[currency].total += requerido
        acc.requeridoTotals[currency].count += 1
      }
      
      return acc
    }, { presupuestoTotals: {}, requeridoTotals: {} })
    
    const classifications = projects.reduce((acc, project) => {
      const scores = calculateProjectScore(project.evaluations, categories)
      acc[scores.classification] = (acc[scores.classification] || 0) + 1
      return acc
    }, {})

    const usedCurrencies = [...new Set(projects.map(p => p.moneda || 'USD'))]

    return {
      totalProjects,
      amountsByCurrency: {
        totals: amountsByCurrency,
        totalCurrencies: Object.keys(amountsByCurrency).length,
        sortedCurrencies: Object.keys(amountsByCurrency).sort()
      },
      budgetsByCurrency,
      classifications,
      usedCurrencies
    }
  }, [projects, categories])

  // Obtener clasificaciones únicas disponibles dinámicamente
  const availableClassifications = useMemo(() => {
    const classifications = new Set()
    projects.forEach(project => {
      const scores = calculateProjectScore(project.evaluations, categories)
      classifications.add(scores.classification)
    })
    return Array.from(classifications).sort()
  }, [projects, categories])

  // Obtener tipos de proyectos únicos disponibles dinámicamente
  const availableTypes = useMemo(() => {
    const types = new Set()
    projects.forEach(project => {
      if (project.tipo) {
        types.add(project.tipo)
      }
    })
    return Array.from(types).sort()
  }, [projects])

  // Normaliza origen de capital (compatibilidad con valores antiguos)
  const normalizeOrigin = (o) => {
    if (!o) return o
    if (o === 'Propio') return 'SICORP'
    return o
  }

  // Obtener orígenes de capital únicos disponibles dinámicamente
  const availableOrigins = useMemo(() => {
    const origins = new Set()
    projects.forEach(project => {
      if (project.origenCapital) {
        origins.add(normalizeOrigin(project.origenCapital))
      }
    })
    return Array.from(origins).sort()
  }, [projects])

  // Resetear filtros cuando cambien los proyectos y los filtros actuales ya no sean válidos
  useEffect(() => {
    if (filterType !== 'all' && !availableTypes.includes(filterType)) {
      setFilterType('all')
    }
    if (filterOrigin !== 'all' && !availableOrigins.includes(filterOrigin)) {
      setFilterOrigin('all')
    }
    if (filterClassification !== 'all' && !availableClassifications.includes(filterClassification)) {
      setFilterClassification('all')
    }
  }, [availableTypes, availableOrigins, availableClassifications, filterType, filterOrigin, filterClassification])

  // Filtrar y ordenar proyectos
  const filteredAndSortedProjects = useMemo(() => {
    let filtered = projects.filter(project => {
      // Verificar que los campos sean strings antes de aplicar toLowerCase
      const nombre = typeof project.nombre === 'string' ? project.nombre : ''
      const descripcion = typeof project.descripcion === 'string' ? project.descripcion : ''
      
      const matchesSearch = nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           descripcion.toLowerCase().includes(searchTerm.toLowerCase())
      
  const matchesOrigin = filterOrigin === 'all' || normalizeOrigin(project.origenCapital) === filterOrigin
      
      const scores = calculateProjectScore(project.evaluations || {}, categories)
      const matchesClassification = filterClassification === 'all' ||
                                    scores.classification === filterClassification

      const matchesType = filterType === 'all' || project.tipo === filterType

      return matchesSearch && matchesOrigin && matchesClassification && matchesType
    })

    // Ordenar
    filtered.sort((a, b) => {
      let aValue, bValue

      switch (sortField) {
        case 'total':
          aValue = calculateProjectScore(a.evaluations, categories).total
          bValue = calculateProjectScore(b.evaluations, categories).total
          break
        case 'continuidad':
          aValue = calculateProjectScore(a.evaluations, categories).continuidad
          bValue = calculateProjectScore(b.evaluations, categories).continuidad
          break
        case 'gestion':
          aValue = calculateProjectScore(a.evaluations, categories).gestion
          bValue = calculateProjectScore(b.evaluations, categories).gestion
          break
        case 'monto':
          aValue = a.monto || 0
          bValue = b.monto || 0
          break
        case 'año':
          aValue = a.año || 0
          bValue = b.año || 0
          break
        default:
          aValue = a[sortField] || ''
          bValue = b[sortField] || ''
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase()
        bValue = typeof bValue === 'string' ? bValue.toLowerCase() : ''
      }

      if (sortDirection === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
      }
    })

    return filtered
  }, [projects, categories, searchTerm, filterOrigin, filterClassification, filterType, sortField, sortDirection])

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null
    return sortDirection === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />
  }

  // Función para obtener el icono según el puntaje
  const getScoreIcon = (score, classification) => {
    if (score >= 85) {
      // Verde - Flecha hacia arriba para puntuaciones altas
      return <ArrowUp className="h-5 w-5 text-green-500" title={`${score}% - Excelente`} />
    } else if (score >= 72) {
  // Verde - Flecha hacia arriba para "Cumple"
  return <TrendingUp className="h-5 w-5 text-green-500" title={`${score}% - Cumple`} />
    } else if (score >= 52) {
  // Amarillo/Naranja - Flecha hacia abajo para "Cumple Parcial"
  return <TrendingDown className="h-5 w-5 text-orange-500" title={`${score}% - Cumple Parcial`} />
    } else {
      // Rojo - Flecha hacia abajo para "Requiere mejoras"
      return <ArrowDown className="h-5 w-5 text-red-500" title={`${score}% - Requiere mejoras`} />
    }
  }

  // Función para obtener el icono según el puntaje (versión pequeña)
  const getSmallScoreIcon = (score) => {
    if (score >= 85) {
      // Verde - Flecha hacia arriba pequeña
      return <ArrowUp className="h-3 w-3 text-green-500" />
    } else if (score >= 72) {
      // Verde - Tendencia hacia arriba pequeña
      return <TrendingUp className="h-3 w-3 text-green-500" />
    } else if (score >= 52) {
      // Amarillo/Naranja - Tendencia hacia abajo pequeña
      return <TrendingDown className="h-3 w-3 text-orange-500" />
    } else {
      // Rojo - Flecha hacia abajo pequeña
      return <ArrowDown className="h-3 w-3 text-red-500" />
    }
  }

  // Funciones para exportar a Excel e imprimir
  const handleExportReport = () => {
    try {
      exportProjectsToExcel(projects, categories)
    } catch (error) {
      console.error('Error al exportar reporte:', error)
    }
  }

  const handlePrint = () => {
    const printContent = document.querySelector('.space-y-8')
    const printWindow = window.open('', '_blank')
    printWindow.document.write('<html><head><title>Imprimir</title></head><body>')
    printWindow.document.write(printContent.outerHTML)
    printWindow.document.write('</body></html>')
    printWindow.document.close()
    printWindow.print()
  }

  return (
    <div className="space-y-8">
      {/* Estadísticas */}
      <motion.div 
        className="space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Primera fila: Estadísticas generales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200 shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-blue-700">
                Total Proyectos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{stats.totalProjects}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200 shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-emerald-700">
                Cumple
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-600">
                {(stats.classifications['Cumple'] || 0) + (stats.classifications['Cumple en forma y fondo'] || 0)}
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200 shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-amber-700">
               Cumple Parcial
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-600">
                {(stats.classifications['Cumple Parcial'] || 0) + (stats.classifications['Cumple condiciones mínimas'] || 0)}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-rose-50 border-red-200 shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-red-700">
                Requiere Mejoras
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                {stats.classifications['Requiere mejoras'] || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Segunda fila: Totales por moneda 
        {stats.amountsByCurrency.totalCurrencies > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-700">Montos Totales por Moneda</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {stats.amountsByCurrency.sortedCurrencies.map(currency => {
                const data = stats.amountsByCurrency.totals[currency]
                return (
                  <Card key={currency} className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 shadow-lg">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-green-700 flex items-center justify-between">
                        <span>Total {currency}</span>
                        <Badge variant="outline" className="text-xs">
                          {data.count} proyecto{data.count !== 1 ? 's' : ''}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">
                        {formatCurrency(data.total, currency)}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        )}

         Tercera fila: Presupuestos y Requeridos por moneda (si existen)
        {(Object.keys(stats.budgetsByCurrency.presupuestoTotals).length > 0 || 
          Object.keys(stats.budgetsByCurrency.requeridoTotals).length > 0) && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-700">Presupuestos y Requeridos</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Presupuestos *
              {Object.keys(stats.budgetsByCurrency.presupuestoTotals).length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-md font-medium text-blue-700">Presupuestos Totales</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(stats.budgetsByCurrency.presupuestoTotals).map(([currency, data]) => (
                      <Card key={`presupuesto-${currency}`} className="bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200">
                        <CardContent className="p-4">
                          <div className="text-sm font-medium text-blue-700">{currency}</div>
                          <div className="text-xl font-bold text-blue-600">
                            {formatCurrency(data.total, currency)}
                          </div>
                          <div className="text-xs text-blue-500">
                            {data.count} proyecto{data.count !== 1 ? 's' : ''}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Requeridos 
              {Object.keys(stats.budgetsByCurrency.requeridoTotals).length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-md font-medium text-purple-700">Requeridos Totales</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(stats.budgetsByCurrency.requeridoTotals).map(([currency, data]) => (
                      <Card key={`requerido-${currency}`} className="bg-gradient-to-br from-purple-50 to-violet-50 border-purple-200">
                        <CardContent className="p-4">
                          <div className="text-sm font-medium text-purple-700">{currency}</div>
                          <div className="text-xl font-bold text-purple-600">
                            {formatCurrency(data.total, currency)}
                          </div>
                          <div className="text-xs text-purple-500">
                            {data.count} proyecto{data.count !== 1 ? 's' : ''}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )} */}
      </motion.div>

      {/* Metodología de Cálculo de Puntajes */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <Card className="bg-gradient-to-br from-slate-50 to-blue-50 border-slate-200 shadow-lg">
          <CardHeader className="pb-3">
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setShowCalculationInfo(!showCalculationInfo)}
            >
              <div className="flex items-center gap-3">
                <Calculator className="h-5 w-5 text-slate-600" />
                <CardTitle className="text-lg font-bold text-slate-800">
                  Metodología de Cálculo de Puntajes
                </CardTitle>
              </div>
              <motion.div
                animate={{ rotate: showCalculationInfo ? 180 : 0 }}
                transition={{ duration: 0.3 }}
              >
                <ChevronDown className="h-5 w-5 text-slate-600" />
              </motion.div>
            </div>
            <CardDescription className="text-slate-600">
              Comprende cómo se calculan los puntajes de evaluación de proyectos
            </CardDescription>
          </CardHeader>
          
          {showCalculationInfo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <CardContent className="pt-0 space-y-6">
                {/* Resumen Ejecutivo */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-5 border border-blue-200">
                  <h4 className="font-bold text-lg text-blue-800 mb-3 flex items-center gap-2">
                    <Info className="h-5 w-5 text-blue-600" />
                    Resumen Ejecutivo
                  </h4>
                  <div className="space-y-3">
                    <p className="text-blue-700 leading-relaxed">
                      Este sistema de evaluación utiliza un <strong>modelo científico de ponderación dual</strong> que combina dos dimensiones críticas 
                      para determinar la viabilidad integral de proyectos:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div className="bg-white p-4 rounded border border-blue-200">
                        <h5 className="font-semibold text-green-700 mb-2 flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-green-500"></div>
                          Continuidad Operativa (70%)
                        </h5>
                        <p className="text-sm text-green-600">
                          Evalúa la capacidad del proyecto para mantener operaciones estables y seguras a largo plazo, 
                          considerando aspectos tecnológicos, humanos, comerciales y normativos.
                        </p>
                      </div>
                      <div className="bg-white p-4 rounded border border-blue-200">
                        <h5 className="font-semibold text-purple-700 mb-2 flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                          Gestión de Riesgo (30%)
                        </h5>
                        <p className="text-sm text-purple-600">
                          Evalúa la eficiencia operacional y financiera del proyecto, así como su capacidad 
                          de automatización y gestión efectiva de la información.
                        </p>
                      </div>
                    </div>
                    <div className="bg-indigo-100 p-4 rounded border border-indigo-300 mt-4">
                      <p className="text-sm text-indigo-800">
                        <strong>🎯 Resultado:</strong> Cada proyecto obtiene un puntaje final de 0-100% que determina su clasificación 
                        y las recomendaciones específicas para su aprobación, mejora o reestructuración.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Fórmula Principal */}
                <div className="bg-white rounded-lg p-5 border-l-4 border-blue-500 shadow-md">
                  <h4 className="font-bold text-lg text-slate-800 mb-3 flex items-center gap-2">
                    <Calculator className="h-5 w-5 text-blue-500" />
                    Fórmula de Puntaje Total
                  </h4>
                  <div className="bg-slate-50 p-4 rounded-lg font-mono text-sm border-2 border-slate-200 mb-4">
                    <div className="text-center">
                      <span className="font-bold text-lg text-blue-600">Puntaje Final</span> = 
                    </div>
                    <div className="text-center mt-2">
                      (<span className="text-green-600 font-semibold">Puntaje Continuidad</span> × <span className="font-bold">0.70</span>) + 
                      (<span className="text-purple-600 font-semibold">Puntaje Gestión</span> × <span className="font-bold">0.30</span>)
                    </div>
                  </div>
                  <div className="bg-amber-50 p-3 rounded border border-amber-200">
                    <p className="text-sm text-amber-800">
                      <strong>Nota:</strong> Los pesos 70% y 30% reflejan la importancia relativa de cada dimensión en la evaluación integral del proyecto.
                    </p>
                  </div>
                </div>

                {/* Dimensiones Detalladas */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Continuidad Operativa */}
                  <div className="bg-green-50 rounded-lg p-5 border-2 border-green-200 shadow-sm">
                    <h4 className="font-bold text-lg text-green-800 mb-4 flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-green-500"></div>
                      Continuidad Operativa (70%)
                    </h4>
                    <p className="text-sm text-green-700 mb-4 italic">
                      Evalúa la capacidad del proyecto para mantener operaciones continuas y seguras.
                    </p>
                    <div className="space-y-3">
                      <div className="bg-white p-3 rounded border border-green-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-green-800">Seguridad Tecnológica</span>
                            <p className="text-xs text-green-600 mt-1">Infraestructura y sistemas tecnológicos</p>
                          </div>
                          <span className="font-bold text-green-700 bg-green-100 px-2 py-1 rounded">30%</span>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border border-green-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-green-800">Seguridad Humana</span>
                            <p className="text-xs text-green-600 mt-1">Protección y bienestar del personal</p>
                          </div>
                          <span className="font-bold text-green-700 bg-green-100 px-2 py-1 rounded">30%</span>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border border-green-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-green-800">Seguridad Comercial</span>
                            <p className="text-xs text-green-600 mt-1">Sostenibilidad del modelo de negocio</p>
                          </div>
                          <span className="font-bold text-green-700 bg-green-100 px-2 py-1 rounded">20%</span>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border border-green-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-green-800">Seguridad Patrimonial</span>
                            <p className="text-xs text-green-600 mt-1">Protección de activos y patrimonio</p>
                          </div>
                          <span className="font-bold text-green-700 bg-green-100 px-2 py-1 rounded">10%</span>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border border-green-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-green-800">Cumplimiento Normativo</span>
                            <p className="text-xs text-green-600 mt-1">Adherencia a regulaciones y normativas</p>
                          </div>
                          <span className="font-bold text-green-700 bg-green-100 px-2 py-1 rounded">10%</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 p-3 bg-green-100 rounded border border-green-300">
                      <p className="text-xs text-green-800 font-medium">
                        Total: 100% | Peso en evaluación final: 70%
                      </p>
                    </div>
                  </div>

                  {/* Gestión de Riesgo */}
                  <div className="bg-purple-50 rounded-lg p-5 border-2 border-purple-200 shadow-sm">
                    <h4 className="font-bold text-lg text-purple-800 mb-4 flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                      Gestión de Riesgo (30%)
                    </h4>
                    <p className="text-sm text-purple-700 mb-4 italic">
                      Evalúa la eficiencia operativa y la capacidad de mitigación de riesgos.
                    </p>
                    <div className="space-y-3">
                      <div className="bg-white p-3 rounded border border-purple-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-purple-800">Eficiencia Financiera</span>
                            <p className="text-xs text-purple-600 mt-1">Optimización de recursos económicos</p>
                          </div>
                          <span className="font-bold text-purple-700 bg-purple-100 px-2 py-1 rounded">50%</span>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border border-purple-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-purple-800">Automatización</span>
                            <p className="text-xs text-purple-600 mt-1">Nivel de automatización de procesos</p>
                          </div>
                          <span className="font-bold text-purple-700 bg-purple-100 px-2 py-1 rounded">30%</span>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border border-purple-200">
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-purple-800">Gestión del Dato</span>
                            <p className="text-xs text-purple-600 mt-1">Manejo y análisis de información</p>
                          </div>
                          <span className="font-bold text-purple-700 bg-purple-100 px-2 py-1 rounded">20%</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 p-3 bg-purple-100 rounded border border-purple-300">
                      <p className="text-xs text-purple-800 font-medium">
                        Total: 100% | Peso en evaluación final: 30%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Proceso de Cálculo Detallado */}
                <div className="bg-amber-50 rounded-lg p-5 border-2 border-amber-200 shadow-sm">
                  <h4 className="font-bold text-lg text-amber-800 mb-4 flex items-center gap-2">
                    <div className="w-5 h-5 bg-amber-500 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">1</span>
                    </div>
                    Proceso de Cálculo Paso a Paso
                  </h4>
                  <div className="space-y-4">
                    <div className="bg-white p-4 rounded border border-amber-200">
                      <h5 className="font-semibold text-amber-800 mb-2">Paso 1: Evaluación Binaria</h5>
                      <p className="text-sm text-amber-700 mb-2">
                        Cada criterio se evalúa de forma binaria:
                      </p>
                      <ul className="text-sm text-amber-700 space-y-1 ml-4">
                        <li>• <strong>Sí (1):</strong> El proyecto cumple con el criterio evaluado</li>
                        <li>• <strong>No (0):</strong> El proyecto no cumple con el criterio evaluado</li>
                      </ul>
                    </div>
                    
                    <div className="bg-white p-4 rounded border border-amber-200">
                      <h5 className="font-semibold text-amber-800 mb-2">Paso 2: Cálculo por Dimensión</h5>
                      <div className="bg-amber-25 p-3 rounded font-mono text-sm border border-amber-300 mb-2">
                        Puntaje Dimensión = (Σ(Evaluación × Peso) / Σ Pesos) × 100
                      </div>
                      <p className="text-sm text-amber-700">
                        Donde Σ representa la suma de todos los criterios evaluados en esa dimensión.
                      </p>
                    </div>
                    
                    <div className="bg-white p-4 rounded border border-amber-200">
                      <h5 className="font-semibold text-amber-800 mb-2">Paso 3: Puntaje Final Ponderado</h5>
                      <div className="bg-amber-25 p-3 rounded font-mono text-sm border border-amber-300 mb-2">
                        Puntaje Final = (Continuidad × 0.70) + (Gestión × 0.30)
                      </div>
                      <p className="text-sm text-amber-700">
                        El resultado es un valor entre 0 y 100 que representa la puntuación integral del proyecto.
                      </p>
                    </div>
                    
                    <div className="bg-white p-4 rounded border border-amber-200">
                      <h5 className="font-semibold text-amber-800 mb-2">Paso 4: Asignación de Clasificación</h5>
                      <p className="text-sm text-amber-700 mb-2">
                        Basado en el puntaje final, se asigna una clasificación según los rangos establecidos.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Ejemplo Práctico */}
                <div className="bg-slate-50 rounded-lg p-5 border-2 border-slate-200 shadow-sm">
                  <h4 className="font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
                    <div className="w-5 h-5 bg-slate-500 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">📊</span>
                    </div>
                    Ejemplo Práctico de Cálculo
                  </h4>
                  <div className="bg-white p-4 rounded border border-slate-300">
                    <h5 className="font-semibold text-slate-700 mb-3">Proyecto: "Sistema de Facturación Electrónica"</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <h6 className="font-medium text-green-700 mb-2">Continuidad Operativa:</h6>
                        <ul className="text-sm space-y-1">
                          <li>• Seg. Tecnológica: ✅ Sí (30%) = 30 puntos</li>
                          <li>• Seg. Humana: ✅ Sí (30%) = 30 puntos</li>
                          <li>• Seg. Comercial: ❌ No (20%) = 0 puntos</li>
                          <li>• Seg. Patrimonial: ✅ Sí (10%) = 10 puntos</li>
                          <li>• Cumplimiento: ✅ Sí (10%) = 10 puntos</li>
                        </ul>
                        <div className="mt-2 p-2 bg-green-100 rounded">
                          <p className="text-sm font-medium text-green-700">
                            Subtotal: (30+30+0+10+10) = 80 puntos de 100
                          </p>
                          <p className="text-xs text-green-600">
                            Puntaje Continuidad: 80%
                          </p>
                        </div>
                      </div>
                      <div>
                        <h6 className="font-medium text-purple-700 mb-2">Gestión de Riesgo:</h6>
                        <ul className="text-sm space-y-1">
                          <li>• Eficiencia Financiera: ✅ Sí (50%) = 50 puntos</li>
                          <li>• Automatización: ❌ No (30%) = 0 puntos</li>
                          <li>• Gestión del Dato: ✅ Sí (20%) = 20 puntos</li>
                        </ul>
                        <div className="mt-2 p-2 bg-purple-100 rounded">
                          <p className="text-sm font-medium text-purple-700">
                            Subtotal: (50+0+20) = 70 puntos de 100
                          </p>
                          <p className="text-xs text-purple-600">
                            Puntaje Gestión: 70%
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-blue-50 p-4 rounded border border-blue-200">
                      <h6 className="font-semibold text-blue-800 mb-2">Cálculo Final:</h6>
                      <div className="bg-white p-3 rounded border border-blue-300 font-mono text-sm mb-3">
                        <div>Puntaje Final = (Continuidad × 0.70) + (Gestión × 0.30)</div>
                        <div>Puntaje Final = (80 × 0.70) + (70 × 0.30)</div>
                        <div>Puntaje Final = 56 + 21 = <strong className="text-blue-600">77%</strong></div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-green-50 p-3 rounded border border-green-200">
                          <p className="text-sm font-semibold text-green-800">
                            🎯 Clasificación Final
                          </p>
                          <p className="text-sm text-green-700">
                            <strong>"Cumple"</strong>
                          </p>
                          <p className="text-xs text-green-600">
                            (Rango: &gt; 72%)
                          </p>
                        </div>
                        <div className="bg-blue-50 p-3 rounded border border-blue-200">
                          <p className="text-sm font-semibold text-blue-800">
                            📋 Recomendación
                          </p>
                          <p className="text-xs text-blue-700">
                            ✅ Aprobado para implementación
                            <br />
                            ⚠️ Mejorar seguridad comercial y automatización
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Clasificaciones Detalladas */}
                <div className="bg-slate-50 rounded-lg p-5 border-2 border-slate-200 shadow-sm">
                  <h4 className="font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
                    <div className="w-5 h-5 bg-slate-600 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">🏆</span>
                    </div>
                    Sistema de Clasificaciones
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-green-50 p-4 rounded-lg border-2 border-green-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-4 h-4 rounded-full bg-green-500"></div>
                        <h5 className="font-bold text-green-800">Cumple</h5>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-green-700">Rango: &gt; 72%</p>
                        <p className="text-xs text-green-600">
                          Proyectos que cumplen satisfactoriamente con la mayoría de criterios críticos.
                        </p>
                        <div className="bg-green-100 p-2 rounded text-xs text-green-800">
                          <strong>Recomendación:</strong> Aprobación para implementación
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-yellow-50 p-4 rounded-lg border-2 border-yellow-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                        <h5 className="font-bold text-yellow-800">Cumple Parcial</h5>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-yellow-700">Rango: 52% - 72%</p>
                        <p className="text-xs text-yellow-600">
                          Proyectos que requieren ajustes menores antes de la implementación.
                        </p>
                        <div className="bg-yellow-100 p-2 rounded text-xs text-yellow-800">
                          <strong>Recomendación:</strong> Revisión y mejoras específicas
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-red-50 p-4 rounded-lg border-2 border-red-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-4 h-4 rounded-full bg-red-500"></div>
                        <h5 className="font-bold text-red-800">Requiere Mejoras</h5>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-red-700">Rango: &lt; 52%</p>
                        <p className="text-xs text-red-600">
                          Proyectos que necesitan reestructuración significativa.
                        </p>
                        <div className="bg-red-100 p-2 rounded text-xs text-red-800">
                          <strong>Recomendación:</strong> Revisión integral antes de continuar
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Consideraciones Importantes */}
                <div className="bg-blue-50 rounded-lg p-5 border-2 border-blue-200 shadow-sm">
                  <h4 className="font-bold text-lg text-blue-800 mb-4 flex items-center gap-2">
                    <Info className="h-5 w-5 text-blue-600" />
                    Consideraciones Importantes
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <div className="bg-white p-3 rounded border border-blue-200">
                        <h5 className="font-semibold text-blue-800 mb-1">🎯 Objetividad</h5>
                        <p className="text-sm text-blue-700">
                          El sistema binario garantiza evaluaciones consistentes y objetivas, reduciendo la subjetividad.
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded border border-blue-200">
                        <h5 className="font-semibold text-blue-800 mb-1">👁️ Transparencia</h5>
                        <p className="text-sm text-blue-700">
                          Todos los criterios, pesos y cálculos son visibles y completamente auditables.
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded border border-blue-200">
                        <h5 className="font-semibold text-blue-800 mb-1">🔄 Actualización</h5>
                        <p className="text-sm text-blue-700">
                          Los proyectos deben re-evaluarse periódicamente para mantener la relevancia de sus puntuaciones.
                        </p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="bg-white p-3 rounded border border-blue-200">
                        <h5 className="font-semibold text-blue-800 mb-1">⚙️ Flexibilidad</h5>
                        <p className="text-sm text-blue-700">
                          Los pesos pueden ajustarse según las prioridades estratégicas organizacionales.
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded border border-blue-200">
                        <h5 className="font-semibold text-blue-800 mb-1">📈 Mejora Continua</h5>
                        <p className="text-sm text-blue-700">
                          Las clasificaciones permiten identificar áreas de mejora específicas para optimizar proyectos.
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded border border-blue-200">
                        <h5 className="font-semibold text-blue-800 mb-1">📊 Comparabilidad</h5>
                        <p className="text-sm text-blue-700">
                          Permite comparar proyectos de diferentes tipos bajo criterios estandarizados y objetivos.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </motion.div>
          )}
        </Card>
      </motion.div>

      {/* Controles */}
      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="text-xl font-bold">Proyectos</CardTitle>
              <CardDescription>Gestiona y evalúa tus proyectos</CardDescription>
            </div>
            
            <div className="flex items-center gap-3">
              <Button
                onClick={onNewProject}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <PlusCircle className="h-4 w-4" />
                Nuevo Proyecto
              </Button>
              
              <Button
                onClick={onOpenMassUpload}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                Carga Masiva
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar proyectos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={filterOrigin} onValueChange={setFilterOrigin}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Origen del Capital" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los orígenes</SelectItem>
                {availableOrigins.map(origin => (
                  <SelectItem key={origin} value={origin}>
                    {origin}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="relative flex-1">
              <Select value={filterClassification} onValueChange={setFilterClassification}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Clasificación" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las clasificaciones</SelectItem>
                  {availableClassifications.map(classification => (
                    <SelectItem key={classification} value={classification}>
                      {classification}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="relative flex-1">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  {availableTypes.map(type => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                checked={showPercentages}
                onCheckedChange={onTogglePercentages}
              />
              <label className="text-sm">Mostrar %</label>
            </div>
          </div>

          {/* Agregar botones para exportar a Excel e imprimir */}
          <div className="flex items-center gap-3 mb-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button onClick={handleExportReport} className="rounded-xl bg-green-600 hover:bg-green-700 text-white">
                <Download className="h-4 w-4 mr-2" />
                Exportar Reporte
              </Button>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, x: 0 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="rounded-xl"
              >
                <Printer className="h-4 w-4 mr-2" />
                Imprimir
              </Button>
            </motion.div>
          </div>

          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead onClick={() => handleSort('nombre')} className="cursor-pointer w-48">
                    <div className="flex items-center gap-2">
                      Nombre <SortIcon field="nombre" />
                    </div>
                  </TableHead>
                  <TableHead className="w-32">Tipo</TableHead>
                  <TableHead onClick={() => handleSort('monto')} className="cursor-pointer w-24">
                    <div className="flex items-center gap-2">
                      Monto <SortIcon field="monto" />
                    </div>
                  </TableHead>
                  <TableHead onClick={() => handleSort('año')} className="cursor-pointer w-20">
                    <div className="flex items-center gap-2">
                      Año <SortIcon field="año" />
                    </div>
                  </TableHead>
                  <TableHead onClick={() => handleSort('total')} className="cursor-pointer w-24">
                    <div className="flex items-center gap-2">
                      🎯 Puntaje (%) <SortIcon field="total" />
                    </div>
                  </TableHead>
                  <TableHead className="w-32 whitespace-normal break-words">
                    🔄 Continuidad<br />Operativa (70%)
                  </TableHead>
                  <TableHead className="w-32 whitespace-normal break-words">
                    ⚡ Gestión de<br />Riesgo (30%)
                  </TableHead>
                  <TableHead className="w-48">Clasificación</TableHead>
                  <TableHead className="text-right w-32">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedProjects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No se encontraron proyectos
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAndSortedProjects.map((project) => {
                    const scores = calculateProjectScore(project.evaluations, categories)
                    
                    return (
                      <TableRow key={project.id}>
                        <TableCell className="whitespace-normal break-words">
                          <div
                            className="font-medium text-sm line-clamp-3"
                            title={project.nombre}
                            style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', maxWidth: '200px' }}
                          >
                            {project.nombre}
                          </div>
                          <div
                            className="text-xs text-muted-foreground line-clamp-1"
                            title={project.descripcion}
                            style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', maxWidth: '150px' }}
                          >
                            {project.descripcion}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {project.tipo || 'N/A'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {formatCurrency(project.monto || 0, project.moneda || 'USD')}
                        </TableCell>
                        <TableCell>
                          {project.año || 'N/A'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getScoreIcon(scores.total, scores.classification)}
                            <span className="font-medium">
                              {showPercentages ? `${scores.total}%` : scores.total.toFixed(1)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal break-words">
                          <div className="flex items-center gap-1">
                            {getSmallScoreIcon(scores.continuidad)}
                            <span>{showPercentages ? `${scores.continuidad}%` : scores.continuidad.toFixed(1)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal break-words">
                          <div className="flex items-center gap-1">
                            {getSmallScoreIcon(scores.gestion)}
                            <span>{showPercentages ? `${scores.gestion}%` : scores.gestion.toFixed(1)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getClassificationColor(scores.classification)}>
                            {scores.classification}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            {onViewProject && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onViewProject(project)}
                                className="h-8 w-8 p-0"
                                title="Ver detalles"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onEditProject(project)}
                              className="h-8 w-8 p-0"
                              title="Editar"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onDeleteProject(project.id)}
                              className="h-8 w-8 p-0"
                              title="Eliminar"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
          
          {/* Sección de Clasificación de Proyectos */}
          <div className="hidden mt-8 p-6 bg-gradient-to-r from-slate-50 to-blue-50 border border-slate-200 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Clasificación de Proyectos</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowMethodologicalFoundation(!showMethodologicalFoundation)}
                className="h-8 w-8 p-0"
                title="Ver Fundamento Metodológico"
              >
                <Info className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              Los proyectos se clasifican automáticamente según su puntaje total
            </p>
            
            <div className="space-y-4">
              {/* Cumple */}
              <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                    Cumple
                  </div>
                </div>
                <div className="text-gray-500 font-medium">
                  Puntaje &gt; 72%
                </div>
              </div>

              {/* Cumple Parcial */}
              <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                    Cumple Parcial
                  </div>
                </div>
                <div className="text-gray-500 font-medium">
                  Puntaje 52% - 72%
                </div>
              </div>

              {/* Requiere mejoras */}
              <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                    Requiere mejoras
                  </div>
                </div>
                <div className="text-gray-500 font-medium">
                  Puntaje &lt; 52%
                </div>
              </div>
            </div>

            {/* Fundamento Metodológico - Desplegable */}
            {showMethodologicalFoundation && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-6 p-6 bg-white border border-gray-300 rounded-lg"
              >
                <h4 className="text-lg font-bold text-blue-800 mb-4 flex items-center gap-2">
                  <Info className="h-5 w-5 text-blue-600" />
                  Fundamento Metodológico de la Matriz de Clasificación de Proyectos
                </h4>
                
                <div className="space-y-4 text-sm text-gray-700 leading-relaxed">
                  <p>
                    La matriz de clasificación de proyectos utilizada en este sistema se inspira en una rúbrica estructurada 
                    basada en estándares de desempeño, cuyo propósito es evaluar de manera objetiva y transparente el grado 
                    de cumplimiento de los criterios establecidos para cada proyecto.
                  </p>
                  
                  <div className="bg-blue-50 p-4 rounded border border-blue-200">
                    <h5 className="font-semibold text-blue-800 mb-2">Este enfoque es compatible con modelos reconocidos internacionalmente:</h5>
                    <ul className="space-y-2 ml-4">
                      <li className="flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        <span><strong>Rúbricas educativas:</strong> utilizadas para valorar el cumplimiento de competencias o resultados de aprendizaje.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        <span><strong>Modelo CIPP (Context, Input, Process, Product):</strong> ampliamente aplicado para la evaluación integral de programas y proyectos.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        <span><strong>Estándares de calidad del PMI (Project Management Institute):</strong> que definen lineamientos para la gestión efectiva de proyectos, incluyendo criterios de éxito y control de calidad.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        <span><strong>Modelo CMMI (Capability Maturity Model Integration):</strong> centrado en la mejora continua de procesos a través de niveles de madurez y evaluación estructurada.</span>
                      </li>
                    </ul>
                  </div>
                  
                  <div className="bg-green-50 p-4 rounded border border-green-200">
                    <h5 className="font-semibold text-green-800 mb-2">Relación con la ISO 31000:</h5>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="text-center">
                        <div className="bg-red-100 p-2 rounded mb-1">
                          <span className="text-red-800 font-medium">Alto riesgo</span>
                        </div>
                        <span className="text-sm">Requiere mejoras</span>
                      </div>
                      <div className="text-center">
                        <div className="bg-yellow-100 p-2 rounded mb-1">
                          <span className="text-yellow-800 font-medium">Riesgo medio</span>
                        </div>
                        <span className="text-sm">Cumple Parcial</span>
                      </div>
                      <div className="text-center">
                        <div className="bg-green-100 p-2 rounded mb-1">
                          <span className="text-green-800 font-medium">Bajo riesgo o aceptable</span>
                        </div>
                        <span className="text-sm">Cumple</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 p-4 rounded border border-gray-200">
                    <h5 className="font-semibold text-gray-800 mb-2">Esta matriz clasifica los proyectos en tres niveles principales:</h5>
                    <ul className="space-y-1 ml-4">
                      <li>• <strong>Cumple</strong> (Puntaje &gt; 72%)</li>
                      <li>• <strong>Cumple Parcial</strong> (Puntaje entre 52% y 72%)</li>
                      <li>• <strong>Requiere mejoras</strong> (Puntaje &lt; 52%)</li>
                    </ul>
                  </div>
                  
                  <p className="bg-indigo-50 p-4 rounded border border-indigo-200">
                    <strong>Dicha clasificación permite identificar con claridad las áreas de cumplimiento satisfactorio, 
                    aquellas que necesitan seguimiento y las que requieren acciones correctivas, sirviendo como base para 
                    la toma de decisiones y planes de mejora continua.</strong>
                  </p>
                </div>
              </motion.div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export { Dashboard }