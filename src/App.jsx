import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { PlusCircle, FileDown, Settings as SettingsIcon, BarChart3, Moon, Sun, HelpCircle, ChevronUp } from 'lucide-react'
import { Dashboard } from './components/Dashboard'
import ProjectForm from './components/ProjectForm'
import ProjectDetail from './components/ProjectDetail'
import Reports from './components/Reports'
import Settings from './components/Settings'
import Tutorial from './components/Tutorial'
import { useLocalStorage } from './hooks/useLocalStorage'
import { calculateProjectScore, getClassification } from './lib/calculations'
import ProjectMassUpload from './components/ProjectMassUpload'
import './App.css'

// Configuración inicial de categorías y pesos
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

const DIMENSION_WEIGHTS = {
  continuidad: 70,
  gestion: 30
}

function App() {
  const [projects, setProjects] = useLocalStorage('projects', [])
  const [categories, setCategories] = useLocalStorage('categories', DEFAULT_CATEGORIES)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [darkMode, setDarkMode] = useState(false)
  const [showPercentages, setShowPercentages] = useState(true)
  const [editingProject, setEditingProject] = useState(null)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [showTutorial, setShowTutorial] = useState(false)
  const [showMassUpload, setShowMassUpload] = useState(false)
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [viewingProject, setViewingProject] = useState(null)
  const [showScrollToTop, setShowScrollToTop] = useState(false)
  const [currentView, setCurrentView] = useState('main') // 'main' | 'newProject' | 'massUpload' | 'viewProject'

  // Función para manejar la carga masiva
  const handleMassUpload = async (projectsData) => {
    try {
      const processedProjects = projectsData.map((project, index) => {
        // Asegurar que todos los campos sean strings o valores por defecto apropiados
        const newProject = {
          id: Date.now() + Math.random() + index,
          nombre: String(project.Nombre || `Proyecto sin nombre ${index + 1}`),
          descripcion: String(project.Descripción || project.Descripcion || ''),
          descripcionAdicional: String(project.Descripción2 || project.Descripcion2 || ''),
          monto: parseFloat(project.Monto) || 0,
          moneda: String(project.Moneda || 'USD'),
          año: parseInt(project.Año) || new Date().getFullYear(),
          tipo: String(project.Tipo || 'Desarrollo'),
          origenCapital: String(project.Origen || 'Interno'),
          clasificacion: String(project.Clasificación || project.Clasificacion || 'Media'),
          presupuestoRequerido: parseFloat(project['Presupuesto Requiere']) || 0,
          presupuestoAsignado: parseFloat(project['Presupuesto Asignado']) || 0,
          fechaCreacion: new Date().toISOString(),
          fechaModificacion: new Date().toISOString(),
          evaluations: {}
        }

        // Inicializar evaluaciones con 0 para todas las categorías
        Object.keys(categories).forEach(key => {
          newProject.evaluations[key] = 0
        })

        // Calcular puntaje
        newProject.puntaje = calculateProjectScore(newProject.evaluations, categories)
        newProject.clasificacion = getClassification(newProject.puntaje)

        return newProject
      })

      // Guardar en historial antes de agregar
      saveToHistory()
      
      // Agregar proyectos al estado
      setProjects(prevProjects => [...prevProjects, ...processedProjects])
      
      return processedProjects
    } catch (error) {
      console.error('Error en carga masiva:', error)
      throw error
    }
  }

  // Función para agregar un proyecto individual
  const addProject = (projectData) => {
    console.log('➕ App: Agregando nuevo proyecto:', projectData)
    saveToHistory()
    const newProject = {
      ...projectData,
      id: Date.now() + Math.random(),
      fechaCreacion: new Date().toISOString(),
      fechaModificacion: new Date().toISOString(),
      puntaje: calculateProjectScore(projectData.evaluations, categories),
      clasificacion: getClassification(calculateProjectScore(projectData.evaluations, categories))
    }
    console.log('💾 App: Nuevo proyecto creado con scores:', newProject)
    setProjects(prevProjects => [...prevProjects, newProject])
    setCurrentView('main')
    setActiveTab('dashboard')
    setEditingProject(null)
  }

  // Función para editar un proyecto
  const handleEditProject = (project) => {
    setEditingProject(project)
    setCurrentView('newProject')
  }

  // Función para actualizar un proyecto (desde formulario)
  const handleUpdateProject = (projectId, updatedProject) => {
    console.log('🔄 App: Actualizando proyecto desde formulario:', projectId, updatedProject)
    saveToHistory()
    
    const projectWithScore = {
      ...updatedProject,
      id: projectId,
      fechaModificacion: new Date().toISOString(),
      puntaje: calculateProjectScore(updatedProject.evaluations, categories),
      clasificacion: getClassification(calculateProjectScore(updatedProject.evaluations, categories))
    }
    
    console.log('💾 App: Proyecto actualizado desde formulario con scores:', projectWithScore)
    
    setProjects(prevProjects => 
      prevProjects.map(p => p.id === projectId ? projectWithScore : p)
    )
    setCurrentView('main')
    setActiveTab('dashboard')
    setEditingProject(null)
  }

  // Función para actualizar un proyecto sin salir del detalle
  const handleUpdateProjectInPlace = (projectId, updatedProject) => {
    console.log('🔄 App: Actualizando proyecto in-place:', projectId, updatedProject)
    saveToHistory()
    
    const projectWithScore = {
      ...updatedProject,
      id: projectId,
      fechaModificacion: new Date().toISOString(),
      puntaje: calculateProjectScore(updatedProject.evaluations, categories),
      clasificacion: getClassification(calculateProjectScore(updatedProject.evaluations, categories))
    }
    
    console.log('💾 App: Proyecto actualizado con scores:', projectWithScore)
    
    setProjects(prevProjects => 
      prevProjects.map(p => p.id === projectId ? projectWithScore : p)
    )
    
    // Actualizar también el proyecto que se está viendo
    setViewingProject(projectWithScore)
  }

  // Función para cancelar el formulario de proyecto
  const handleCancelProject = () => {
    setCurrentView('main')
    setEditingProject(null)
  }

  // Función para ir a nuevo proyecto
  const handleNewProject = () => {
    setEditingProject(null)
    setCurrentView('newProject')
  }

  // Función para ir a carga masiva
  const handleOpenMassUpload = () => {
    setCurrentView('massUpload')
  }

  // Función para manejar la carga masiva (cuando se completa)
  const handleMassUploadComplete = (projectsData) => {
    handleMassUpload(projectsData)
    setCurrentView('main')
    setActiveTab('dashboard')
  }

  // Función para cancelar carga masiva
  const handleCancelMassUpload = () => {
    setCurrentView('main')
  }

  // Función para eliminar un proyecto
  const handleDeleteProject = (projectId) => {
    saveToHistory()
    setProjects(projects.filter(p => p.id !== projectId))
  }

  // Función para guardar estado en historial
  const saveToHistory = () => {
    const newHistory = history.slice(0, historyIndex + 1)
    newHistory.push([...projects])
    setHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
  }

  // Función para deshacer
  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1)
      setProjects(history[historyIndex - 1])
    }
  }

  // Función para rehacer
  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1)
      setProjects(history[historyIndex + 1])
    }
  }

  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  // Función para manejar scroll to top
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Detectar scroll para mostrar botón "Volver arriba"
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollToTop(window.pageYOffset > 300)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Función para ver detalles de un proyecto
  const handleViewProject = (project) => {
    console.log('👁️ App: Abriendo vista de proyecto:', project.nombre)
    setViewingProject(project)
    setCurrentView('viewProject')
  }

  // Función para cerrar la vista de detalles
  const handleCloseProjectDetail = () => {
    setCurrentView('main')
    setViewingProject(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Fondo decorativo */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-400/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-400/5 rounded-full blur-3xl"></div>
      </div>

      <header className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-40">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <motion.h1 
                className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                Evaluador de Proyectos
              </motion.h1>
              <motion.p 
                className="text-muted-foreground mt-1"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                Evaluación y clasificación de proyectos por dimensiones
              </motion.p>
            </motion.div>
            
            <motion.div 
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              
            </motion.div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          {/* Vista principal con tabs */}
          {currentView === 'main' && (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-8 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-lg p-1 shadow-lg">
                <TabsTrigger 
                  value="dashboard" 
                  className="relative data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-300 rounded-md font-medium"
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Dashboard
                </TabsTrigger>
                <TabsTrigger 
                  value="reports" 
                  className="relative data-[state=active]:bg-green-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-300 rounded-md font-medium"
                >
                  <FileDown className="h-4 w-4 mr-2" />
                  Reportes
                </TabsTrigger>
                <TabsTrigger 
                  value="settings" 
                  className="relative data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-300 rounded-md font-medium"
                >
                  <SettingsIcon className="h-4 w-4 mr-2" />
                  Configuración
                </TabsTrigger>
              </TabsList>

              <TabsContent value="dashboard">
                <Dashboard
                  projects={projects}
                  categories={categories}
                  showPercentages={showPercentages}
                  onTogglePercentages={setShowPercentages}
                  onEditProject={handleEditProject}
                  onDeleteProject={handleDeleteProject}
                  onUpdateProject={handleUpdateProjectInPlace}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  canUndo={canUndo}
                  canRedo={canRedo}
                  onNewProject={handleNewProject}
                  onOpenMassUpload={handleOpenMassUpload}
                  onViewProject={handleViewProject}
                />
              </TabsContent>

              <TabsContent value="reports">
                <Reports projects={projects} categories={categories} />
              </TabsContent>

              <TabsContent value="settings">
                <Settings
                  categories={categories}
                  onUpdateCategories={setCategories}
                />
              </TabsContent>
            </Tabs>
          )}

          {/* Vista de formulario de proyecto como página completa */}
          {currentView === 'newProject' && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="mb-6">
                <Button
                  variant="outline"
                  onClick={handleCancelProject}
                  className="flex items-center gap-2"
                >
                  ← Volver al Dashboard
                </Button>
              </div>
              <ProjectForm
                project={editingProject}
                categories={categories}
                onSave={editingProject ? handleUpdateProject : addProject}
                onCancel={handleCancelProject}
              />
            </motion.div>
          )}

          {/* Vista de carga masiva como página completa */}
          {currentView === 'massUpload' && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="mb-6">
                <Button
                  variant="outline"
                  onClick={handleCancelMassUpload}
                  className="flex items-center gap-2"
                >
                  ← Volver al Dashboard
                </Button>
              </div>
              <ProjectMassUpload 
                onProjectsUpload={handleMassUploadComplete}
                onCancel={handleCancelMassUpload}
              />
            </motion.div>
          )}

          {/* Vista de detalles del proyecto como página completa */}
          {currentView === 'viewProject' && viewingProject && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <ProjectDetail
                project={viewingProject}
                categories={categories}
                onBack={handleCloseProjectDetail}
                onUpdateProject={handleUpdateProjectInPlace}
              />
            </motion.div>
          )}
        </motion.div>
      </main>

      {/* Botón flotante "Volver arriba" */}
      {showScrollToTop && (
        <motion.div
          className="fixed bottom-4 right-4 z-50"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.3 }}
        >
          <Button
            onClick={scrollToTop}
            className="bg-blue-600 text-white rounded-full shadow-lg p-3 hover:bg-blue-700 transition-all duration-300"
            aria-label="Volver arriba"
          >
            <motion.div
              animate={{ y: [0, -2, 0] }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <ChevronUp className="h-6 w-6" />
            </motion.div>
          </Button>
        </motion.div>
      )}

      {/* Modales */}
      {showTutorial && (
        <Tutorial onClose={() => setShowTutorial(false)} />
      )}
    </div>
  )
}

export default App
