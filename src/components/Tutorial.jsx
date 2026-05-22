import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent } from '@/components/ui/card.jsx'
import { 
  Play, 
  SkipForward, 
  SkipBack, 
  X, 
  HelpCircle, 
  BarChart3, 
  PlusCircle, 
  FileDown, 
  Settings,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Lightbulb,
  Sparkles,
  Star,
  Zap,
  Printer
} from 'lucide-react'
import { Badge } from '@/components/ui/badge.jsx'

const TUTORIAL_STEPS = [
  {
    id: 'welcome',
    title: '¡Bienvenido al Sistema de Evaluación de Proyectos!',
    description: 'Te guiaremos a través de todas las funcionalidades de esta herramienta para evaluar y clasificar proyectos.',
    icon: <HelpCircle className="h-8 w-8" />,
    position: 'center',
    highlight: null,
    color: 'from-blue-500 to-purple-600'
  },
  {
    id: 'dashboard',
    title: 'Dashboard Principal',
    description: 'Aquí puedes ver una vista general de todos tus proyectos, estadísticas y métricas importantes.',
    icon: <BarChart3 className="h-6 w-6" />,
    position: 'top-left',
    highlight: 'dashboard-tab',
    action: 'click',
    color: 'from-emerald-500 to-teal-600'
  },
  {
    id: 'stats-cards',
    title: 'Tarjetas de Estadísticas',
    description: 'Estas tarjetas muestran información clave: total de proyectos, monto total, puntaje promedio y monto promedio.',
    icon: <BarChart3 className="h-6 w-6" />,
    position: 'top',
    highlight: 'stats-cards',
    action: 'observe',
    color: 'from-orange-500 to-red-600'
  },
  {
    id: 'new-project-btn',
    title: 'Crear Nuevo Proyecto',
    description: 'Haz clic en este botón para agregar un nuevo proyecto al sistema. Te llevará al formulario de creación.',
    icon: <PlusCircle className="h-6 w-6" />,
    position: 'bottom-right',
    highlight: 'new-project-btn',
    action: 'click',
    color: 'from-indigo-500 to-blue-600'
  },
  {
    id: 'project-table',
    title: 'Tabla de Proyectos',
    description: 'Aquí puedes ver todos tus proyectos con información detallada: nombre, clasificación, monto, puntaje y más.',
    icon: <BarChart3 className="h-6 w-6" />,
    position: 'bottom',
    highlight: 'project-table',
    action: 'observe',
    color: 'from-purple-500 to-pink-600'
  },
  {
    id: 'filters',
    title: 'Filtros y Búsqueda',
    description: 'Utiliza estos filtros para buscar proyectos específicos por nombre, origen de capital o clasificación.',
    icon: <BarChart3 className="h-6 w-6" />,
    position: 'top',
    highlight: 'filters',
    action: 'observe',
    color: 'from-cyan-500 to-blue-600'
  },
  {
    id: 'reports',
    title: 'Sección de Reportes',
    description: 'Accede a análisis detallados, gráficas y reportes completos de tus proyectos.',
    icon: <FileDown className="h-6 w-6" />,
    position: 'top-left',
    highlight: 'reports-tab',
    action: 'click',
    color: 'from-green-500 to-emerald-600'
  },
  {
    id: 'radar-chart',
    title: 'Análisis Detallado por Proyecto',
    description: 'Esta gráfica radar te permite ver el cumplimiento de cada categoría de evaluación para un proyecto específico.',
    icon: <BarChart3 className="h-6 w-6" />,
    position: 'center',
    highlight: 'radar-chart',
    action: 'observe',
    color: 'from-violet-500 to-purple-600'
  },
  {
    id: 'scatter-chart',
    title: 'Correlación: Monto vs Puntaje',
    description: 'Esta gráfica de dispersión te ayuda a identificar si hay relación entre la inversión y la calidad del proyecto.',
    icon: <BarChart3 className="h-6 w-6" />,
    position: 'center',
    highlight: 'scatter-chart',
    action: 'observe',
    color: 'from-amber-500 to-orange-600'
  },
  {
    id: 'pie-chart',
    title: 'Distribución por Origen de Capital',
    description: 'Visualiza cómo se distribuyen tus proyectos según su fuente de financiamiento.',
    icon: <BarChart3 className="h-6 w-6" />,
    position: 'center',
    highlight: 'pie-chart',
    action: 'observe',
    color: 'from-rose-500 to-pink-600'
  },
  {
    id: 'heatmap',
    title: 'Matriz de Cumplimiento',
    description: 'Identifica qué criterios de evaluación son más difíciles de cumplir para tus proyectos.',
    icon: <BarChart3 className="h-6 w-6" />,
    position: 'center',
    highlight: 'heatmap',
    action: 'observe',
    color: 'from-slate-500 to-gray-600'
  },
  {
    id: 'settings',
    title: 'Configuración',
    description: 'Personaliza las categorías de evaluación y ajusta los pesos según tus necesidades.',
    icon: <Settings className="h-6 w-6" />,
    position: 'top-left',
    highlight: 'settings-tab',
    action: 'click',
    color: 'from-blue-500 to-indigo-600'
  },
  {
    id: 'complete',
    title: '¡Tutorial Completado!',
    description: 'Ya conoces todas las funcionalidades principales del sistema. ¡Estás listo para comenzar a evaluar proyectos!',
    icon: <CheckCircle className="h-8 w-8" />,
    position: 'center',
    highlight: null,
    color: 'from-green-500 to-emerald-600'
  }
]

