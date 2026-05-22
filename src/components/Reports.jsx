import React, { useMemo, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Button } from '@/components/ui/button.jsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts'
import { Download, FileText, FileDown, BarChart3, PieChart as PieChartIcon, TrendingUp, Printer, Settings } from 'lucide-react'
import { calculateProjectScore } from '../lib/calculations'
import { exportProjectsToExcel } from '../lib/excelExport'
import * as htmlToImage from 'html-to-image'
import { getSupportedCurrencies, formatCurrency, getCurrentExchangeRate, convertAmount, setExchangeRate, resetExchangeRate } from '../lib/currencyService'

export default function Reports({ projects, categories }) {
  const [selectedProject, setSelectedProject] = useState('')
  const [reportCurrency, setReportCurrency] = useState('USD')
  const [radarAnimationKey, setRadarAnimationKey] = useState(0)
  const pieOriginRef = useRef(null);
  const pieClassifRef = useRef(null);
  const comparisonRef = useRef(null);

  // Estados para el modal de configuración de tasa de cambio
  const [showExchangeRateModal, setShowExchangeRateModal] = useState(false)
  const [exchangeRateInput, setExchangeRateInput] = useState(getCurrentExchangeRate().toString())
  const [exchangeRateError, setExchangeRateError] = useState('')


  // Normaliza etiquetas de clasificación (compatibilidad con valores antiguos)
  function normalizeClassification(c) {
    if (!c) return c
    if (c === 'Cumple en forma y fondo') return 'Cumple'
    if (c === 'Cumple condiciones mínimas') return 'Cumple Parcial'
    if (c === 'Requiere Mejoras') return 'Requiere mejoras'
    return c
  }

  // Normaliza origen de capital (compatibilidad con valores antiguos)
  function normalizeOrigin(o) {
    if (!o) return o
    if (o === 'Propio') return 'SICORP'
    return o
  }


  // Estadísticas generales
  const stats = useMemo(() => {
    if (!projects.length) return {
      total: 0,
      totalAmount: 0,
      avgScore: 0,
      totalPresupuestoAsignado: 0,
      totalPresupuestoRequerido: 0,
      classifications: {}
    }

    // Calcular totales con conversión de moneda
    let totalAmount = 0
    let totalPresupuestoAsignado = 0
    let totalPresupuestoRequerido = 0
    let totalScore = 0
    const classifications = {}

    projects.forEach(project => {
      const currency = project.moneda || 'USD'
      const amount = project.monto || 0
      const presupuestoAsignado = project.presupuestoAsignado || 0
      const presupuestoRequerido = project.presupuestoRequerido || 0

      // Convertir a la moneda del reporte
      const convertedAmount = convertAmount(amount, currency, reportCurrency)
      const convertedPresupuestoAsignado = convertAmount(presupuestoAsignado, currency, reportCurrency)
      const convertedPresupuestoRequerido = convertAmount(presupuestoRequerido, currency, reportCurrency)

      totalAmount += convertedAmount
      totalPresupuestoAsignado += convertedPresupuestoAsignado
      totalPresupuestoRequerido += convertedPresupuestoRequerido

      const scores = calculateProjectScore(project.evaluations, categories)
      totalScore += scores.total
      const cls = normalizeClassification(scores.classification)
      classifications[cls] = (classifications[cls] || 0) + 1
    })

    return {
      total: projects.length,
      totalAmount,
      avgScore: totalScore / projects.length,
      totalPresupuestoAsignado,
      totalPresupuestoRequerido,
      classifications
    }
  }, [projects, categories, reportCurrency])

  // Datos para el radar chart
  const radarData = useMemo(() => {
    if (!selectedProject || !categories) return []
    
    const project = projects.find(p => p.id?.toString() === selectedProject)
    if (!project) return []

    // Trigger re-animation when project changes
    setRadarAnimationKey(prev => prev + 1)

    return Object.entries(categories).map(([key, category]) => ({
      category: (category.name && typeof category.name === 'string' && category.name.length > 15) 
        ? category.name.substring(0, 15) + '...' 
        : category.name || key,
      fullCategory: category.name || key,
      score: project.evaluations?.[key] ? 5 : 0, // 5 si cumple, 0 si no cumple
      maxScore: 5,
      weight: Math.round((category.weight || 0))
    }))
  }, [selectedProject, projects, categories])

  // Datos para el gráfico de comparación
  const comparisonData = useMemo(() => {
    return projects.map(project => {
      const scores = calculateProjectScore(project.evaluations, categories)
      
      // Función para truncar nombres de manera inteligente
      const truncateName = (name, maxLength = 20) => {
        // Verificar que name sea un string válido
        if (!name || typeof name !== 'string') return 'Sin nombre'
        
        if (name.length <= maxLength) return name
        
        // Intentar cortar en una palabra completa
        const truncated = name.substring(0, maxLength)
        const lastSpace = truncated.lastIndexOf(' ')
        
        if (lastSpace > maxLength * 0.6) {
          return truncated.substring(0, lastSpace) + '...'
        }
        
        return truncated + '...'
      }
      
      return {
        name: truncateName(project.nombre),
        fullName: project.nombre || 'Sin nombre',
        score: scores.total,
        classification: scores.classification
      }
    }).sort((a, b) => b.score - a.score)
  }, [projects, categories])

  // Estadísticas por clasificación
  const classificationStats = useMemo(() => {
    const statsData = {
      'Cumple': 0,
      'Cumple Parcial': 0,
      'Requiere mejoras': 0
    }

    projects.forEach(project => {
      const scores = calculateProjectScore(project.evaluations, categories)
      const cls = normalizeClassification(scores.classification)
      if (cls === 'Cumple') statsData['Cumple']++
      else if (cls === 'Cumple Parcial') statsData['Cumple Parcial']++
      else statsData['Requiere mejoras']++
    })

    return Object.keys(statsData).map(key => ({
      classification: key,
      count: statsData[key],
      percentage: projects.length > 0 ? Math.round((statsData[key] / projects.length) * 100) : 0
    }))
  }, [projects, categories])

  const getBarColor = (classification) => {
    switch (normalizeClassification(classification)) {
      case 'Cumple': return '#10b981'
      case 'Cumple Parcial': return '#f59e0b'
      case 'Requiere mejoras': return '#ef4444'
      default: return '#6b7280'
    }
  }

  const handleExportReport = () => {
    try {
      exportProjectsToExcel(projects, categories)
    } catch (error) {
      console.error('Error al exportar reporte:', error)
    }
  }

  // Funciones para manejar el modal de tasa de cambio
  const handleOpenExchangeRateModal = () => {
    setExchangeRateInput(getCurrentExchangeRate().toString())
    setExchangeRateError('')
    setShowExchangeRateModal(true)
  }

  const handleCloseExchangeRateModal = () => {
    setShowExchangeRateModal(false)
    setExchangeRateError('')
  }

  const handleExchangeRateChange = (value) => {
    setExchangeRateInput(value)
    setExchangeRateError('')
  }

  const handleSaveExchangeRate = () => {
    const numValue = parseFloat(exchangeRateInput)
    if (isNaN(numValue) || numValue <= 0) {
      setExchangeRateError('Ingrese una tasa válida mayor a 0')
      return
    }
    
    const success = setExchangeRate(numValue)
    if (success) {
      setShowExchangeRateModal(false)
      setExchangeRateError('')
      // Refrescar la página para actualizar todos los cálculos
      window.location.reload()
    } else {
      setExchangeRateError('Error al guardar la tasa de cambio')
    }
  }

  const handleResetExchangeRate = () => {
    const defaultRate = resetExchangeRate()
    setExchangeRateInput(defaultRate.toString())
    setExchangeRateError('')
    // Refrescar la página para actualizar todos los cálculos
    window.location.reload()
  }

  // Datos por origen de capital (mantenemos la funcionalidad original)
  const originStats = useMemo(() => {
    const origins = {}
    projects.forEach(project => {
      const origin = normalizeOrigin(project.origenCapital) || 'No especificado'
      if (!origins[origin]) {
        origins[origin] = { count: 0, amount: 0, avgScore: 0, totalScore: 0 }
      }
      origins[origin].count++
      origins[origin].amount += project.monto || 0
      const scores = calculateProjectScore(project.evaluations, categories)
      origins[origin].totalScore += scores.total
    })

    // Calcular promedios
    Object.keys(origins).forEach(origin => {
      origins[origin].avgScore = origins[origin].totalScore / origins[origin].count
    })

    return origins
  }, [projects, categories])

  // Datos para gráfica de dispersión (Monto vs Puntaje)
  const scatterData = useMemo(() => {
    return projects.map(project => {
      const scores = calculateProjectScore(project.evaluations, categories)
      return {
        name: project.nombre || 'Sin nombre',
        monto: project.monto || 0,
        puntaje: scores.total,
        classification: scores.classification,
        origen: normalizeOrigin(project.origenCapital) || 'No especificado'
      }
    })
  }, [projects, categories])

  // Datos para gráfica de donut (Distribución por origen)
  const pieData = useMemo(() => {
    const origins = {}
    projects.forEach(project => {
      const origin = normalizeOrigin(project.origenCapital) || 'No especificado'
      if (!origins[origin]) {
        origins[origin] = { count: 0, amount: 0 }
      }
      origins[origin].count++
      origins[origin].amount += project.monto || 0
    })

    return Object.entries(origins).map(([origin, data]) => ({
      name: origin,
      value: data.count,
      amount: data.amount
    }))
  }, [projects])

  // Datos para gráfica de calor (Matriz de cumplimiento)
  const heatmapData = useMemo(() => {
    if (!categories || projects.length === 0) return []
    
    return Object.entries(categories).map(([key, category]) => {
      const cumplimiento = projects.filter(project => 
        project.evaluations?.[key] === 1
      ).length
      
      return {
        categoria: category.name || key,
        cumplimiento: cumplimiento,
        total: projects.length,
        porcentaje: projects.length > 0 ? Math.round((cumplimiento / projects.length) * 100) : 0
      }
    })
  }, [projects, categories])

  // Colores para las gráficas
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

  const handlePrint = () => {
    window.print();
  }

  // Función para exportar una gráfica como imagen PNG
  const handleExportChart = (ref, filename) => {
    if (!ref.current) return;
    htmlToImage.toPng(ref.current)
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => {
        alert('Error al exportar la imagen: ' + err.message);
      });
  };

  return (
    <div className="space-y-6" id="reports-section">
      {/* Header con animación */}
      <motion.div 
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <motion.h2 
          className="text-2xl font-bold"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}

          transition={{ delay: 0.2, duration: 0.6 }}
        >
          Reportes y Análisis
        </motion.h2>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="flex items-center gap-4"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Ver totales en:</span>
            <Select value={reportCurrency} onValueChange={setReportCurrency}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD (Dólar)</SelectItem>
                <SelectItem value="DOP">DOP (Peso)</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={handleOpenExchangeRateModal}>
              <Settings className="h-4 w-4" />
            </Button>
          </div>
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button onClick={handleExportReport} className="rounded-xl">
              <Download className="h-4 w-4 mr-2" />
              Exportar Reporte
            </Button>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Guía de Interpretación */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
      >
        <Card className="bg-gradient-to-r from-indigo-50 to-blue-50 border-indigo-200 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-bold text-indigo-800 flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Guía de Interpretación de Reportes
            </CardTitle>
            <CardDescription className="text-indigo-600">
              Comprende cómo leer y analizar cada visualización para tomar decisiones informadas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-lg border border-indigo-200">
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                  <h4 className="font-semibold text-blue-800">Comparación</h4>
                </div>
                <p className="text-xs text-blue-700">
                  Compara puntajes entre proyectos para identificar los más viables y áreas de mejora.
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg border border-indigo-200">
                <div className="flex items-center gap-2 mb-2">
                  <PieChartIcon className="h-4 w-4 text-green-600" />
                  <h4 className="font-semibold text-green-800">Distribución</h4>
                </div>
                <p className="text-xs text-green-700">
                  Visualiza la distribución de proyectos por origen de capital para análisis de portafolio.
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg border border-indigo-200">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="h-4 w-4 text-purple-600" />
                  <h4 className="font-semibold text-purple-800">Radar</h4>
                </div>
                <p className="text-xs text-purple-700">
                  Análisis dimensional de un proyecto específico para identificar fortalezas y debilidades.
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg border border-indigo-200">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-4 h-4 bg-gradient-to-r from-red-400 to-green-400 rounded"></div>
                  <h4 className="font-semibold text-amber-800">Cumplimiento</h4>
                </div>
                <p className="text-xs text-amber-700">
                  Mapa de calor que muestra el nivel de cumplimiento por categoría en todos los proyectos.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Configuración de Tasa de Cambio 
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-bold text-emerald-800 flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Configuración de Tasa de Cambio
            </CardTitle>
            <CardDescription className="text-emerald-600">
              Configura la tasa de conversión entre USD y DOP (Peso Dominicano) para los reportes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-white p-4 rounded-lg border border-emerald-200">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-emerald-800">1 USD = </span>
                  <span className="text-lg font-bold text-emerald-600">{getCurrentExchangeRate()}</span>
                  <span className="text-sm font-medium text-emerald-800 ml-1">DOP</span>
                </div>
                <p className="text-xs text-emerald-700">
                  Esta tasa se aplica para convertir entre dólares estadounidenses y pesos dominicanos
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div> */}

      <div className="flex justify-end mb-4 no-print">
        <Button
          variant="outline"
          onClick={handlePrint}
          className="rounded-xl"
        >
          <Printer className="h-4 w-4 mr-2" />
          Imprimir
        </Button>
      </div>
      {/* Estadísticas Generales con animación */}
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
      >
        {[
          { title: "Total Proyectos", value: stats.total, icon: BarChart3 },
          { title: "Monto Total", value: formatCurrency(stats.totalAmount, reportCurrency), icon: TrendingUp },
          { title: "Presupuesto Asignado Total", value: formatCurrency(stats.totalPresupuestoAsignado, reportCurrency), icon: PieChartIcon },
          { title: "Presupuesto Requerido Total", value: formatCurrency(stats.totalPresupuestoRequerido, reportCurrency), icon: TrendingUp }
        ].map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ 
              delay: index * 0.1 + 0.2,
              duration: 0.5,
              type: "spring",
              stiffness: 100
            }}
            whileHover={{
              scale: 1.05,
              y: -5,
              transition: { duration: 0.2 }
            }}
          >
            <Card className="rounded-2xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <motion.div 
                  className="text-2xl font-bold"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ 
                    delay: index * 0.1 + 0.4,
                    type: "spring",
                    stiffness: 200,
                    damping: 20
                  }}
                >
                  {stat.value}
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Análisis Detallado por Proyecto */}
      {projects.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <Card className="rounded-2xl">
            <CardHeader>
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
              >
                <CardTitle className="flex items-center gap-2">
                  <motion.div
                    initial={{ rotate: -180, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    transition={{ delay: 0.5, duration: 0.8, type: "spring" }}
                  >
                    <FileText className="h-5 w-5" />
                  </motion.div>
                  Análisis Detallado por Proyecto
                </CardTitle>
                <CardDescription>
                  Visualización radar de puntajes por categoría
                </CardDescription>
              </motion.div>
            </CardHeader>
            <CardContent className="space-y-6">
              <motion.div 
                className="w-full max-w-xs"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.5 }}
              >
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar proyecto para análisis" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map(project => (
                      <SelectItem key={project.id} value={project.id?.toString()}>
                        {project.nombre || 'Sin nombre'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </motion.div>

              {selectedProject && radarData.length > 0 && (
                <motion.div
                  id="radar-chart"
                  initial={{ opacity: 0, scale: 0.8, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ 
                    duration: 0.8, 
                    ease: "easeOut",
                    scale: { type: "spring", stiffness: 100, damping: 15 }
                  }}
                  className="h-96"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} key={radarAnimationKey}>
                      <PolarGrid 
                        stroke="#e5e7eb"
                        strokeOpacity={0.5}
                      />
                      <PolarAngleAxis 
                        dataKey="category" 
                        tick={{ fontSize: 12 }}
                        className="text-xs"
                      />
                      <PolarRadiusAxis 
                        angle={90} 
                        domain={[0, 5]} 
                        tick={{ fontSize: 10 }}
                        stroke="#9ca3af"
                      />
                      <Radar
                        name="Puntaje Máximo"
                        dataKey="maxScore"
                        stroke="#e5e7eb"
                        fill="#f8fafc"
                        fillOpacity={0.2}
                        strokeWidth={1}
                        strokeDasharray="2 2"
                        animationBegin={100}
                        animationDuration={800}
                        isAnimationActive={true}
                      />
                      <Radar
                        name="Puntaje"
                        dataKey="score"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.3}
                        strokeWidth={2}
                        animationBegin={300}
                        animationDuration={1500}
                        isAnimationActive={true}
                        strokeDasharray="5 5"
                        strokeDashoffset={0}
                      />
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload
                            return (
                              <motion.div 
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.2 }}
                                className="bg-background border rounded-lg p-3 shadow-lg"
                              >
                                <p className="font-medium">{data.fullCategory}</p>
                                <p className="text-sm text-muted-foreground">
                                  Puntaje: {data.score}/5
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Peso: {data.weight}%
                                </p>
                              </motion.div>
                            )
                          }
                          return null
                        }}
                        animationDuration={200}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Comparación de Proyectos */}
      {projects.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Card className="rounded-2xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Comparación de Proyectos</CardTitle>
                <CardDescription>
                  Ranking de proyectos por puntaje total
                </CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={() => handleExportChart(comparisonRef, 'grafica-comparacion.png')}>
                Exportar Imagen
              </Button>
            </CardHeader>
            <CardContent>
              <motion.div 
                ref={comparisonRef}
                className="h-96 flex items-center justify-center"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      stroke="#f3f4f6"
                      strokeOpacity={0.7}
                    />
                    <XAxis 
                      dataKey="name" 
                      angle={-35}
                      textAnchor="end"
                      height={90}
                      interval={0}
                      tick={{ fontSize: 11 }}
                      axisLine={{ stroke: '#e5e7eb' }}
                      tickLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      domain={[0, 100]} 
                      tick={{ fontSize: 12 }}
                      stroke="#9ca3af"
                    />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload
                          return (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.8, y: 10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              transition={{ duration: 0.2, ease: "easeOut" }}
                              className="bg-background border border-border rounded-lg p-4 shadow-lg max-w-xs"
                            >
                              <motion.p 
                                className="font-semibold text-sm mb-1"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.1 }}
                              >
                                {data.fullName}
                              </motion.p>
                              <motion.div 
                                className="space-y-1"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.15 }}
                              >
                                <p className="text-sm">
                                  <span className="font-medium">Puntaje:</span> {data.score.toFixed(1)}%
                                </p>
                                <p className="text-sm">
                                  <span className="font-medium">Estado:</span> 
                                  {(() => {
                                    const norm = normalizeClassification(data.classification)
                                    const cls = norm === 'Cumple' ? 'text-green-600' : norm === 'Cumple Parcial' ? 'text-yellow-600' : 'text-red-600'
                                    return (
                                      <span className={`ml-1 ${cls}`}>
                                        {norm}
                                      </span>
                                    )
                                  })()}
                                </p>
                              </motion.div>
                            </motion.div>
                          )
                        }
                        return null
                      }}
                      animationBegin={300}
                      animationDuration={300}
                    />
                    <Bar 
                      dataKey="score" 
                      fill="#3b82f6"
                      radius={[4, 4, 0, 0]}
                      animationBegin={600}
                      animationDuration={1500}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Estadísticas de Clasificación con animación mejorada */}
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.3 }}
      >
        {classificationStats.map((stat, index) => (
          <motion.div
            key={stat.classification}
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ 
              delay: index * 0.15 + 0.5,
              duration: 0.6,
              type: "spring",
              stiffness: 100,
              damping: 15
            }}
            whileHover={{
              scale: 1.05,
              y: -5,
              transition: { duration: 0.2 }
            }}
          >
            <Card className="rounded-2xl overflow-hidden">
              <CardHeader className="pb-2">
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.15 + 0.8 }}
                >
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {normalizeClassification(stat.classification)}
                  </CardTitle>
                </motion.div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <motion.div 
                    className="text-2xl font-bold"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ 
                      delay: index * 0.15 + 1.0,
                      type: "spring",
                      stiffness: 200,
                      damping: 20
                    }}
                  >
                    {stat.count}
                  </motion.div>
                  <motion.div 
                    className="text-sm text-muted-foreground"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.15 + 1.2 }}
                  >
                    {stat.percentage}% del total
                  </motion.div>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                    <motion.div 
                      className="h-2 rounded-full"
                      style={{ 
                        backgroundColor: getBarColor(stat.classification)
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${stat.percentage}%` }}
                      transition={{ 
                        delay: index * 0.15 + 1.4,
                        duration: 1.2,
                        ease: "easeOut"
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Distribución por Clasificación mejorada */}
      

      {/* Análisis por Origen de Capital con animación 
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
      >
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Análisis por Origen de Capital</CardTitle>
            <CardDescription>
              Estadísticas agrupadas por fuente de financiamiento
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(originStats).map(([origin, data], index) => (
                <motion.div 
                  key={origin} 
                  className="border rounded-lg p-4"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 + 0.7 }}
                  whileHover={{ scale: 1.02, x: 5 }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <motion.h4 
                      className="font-medium"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.1 + 0.9 }}
                    >
                      {origin}
                    </motion.h4>
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 + 1.0 }}
                    >
                      <Badge variant="outline">{data.count} proyectos</Badge>
                    </motion.div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 + 1.1 }}
                    >
                      <div className="text-muted-foreground">Monto Total</div>
                      <div className="font-medium">${data.amount.toLocaleString()}</div>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 + 1.2 }}
                    >
                      <div className="text-muted-foreground">Monto Promedio</div>
                      <div className="font-medium">
                        ${data.count > 0 ? (data.amount / data.count).toLocaleString() : '0'}
                      </div>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 + 1.3 }}
                    >
                      <div className="text-muted-foreground">Puntaje Promedio</div>
                      <div className="font-medium">{data.avgScore.toFixed(1)}%</div>
                    </motion.div>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>   */}

      {/* Resumen de Dimensiones con animación */}
      {/*
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
      >
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Resumen de Dimensiones</CardTitle>
            <CardDescription>
              Puntajes promedio por dimensión de evaluación
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {projects.length > 0 && (() => {
                const avgContinuidad = projects.reduce((sum, project) => {
                  const scores = calculateProjectScore(project.evaluations, categories)
                  return sum + scores.continuidad
                }, 0) / projects.length

                const avgGestion = projects.reduce((sum, project) => {
                  const scores = calculateProjectScore(project.evaluations, categories)
                  return sum + scores.gestion
                }, 0) / projects.length

                return (
                  <>
                    <motion.div 
                      className="flex items-center justify-between"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.8 }}
                      whileHover={{ scale: 1.02 }}
                    >
                      <div>
                        <motion.div 
                          className="font-medium"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.9 }}
                        >
                          Continuidad Operativa
                        </motion.div>
                        <motion.div 
                          className="text-sm text-muted-foreground"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 1.0 }}
                        >
                          Peso: 70%
                        </motion.div>
                      </div>
                      <div className="text-right">
                        <motion.div 
                          className="text-2xl font-bold text-blue-600"
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ 
                            delay: 1.1,
                            type: "spring",
                            stiffness: 200,
                            damping: 20
                          }}
                        >
                          {avgContinuidad.toFixed(1)}%
                        </motion.div>
                      </div>
                    </motion.div>
                    <motion.div 
                      className="flex items-center justify-between"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.2 }}
                      whileHover={{ scale: 1.02 }}
                    >
                      <div>
                        <motion.div 
                          className="font-medium"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 1.3 }}
                        >
                          Gestión de Riesgo
                        </motion.div>
                        <motion.div 
                          className="text-sm text-muted-foreground"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 1.4 }}
                        >
                          Peso: 30%
                        </motion.div>
                      </div>
                      <div className="text-right">
                        <motion.div 
                          className="text-2xl font-bold text-green-600"
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ 
                            delay: 1.5,
                            type: "spring",
                            stiffness: 200,
                            damping: 20
                          }}
                        >
                          {avgGestion.toFixed(1)}%
                        </motion.div>
                      </div>
                    </motion.div>
                  </>
                )
              })()}
            </div>
          </CardContent>
        </Card>
      </motion.div>
      */}

      {/* Nuevas Gráficas de Análisis */}
      {projects.length > 0 && (
        <>
          {/* Gráfica de Dispersión - Monto vs Puntaje 
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
          >
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>Correlación: Monto vs Puntaje</CardTitle>
                <CardDescription>
                  Relación entre inversión y calidad del proyecto
                </CardDescription>
              </CardHeader>
              <CardContent>
                <motion.div 
                  id="scatter-chart"
                  className="h-96"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.8 }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart data={scatterData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis 
                        type="number" 
                        dataKey="monto" 
                        name="Monto" 
                        unit="$"
                        tick={{ fontSize: 12 }}
                      />
                      <YAxis 
                        type="number" 
                        dataKey="puntaje" 
                        name="Puntaje" 
                        unit="%"
                        domain={[0, 100]}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload
                            return (
                              <div className="bg-background border rounded-lg p-3 shadow-lg">
                                <p className="font-medium">{data.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  Monto: ${data.monto.toLocaleString()}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Puntaje: {data.puntaje.toFixed(1)}%
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Origen: {data.origen}
                                </p>
                              </div>
                            )
                          }
                          return null
                        }}
                      />
                      <Scatter 
                        dataKey="puntaje" 
                        fill="#3b82f6"
                        stroke="#1d4ed8"
                        strokeWidth={1}
                      />
                    </ScatterChart>
                  </ResponsiveContainer>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div> */}

          {/* Gráfica de Donut - Distribución por Origen */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ 
              duration: 0.8, 
              delay: 0.7,
              type: "spring",
              stiffness: 100,
              damping: 15
            }}
            whileInView={{ 
              opacity: 1, 
              y: 0,
              transition: { duration: 0.6 }
            }}
            viewport={{ once: true, margin: "-50px" }}
          >
            <Card className="rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="text-center bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20">
                <motion.div
                  initial={{ opacity: 0, y: -20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ 
                    delay: 0.8, 
                    duration: 0.6,
                    type: "spring",
                    stiffness: 150
                  }}
                >
                  <motion.div
                    initial={{ opacity: 0, y: -15, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ 
                      delay: 1.0, 
                      duration: 0.7,
                      type: "spring",
                      stiffness: 120,
                      damping: 15
                    }}
                  >
                    <CardTitle className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                      Distribución por Origen de Capital
                    </CardTitle>
                    <CardDescription className="text-base mt-2 text-muted-foreground">
                      Proporción de proyectos según su fuente de financiamiento
                    </CardDescription>
                  </motion.div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ 
                    delay: 1.2, 
                    duration: 0.5,
                    type: "spring",
                    stiffness: 200
                  }}
                  whileHover={{ 
                    scale: 1.05,
                    transition: { duration: 0.2 }
                  }}
                  whileTap={{ scale: 0.95 }}
                  className="mt-4"
                >
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => handleExportChart(pieOriginRef, 'grafica-origen.png')}
                    className="rounded-lg border-blue-200 hover:border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-all duration-200 hover:shadow-md"
                  >
                    <motion.div
                      initial={{ rotate: 0 }}
                      whileHover={{ rotate: 360 }}
                      transition={{ duration: 0.5, ease: "easeInOut" }}
                    >
                      <Download className="h-4 w-4 mr-2" />
                    </motion.div>
                    Exportar Imagen
                  </Button>
                </motion.div>
              </CardHeader>
              <CardContent className="pt-4 pb-4">
                <motion.div 
                  ref={pieOriginRef} 
                  className="flex flex-col items-center gap-4"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ 
                    delay: 1.4, 
                    duration: 0.8,
                    type: "spring",
                    stiffness: 80
                  }}
                >
                  <motion.div 
                    className="w-full max-w-sm relative"
                    initial={{ opacity: 0, rotateY: 90 }}
                    animate={{ opacity: 1, rotateY: 0 }}
                    transition={{ 
                      delay: 1.6, 
                      duration: 1.0,
                      type: "spring",
                      stiffness: 100
                    }}
                  >
                    {/* Círculo de fondo decorativo mejorado */}
                    <motion.div
                      className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-100/40 to-purple-200/40 dark:from-blue-900/30 dark:to-purple-800/30"
                      initial={{ scale: 0, opacity: 0, rotate: 0 }}
                      animate={{ scale: 1.2, opacity: 1, rotate: 360 }}
                      transition={{ 
                        delay: 1.8, 
                        duration: 2.0,
                        ease: "easeOut",
                        rotate: {
                          duration: 20,
                          repeat: Infinity,
                          ease: "linear"
                        }
                      }}
                      style={{ filter: 'blur(25px)' }}
                    />
                    
                    <ResponsiveContainer width="100%" height={320}>
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={120}
                          fill="#8884d8"
                          paddingAngle={4}
                          startAngle={90}
                          endAngle={450}
                          animationBegin={2000}
                          animationDuration={2800}
                          animationEasing="ease-out"
                          label={({ name, percent }) => 
                            percent > 0.05 ? `${(percent * 100).toFixed(1)}%` : ''
                          }
                          labelLine={false}
                        >
                          {pieData.map((entry, index) => (
                            <Cell 
                              key={`cell-origen-${index}`} 
                              fill={COLORS[index % COLORS.length]}
                              stroke="#ffffff"
                              strokeWidth={3}
                              style={{
                                filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.15))',
                                cursor: 'pointer',
                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                              }}
                            />
                          ))}
                        </Pie>
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload
                              return (
                                <motion.div 
                                  initial={{ opacity: 0, scale: 0.6, y: 30, rotateX: 20 }}
                                  animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
                                  exit={{ opacity: 0, scale: 0.8, y: -15, rotateX: -10 }}
                                  transition={{ 
                                    type: "spring",
                                    stiffness: 300,
                                    damping: 25,
                                    duration: 0.4
                                  }}
                                  className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-xl p-4 shadow-2xl"
                                  style={{
                                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                                  }}
                                >
                                  <motion.p 
                                    className="font-semibold text-base text-foreground"
                                    initial={{ opacity: 0, x: -15 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.1, duration: 0.3 }}
                                  >
                                    {data.name}
                                  </motion.p>
                                  <motion.div
                                    className="space-y-1 mt-2"
                                    initial={{ opacity: 0, x: -15 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.15, duration: 0.3 }}
                                  >
                                    <p className="text-sm text-muted-foreground">
                                      <span className="font-medium">Proyectos:</span> {data.value}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      <span className="font-medium">Monto:</span> ${data.amount.toLocaleString()}
                                    </p>
                                    <motion.p 
                                      className="text-sm font-medium text-blue-600"
                                      initial={{ opacity: 0, scale: 0.9 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      transition={{ delay: 0.2, duration: 0.3 }}
                                    >
                                      {((data.value / pieData.reduce((sum, item) => sum + item.value, 0)) * 100).toFixed(1)}% del total
                                    </motion.p>
                                  </motion.div>
                                </motion.div>
                              )
                            }
                            return null
                          }}
                          animationDuration={300}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </motion.div>
                  
                  {/* Información de Total de Proyectos - Movido fuera del centro */}
                  <motion.div
                    className="flex justify-center mb-2"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ 
                      delay: 2.5, 
                      duration: 0.6,
                      type: "spring",
                      stiffness: 150
                    }}
                  >
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 rounded-lg px-4 py-2 border border-blue-200/50 dark:border-blue-800/50 shadow-sm">
                      <div className="flex items-center gap-2">
                        <motion.div
                          className="w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ 
                            delay: 2.8,
                            type: "spring",
                            stiffness: 300
                          }}
                        />
                        <div className="text-center">
                          <motion.p 
                            className="text-lg font-bold text-foreground"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ 
                              delay: 2.9, 
                              duration: 0.5,
                              type: "spring",
                              stiffness: 200
                            }}
                          >
                            {pieData.reduce((sum, item) => sum + item.value, 0)}
                          </motion.p>
                          <motion.p 
                            className="text-xs text-muted-foreground font-medium"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 3.0, duration: 0.4 }}
                          >
                            Total de Proyectos
                          </motion.p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                  
                  {/* Leyenda personalizada ultra mejorada - Layout Horizontal */}
                  <motion.div 
                    className="flex flex-wrap justify-center gap-2 w-full max-w-6xl relative z-20"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ 
                      delay: 2.8, 
                      duration: 0.8,
                      type: "spring",
                      stiffness: 100
                    }}
                  >
                    {pieData.map((entry, index) => (
                      <motion.div
                        key={entry.name}
                        className="group flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-muted/30 to-muted/20 hover:from-blue-100/60 hover:to-purple-100/60 dark:hover:from-blue-900/40 dark:hover:to-purple-900/40 transition-all duration-300 border border-border/30 hover:border-blue-300/60 cursor-pointer min-w-0 flex-shrink-0 relative"
                        style={{
                          zIndex: 30
                        }}
                        initial={{ 
                          opacity: 0, 
                          x: index % 2 === 0 ? -30 : 30, 
                          scale: 0.8,
                          rotateY: 20
                        }}
                        animate={{ 
                          opacity: 1, 
                          x: 0, 
                          scale: 1,
                          rotateY: 0
                        }}
                        transition={{ 
                          delay: 3.0 + index * 0.2, 
                          duration: 0.7,
                          type: "spring",
                          stiffness: 120,
                          damping: 15
                        }}
                        whileHover={{ 
                          scale: 1.05,
                          y: -4,
                          zIndex: 50,
                          boxShadow: "0 10px 20px rgba(0,0,0,0.15), 0 0 0 1px rgba(59, 130, 246, 0.3)",
                          transition: { 
                            duration: 0.2,
                            type: "spring",
                            stiffness: 300,
                            damping: 20
                          }
                        }}
                        whileTap={{ 
                          scale: 0.95,
                          y: -2,
                          transition: { duration: 0.1 }
                        }}
                      >
                        <motion.div
                          className="w-4 h-4 rounded-full flex-shrink-0 shadow-md relative overflow-hidden border-2 border-white/50"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          initial={{ scale: 0, rotate: -270 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ 
                            delay: 3.3 + index * 0.2,
                            type: "spring",
                            stiffness: 200,
                            damping: 15,
                            duration: 0.8
                          }}
                          whileHover={{ 
                            scale: 1.3,
                            rotate: 360,
                            borderWidth: "2px",
                            borderColor: "rgba(255, 255, 255, 0.8)",
                            transition: { 
                              duration: 0.3, 
                              ease: "easeInOut",
                              scale: { type: "spring", stiffness: 400, damping: 15 }
                            }
                          }}
                        >
                          {/* Efecto de brillo mejorado */}
                          <motion.div
                            className="absolute inset-0 bg-white/30 rounded-full"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 0.6 }}
                            transition={{ 
                              delay: 3.5 + index * 0.2,
                              duration: 0.5
                            }}
                          />
                          {/* Efecto de pulso en hover */}
                          <motion.div
                            className="absolute inset-0 bg-white/20 rounded-full"
                            initial={{ scale: 0, opacity: 0 }}
                            whileHover={{ 
                              scale: [1, 1.5, 1],
                              opacity: [0, 0.8, 0],
                              transition: {
                                duration: 0.6,
                                repeat: Infinity,
                                ease: "easeInOut"
                              }
                            }}
                          />
                        </motion.div>
                        <div className="flex flex-col min-w-0">
                          <motion.p 
                            className="font-semibold text-xs group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors duration-300 truncate max-w-16" 
                            title={entry.name}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ 
                              delay: 3.4 + index * 0.2,
                              duration: 0.5
                            }}
                            whileHover={{
                              scale: 1.05,
                              transition: { duration: 0.2 }
                            }}
                          >
                            {entry.name}
                          </motion.p>
                          <motion.p 
                            className="text-xs text-muted-foreground group-hover:text-blue-600/70 dark:group-hover:text-blue-400/70 transition-colors duration-300"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ 
                              delay: 3.5 + index * 0.2,
                              duration: 0.5
                            }}
                          >
                            {entry.value}
                          </motion.p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <motion.p 
                            className="text-xs font-bold text-foreground group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-300"
                            initial={{ opacity: 0, scale: 0.6, rotate: 10 }}
                            animate={{ opacity: 1, scale: 1, rotate: 0 }}
                            transition={{ 
                              delay: 3.6 + index * 0.2,
                              type: "spring",
                              stiffness: 200,
                              damping: 15
                            }}
                            whileHover={{
                              scale: 1.1,
                              rotate: [0, -3, 3, 0],
                              transition: { 
                                duration: 0.3,
                                scale: { type: "spring", stiffness: 300, damping: 15 }
                              }
                            }}
                          >
                            {((entry.value / pieData.reduce((sum, item) => sum + item.value, 0)) * 100).toFixed(1)}%
                          </motion.p>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Gráfica de Donut - Distribución por Clasificación */}
          {/*
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
          >
            <Card className="rounded-2xl flex flex-col items-center justify-center py-8">
              <CardHeader className="flex flex-col items-center justify-center gap-2 w-full">
                <CardTitle className="text-center w-full">Distribución por Clasificación</CardTitle>
                <CardDescription className="text-center text-base w-full mb-2">
                  Proporción de proyectos según su clasificación final
                </CardDescription>
                <Button size="sm" variant="outline" onClick={() => handleExportChart(pieClassifRef, 'grafica-clasificacion.png')}>
                  Exportar Imagen
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center w-full">
                <div ref={pieClassifRef} className="flex flex-col items-center justify-center gap-8 w-full">
                  <ResponsiveContainer width={320} height={320}>
                    <PieChart>
                      <Pie
                        data={Object.entries(stats.classifications).map(([name, value]) => ({ name, value }))}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                      >
                        {Object.entries(stats.classifications).map((entry, index) => (
                          <Cell key={`cell-clasif-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
          */}

          {/* Gráfica de Calor - Matriz de Cumplimiento */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.0 }}
          >
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>Matriz de Cumplimiento por Categoría</CardTitle>
                <CardDescription>
                  Porcentaje de proyectos que cumplen cada criterio de evaluación
                </CardDescription>
              </CardHeader>
              <CardContent>
                <motion.div 
                  id="heatmap"
                  className="space-y-4"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 1.1 }}
                >
                  {heatmapData.map((item, index) => (
                    <motion.div 
                      key={item.categoria}
                      className="flex items-center justify-between p-3 border rounded-lg"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.2 + index * 0.1 }}
                      whileHover={{ scale: 1.02 }}
                    >
                      <div className="flex-1">
                        <div className="font-medium">{item.categoria}</div>
                        <div className="text-sm text-muted-foreground">
                          {item.cumplimiento} de {item.total} proyectos
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="font-medium">{item.porcentaje}%</div>
                          <div className="text-sm text-muted-foreground">Cumplimiento</div>
                        </div>
                        <div className="w-20 h-3 bg-muted rounded-full overflow-hidden">
                          <motion.div 
                            className="h-full rounded-full"
                            style={{ 
                              backgroundColor: item.porcentaje >= 80 ? '#10b981' : 
                                             item.porcentaje >= 50 ? '#f59e0b' : '#ef4444'
                            }}
                            initial={{ width: 0 }}
                            animate={{ width: `${item.porcentaje}%` }}
                            transition={{ delay: 1.3 + index * 0.1, duration: 1 }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        </>
      )}

      {/* Mensaje cuando no hay proyectos */}
      {projects.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="rounded-2xl">
            <CardContent className="text-center py-12">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.6, type: "spring" }}
              >
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              </motion.div>
              <motion.h3 
                className="text-lg font-medium mb-2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
              >
                No hay datos para mostrar
              </motion.h3>
              <motion.p 
                className="text-muted-foreground"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.5 }}
              >
                Agregue algunos proyectos para ver los reportes y análisis
              </motion.p>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Modal de Configuración de Tasa de Cambio */}
      <Dialog open={showExchangeRateModal} onOpenChange={setShowExchangeRateModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Configurar Tasa de Cambio
            </DialogTitle>
            <DialogDescription>
              Configure la tasa de cambio USD/DOP utilizada para los cálculos de conversión en los reportes
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="exchange-rate">Tasa USD/DOP</Label>
              <Input
                id="exchange-rate"
                type="number"
                min="0"
                step="0.01"
                value={exchangeRateInput}
                onChange={(e) => handleExchangeRateChange(e.target.value)}
                placeholder="58.50"
                className="text-lg"
              />
              {exchangeRateError && (
                <p className="text-sm text-red-600">{exchangeRateError}</p>
              )}
              <p className="text-sm text-muted-foreground">
                Tasa actual: 1 USD = {getCurrentExchangeRate()} DOP
              </p>
            </div>
            <div className="flex justify-between gap-2 pt-4">
              <Button
                variant="outline"
                onClick={handleResetExchangeRate}
                className="flex-1"
              >
                Restaurar por Defecto
              </Button>
              <Button
                onClick={handleCloseExchangeRateModal}
                variant="outline"
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSaveExchangeRate}
                className="flex-1"
              >
                Guardar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

