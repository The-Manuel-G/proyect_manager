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

  // Función para manejar la carga masiva
  const handleMassUpload = async (projectsData) => {
    try {
      const processedProjects = projectsData.map(project => {
        const newProject = {
          id: Date.now() + Math.random(),
          nombre: project.Nombre || 'Proyecto sin nombre',
          descripcion: project.Descripción || project.Descripcion || '',
          descripcion2: project.Descripción2 || project.Descripcion2 || '',
          monto: parseFloat(project.Monto) || 0,
          moneda: project.Moneda || 'USD',
          año: parseInt(project.Año) || new Date().getFullYear(),
          tipo: project.Tipo || 'Desarrollo',
          origen: project.Origen || 'Interno',
          clasificacion: project.Clasificación || project.Clasificacion || 'Media',
          presupuestoRequiere: parseFloat(project['Presupuesto Requiere']) || 0,
          presupuestoAsignado: parseFloat(project['Presupuesto Asignado']) || 0,
          fechaCreacion: new Date().toISOString(),
          fechaModificacion: new Date().toISOString(),
          evaluations: {
            continuidad: false,
            gestion: false
          },
          scores: {}
        }

        // Calcular puntaje
        newProject.puntaje = calculateProjectScore(newProject, categories)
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
  const addProject = (project) => {
    saveToHistory()
    const newProject = {
      ...project,
      id: Date.now() + Math.random(),
      fechaCreacion: new Date().toISOString(),
      fechaModificacion: new Date().toISOString(),
      puntaje: calculateProjectScore(project, categories),
      clasificacion: getClassification(calculateProjectScore(project, categories))
    }
    setProjects([...projects, newProject])
    setShowProjectForm(false)
    setEditingProject(null)
  }

  // Función para editar un proyecto
  const handleEditProject = (project) => {
    setEditingProject(project)
    setShowProjectForm(true)
  }

  // Función para actualizar un proyecto
  const handleUpdateProject = (updatedProject) => {
    saveToHistory()
    const projectWithScore = {
      ...updatedProject,
      fechaModificacion: new Date().toISOString(),
      puntaje: calculateProjectScore(updatedProject, categories),
      clasificacion: getClassification(calculateProjectScore(updatedProject, categories))
    }
    setProjects(projects.map(p => p.id === updatedProject.id ? projectWithScore : p))
    setShowProjectForm(false)
    setEditingProject(null)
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 relative overflow-hidden">
      {/* Fondo decorativo mejorado */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-indigo-400/20 to-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-purple-400/10 to-pink-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-20 right-20 w-32 h-32 bg-gradient-to-br from-yellow-400/15 to-orange-500/15 rounded-full blur-2xl animate-bounce" style={{ animationDuration: '3s' }}></div>
        <div className="absolute bottom-20 left-20 w-40 h-40 bg-gradient-to-tr from-green-400/15 to-teal-500/15 rounded-full blur-2xl animate-bounce" style={{ animationDuration: '4s', animationDelay: '0.5s' }}></div>
      </div>

      <header className="border-b bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="flex items-center gap-4"
            >
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                <BarChart3 className="h-8 w-8 text-white" />
              </div>
              <div>
                <motion.h1 
                  className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                >
                  Evaluador de Proyectos
                </motion.h1>
                <motion.p 
                  className="text-muted-foreground mt-1 font-medium"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                >
                  Evaluación y clasificación de proyectos por dimensiones
                </motion.p>
              </div>
            </motion.div>
            
            <motion.div 
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              {/* Espacio reservado para futuras funcionalidades */}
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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-8 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-700 border-0 shadow-lg rounded-xl p-2 backdrop-blur-md">
              <TabsTrigger 
                value="dashboard" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-lg transition-all duration-300 font-medium px-4 py-2"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger 
                value="reports" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-600 data-[state=active]:to-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-lg transition-all duration-300 font-medium px-4 py-2"
              >
                <FileDown className="h-4 w-4 mr-2" />
                Reportes
              </TabsTrigger>
              <TabsTrigger 
                value="settings" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg rounded-lg transition-all duration-300 font-medium px-4 py-2"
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
                onUpdateProject={handleUpdateProject}
                onUndo={handleUndo}
                onRedo={handleRedo}
                canUndo={canUndo}
                canRedo={canRedo}
                onNewProject={() => {
                  setEditingProject(null)
                  setShowProjectForm(true)
                }}
                onOpenMassUpload={() => setShowMassUpload(true)}
                onOpenTutorial={() => setShowTutorial(true)}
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
      {showProjectForm && (
        <ProjectForm
          project={editingProject}
          categories={categories}
          onSubmit={editingProject ? handleUpdateProject : addProject}
          onClose={() => {
            setShowProjectForm(false)
            setEditingProject(null)
          }}
        />
      )}

      {viewingProject && (
        <ProjectDetail
          project={viewingProject}
          categories={categories}
          onClose={() => setViewingProject(null)}
          onEdit={() => {
            setEditingProject(viewingProject)
            setViewingProject(null)
            setShowProjectForm(true)
          }}
        />
      )}

      {showTutorial && (
        <Tutorial onClose={() => setShowTutorial(false)} />
      )}

      {showMassUpload && (
        <ProjectMassUpload 
          onProjectsUpload={(projects) => {
            handleMassUpload(projects)
            setShowMassUpload(false)
          }}
          onClose={() => setShowMassUpload(false)}
        />
      )}
    </div>
  )
}

export default App