// Componente de partículas flotantes
const FloatingParticles = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-white/20 rounded-full"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{
            y: [0, -30, 0],
            opacity: [0.2, 0.8, 0.2],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: 3 + Math.random() * 2,
            repeat: Infinity,
            delay: Math.random() * 2,
            ease: "easeInOut"
          }}
        />
      ))}
    </div>
  )
}

export default function Tutorial({ isOpen, onClose, onStepChange }) {
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0)
      setIsPlaying(false)
    }
  }, [isOpen])

  useEffect(() => {
    if (onStepChange) {
      onStepChange(TUTORIAL_STEPS[currentStep])
    }
    
    // Resaltar elemento actual con scroll inteligente
    const currentStepData = TUTORIAL_STEPS[currentStep]
    if (currentStepData.highlight) {
      const element = document.getElementById(currentStepData.highlight)
      if (element) {
        setTimeout(() => {
          // Obtener las dimensiones del viewport
          const viewportHeight = window.innerHeight
          const viewportWidth = window.innerWidth
          
          // Obtener la posición del elemento
          const rect = element.getBoundingClientRect()
          
          // Calcular si el elemento está fuera del viewport
          const isOutOfViewport = 
            rect.top < 100 || // Muy arriba
            rect.bottom > viewportHeight - 100 || // Muy abajo
            rect.left < 50 || // Muy a la izquierda
            rect.right > viewportWidth - 50 // Muy a la derecha
          
          // Si está fuera del viewport, hacer scroll
          if (isOutOfViewport) {
            element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center',
              inline: 'center'
            })
          }
        }, 300)
      }
    }
  }, [currentStep, onStepChange])

  // Listener para ajustar posición de la tarjeta del tutorial cuando el usuario hace scroll
  useEffect(() => {
    const handleScroll = () => {
      // La tarjeta del tutorial se ajustará automáticamente con CSS
      // pero podemos agregar lógica adicional aquí si es necesario
    }

    const handleResize = () => {
      // Forzar recálculo de posición cuando cambie el tamaño de la ventana
      if (isOpen) {
        // Trigger re-render
        setCurrentStep(prev => prev)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleResize, { passive: true })
    
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleResize)
    }
  }, [isOpen])

  const handleStepChange = (newStep) => {
    setCurrentStep(newStep)
    
    // Scroll inteligente para el nuevo paso
    const stepData = TUTORIAL_STEPS[newStep]
    if (stepData.highlight) {
      const element = document.getElementById(stepData.highlight)
      if (element) {
        setTimeout(() => {
          const viewportHeight = window.innerHeight
          const viewportWidth = window.innerWidth
          const rect = element.getBoundingClientRect()
          
          const isOutOfViewport = 
            rect.top < 100 ||
            rect.bottom > viewportHeight - 100 ||
            rect.left < 50 ||
            rect.right > viewportWidth - 50
          
          if (isOutOfViewport) {
            element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center',
              inline: 'center'
            })
          }
        }, 100)
      }
    }
  }

  const nextStep = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      handleStepChange(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 0) {
      handleStepChange(currentStep - 1)
    }
  }

  const skipTutorial = () => {
    onClose()
  }

  const goToStep = (stepIndex) => {
    handleStepChange(stepIndex)
  }

  const calculateOptimalPosition = () => {
    const currentStepData = TUTORIAL_STEPS[currentStep]
    if (!currentStepData.highlight) return { top: '50%', left: '50%' }
    
    const element = document.getElementById(currentStepData.highlight)
    if (!element) {
      return { top: '50%', left: '50%' }
    }
    
    const rect = element.getBoundingClientRect()
    const viewportHeight = window.innerHeight
    const viewportWidth = window.innerWidth
    
    // Dimensiones máximas responsivas
    const cardWidth = Math.min(400, viewportWidth - 40)
    const cardHeight = Math.min(300, viewportHeight - 40)
    
    // Posiciones predefinidas para casos problemáticos
    const fallbackPositions = {
      'filters': { top: '20px', left: '50%' },
      'project-table': { top: `${viewportHeight - cardHeight - 20}px`, left: '50%' },
      'stats-cards': { top: '60%', left: '50%' },
      'new-project-btn': { top: '30%', left: '20px' },
      'reports-tab': { top: '20px', left: '70%' },
      'settings-tab': { top: '20px', left: '80%' },
    }
    if (fallbackPositions[currentStepData.highlight]) {
      return fallbackPositions[currentStepData.highlight]
    }
    
    // Calcular posición óptima
    let top = rect.bottom + 32 // Preferir mostrar debajo del elemento
    let left = rect.left + rect.width / 2 - cardWidth / 2
    
    // Ajustar si se sale por abajo
    if (top + cardHeight > viewportHeight - 20) {
      top = rect.top - cardHeight - 32
    }
    // Si aún se sale por arriba, centrar verticalmente
    if (top < 20) {
      top = (viewportHeight - cardHeight) / 2
    }
    // Ajustar si se sale por la izquierda
    if (left < 20) left = 20
    // Ajustar si se sale por la derecha
    if (left + cardWidth > viewportWidth - 20) left = viewportWidth - cardWidth - 20
    
    return { top: `${top}px`, left: `${left}px`, maxWidth: `${cardWidth}px`, maxHeight: `${cardHeight}px` }
  }

  const togglePlay = () => {
    setIsPlaying(!isPlaying)
  }

  const currentStepData = TUTORIAL_STEPS[currentStep]
  const progress = ((currentStep + 1) / TUTORIAL_STEPS.length) * 100

  const handlePrint = () => {
    window.print();
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
        >
          {/* Overlay con blur para toda la aplicación */}
          <motion.div
            className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          />

          {/* Efecto de blur específico para elementos no resaltados */}
          {currentStepData.highlight && (() => {
            const element = document.getElementById(currentStepData.highlight)
            if (element) {
              const rect = element.getBoundingClientRect()
              return (
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Blur superior */}
                  <div 
                    className="absolute bg-black/10 backdrop-blur-sm"
                    style={{
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: rect.top - 20
                    }}
                  />
                  
                  {/* Blur inferior */}
                  <div 
                    className="absolute bg-black/10 backdrop-blur-sm"
                    style={{
                      top: rect.bottom + 20,
                      left: 0,
                      width: '100%',
                      height: window.innerHeight - rect.bottom - 20
                    }}
                  />
                  
                  {/* Blur izquierdo */}
                  <div 
                    className="absolute bg-black/10 backdrop-blur-sm"
                    style={{
                      top: rect.top - 20,
                      left: 0,
                      width: rect.left - 20,
                      height: rect.height + 40
                    }}
                  />
                  
                  {/* Blur derecho */}
                  <div 
                    className="absolute bg-black/10 backdrop-blur-sm"
                    style={{
                      top: rect.top - 20,
                      left: rect.right + 20,
                      width: window.innerWidth - rect.right - 20,
                      height: rect.height + 40
                    }}
                  />
                </motion.div>
              )
            }
            return null
          })()}

          {/* Partículas flotantes */}
          <FloatingParticles />

          {/* Resaltado del elemento actual */}
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {/* Resaltado del elemento actual con efectos mejorados */}
            {currentStepData.highlight && (() => {
              const element = document.getElementById(currentStepData.highlight)
              if (element) {
                const rect = element.getBoundingClientRect()
                return (
                  <>
                    {/* Resaltado principal */}
                    <motion.div
                      className="absolute border-2 border-blue-400 rounded-xl shadow-2xl bg-blue-500/5 backdrop-blur-sm"
                      style={{
                        top: rect.top - 8,
                        left: rect.left - 8,
                        width: rect.width + 16,
                        height: rect.height + 16,
                        zIndex: 10
                      }}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ 
                        scale: [1, 1.05, 1],
                        opacity: [0.3, 0.8, 0.3]
                      }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                    />
                    
                    {/* Efecto de pulso exterior */}
                    <motion.div
                      className="absolute border border-blue-300/50 rounded-xl"
                      style={{
                        top: rect.top - 16,
                        left: rect.left - 16,
                        width: rect.width + 32,
                        height: rect.height + 32,
                        zIndex: 9
                      }}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ 
                        scale: [1, 1.2, 1],
                        opacity: [0.5, 0, 0.5]
                      }}
                      transition={{ 
                        duration: 2.5,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: 0.5
                      }}
                    />

                    {/* Partículas alrededor del elemento */}
                    {[...Array(6)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute w-1 h-1 bg-blue-400 rounded-full"
                        style={{
                          top: rect.top + rect.height / 2,
                          left: rect.left + rect.width / 2,
                          zIndex: 11
                        }}
                        animate={{
                          x: [0, Math.cos(i * 60 * Math.PI / 180) * 50],
                          y: [0, Math.sin(i * 60 * Math.PI / 180) * 50],
                          opacity: [0, 1, 0],
                          scale: [0, 1, 0]
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          delay: i * 0.2,
                          ease: "easeInOut"
                        }}
                      />
                    ))}
                  </>
                )
              }
              return null
            })()}
          </motion.div>

          {/* Tarjeta del tutorial mejorada con posicionamiento inteligente */}
          <motion.div
            className="fixed z-50 pointer-events-auto"
            style={{
              ...calculateOptimalPosition(),
              transform: 'translate(-50%, -50%)',
              maxWidth: '90vw',
              maxHeight: '80vh'
            }}
            initial={{ scale: 0.8, opacity: 0, y: 30, rotateX: -15 }}
            animate={{ scale: 1, opacity: 1, y: 0, rotateX: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 30, rotateX: 15 }}
            transition={{ 
              duration: 0.5, 
              type: "spring",
              stiffness: 100,
              damping: 15
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Card className="relative overflow-hidden border-0 shadow-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl">
              {/* Fondo con gradiente */}
              <div className={`absolute inset-0 bg-gradient-to-br ${currentStepData.color} opacity-5`} />
              
              {/* Barra de progreso mejorada */}
              <motion.div
                className="absolute top-0 left-0 h-1 bg-gradient-to-r from-blue-500 to-purple-600"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />

              <CardContent className="p-8 relative">
                {/* Header mejorado */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <motion.div
                      className={`p-3 rounded-xl bg-gradient-to-br ${currentStepData.color} text-white shadow-lg`}
                      initial={{ rotate: -180, opacity: 0, scale: 0.5 }}
                      animate={{ rotate: 0, opacity: 1, scale: 1 }}
                      transition={{ duration: 0.6, type: "spring" }}
                      whileHover={{ scale: 1.1, rotate: 5 }}
                    >
                      {currentStepData.icon}
                    </motion.div>
                    <div className="flex flex-col">
                      <Badge variant="outline" className="text-xs w-fit">
                        {currentStep + 1} de {TUTORIAL_STEPS.length}
                      </Badge>
                      <motion.div
                        className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1 mt-2"
                        initial={{ width: 0 }}
                        animate={{ width: '100%' }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                      >
                        <motion.div
                          className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.8, delay: 0.5 }}
                        />
                      </motion.div>
                    </div>
                  </div>
                  <motion.div
                    initial={{ scale: 0, rotate: 180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={onClose}
                      className="text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </motion.div>
                </div>

                {/* Contenido mejorado */}
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, x: 30, y: 10 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  exit={{ opacity: 0, x: -30, y: -10 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="space-y-6"
                >
                  <motion.h3
                    className="text-xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 dark:from-slate-200 dark:to-slate-400 bg-clip-text text-transparent"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1, duration: 0.4 }}
                  >
                    {currentStepData.title}
                  </motion.h3>
                  
                  <motion.p
                    className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.4 }}
                  >
                    {currentStepData.description}
                  </motion.p>

                  {/* Indicador de acción mejorado */}
                  {currentStepData.action && (
                    <motion.div
                      className={`flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r ${currentStepData.color} bg-opacity-10 border border-current border-opacity-20`}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3, duration: 0.4 }}
                    >
                      <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <Lightbulb className="h-5 w-5 text-blue-600" />
                      </motion.div>
                      <span className="text-sm font-medium text-blue-700 dark:text-blue-300 capitalize">
                        {currentStepData.action === 'click' ? 'Haz clic en el elemento resaltado' : 'Observa el elemento resaltado'}
                      </span>
                    </motion.div>
                  )}
                </motion.div>

                {/* Indicadores de paso */}
                <motion.div
                  className="flex items-center justify-center gap-2 mt-6"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.4 }}
                >
                  {TUTORIAL_STEPS.map((_, index) => (
                    <motion.button
                      key={index}
                      onClick={() => goToStep(index)}
                      className={`w-2 h-2 rounded-full transition-all duration-300 ${
                        index === currentStep 
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 scale-125' 
                          : 'bg-slate-300 dark:bg-slate-600 hover:bg-slate-400 dark:hover:bg-slate-500'
                      }`}
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                    />
                  ))}
                </motion.div>

                {/* Controles mejorados */}
                <div className="flex items-center justify-between mt-8">
                  <div className="flex items-center gap-2">
                    <motion.div
                      initial={{ scale: 0, rotate: -90 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ duration: 0.4, delay: 0.4 }}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={prevStep}
                        disabled={currentStep === 0}
                        className="rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <SkipBack className="h-4 w-4" />
                      </Button>
                    </motion.div>
                    
                    <motion.div
                      initial={{ scale: 0, rotate: 90 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ duration: 0.4, delay: 0.5 }}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={togglePlay}
                        className="rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {isPlaying ? <SkipForward className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </Button>
                    </motion.div>
                  </div>

                  <div className="flex items-center gap-3">
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.4, delay: 0.6 }}
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={skipTutorial}
                        className="text-muted-foreground hover:text-foreground rounded-full"
                      >
                        Omitir
                      </Button>
                    </motion.div>
                    
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.4, delay: 0.7 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Button
                        onClick={nextStep}
                        className={`flex items-center gap-2 bg-gradient-to-r ${currentStepData.color} hover:shadow-lg rounded-full text-white border-0`}
                      >
                        {currentStep === TUTORIAL_STEPS.length - 1 ? (
                          <>
                            <CheckCircle className="h-4 w-4" />
                            Finalizar
                          </>
                        ) : (
                          <>
                            Siguiente
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </Button>
                    </motion.div>
                  </div>
                </div>

                <div className="flex justify-end mb-2 no-print">
                  <Button
                    variant="outline"
                    onClick={handlePrint}
                    className="rounded-xl"
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Imprimir
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

{/* Print styles */}
<style jsx>{`
  @media print {
    .no-print {
      display: none !important;
    }
    
    body {
      -webkit-print-color-adjust: exact;
      color-adjust: exact;
    }
    
    .container {
      max-width: none !important;
      padding: 0 !important;
    }
    
    .rounded-2xl,
    .rounded-xl {
      border-radius: 0 !important;
    }
    
    .shadow-md {
      box-shadow: none !important;
    }
  }
`}</style> 