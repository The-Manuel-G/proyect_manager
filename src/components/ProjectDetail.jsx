import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Separator } from '@/components/ui/separator.jsx'
import { ArrowLeft, Calendar, DollarSign, Building, Target, Star } from 'lucide-react'
import { calculateProjectScore, getClassificationColor } from '../lib/calculations'

export default function ProjectDetail({ project, categories, onBack, onUpdateProject }) {
  if (!project) return null

  const scores = calculateProjectScore(project.evaluations, categories)

  // Función para cambiar el valor de una evaluación
  const toggleEvaluation = (evaluationKey) => {
    console.log('Toggling evaluation:', evaluationKey, 'Current value:', project.evaluations[evaluationKey])
    
    const currentValue = project.evaluations[evaluationKey] || 0
    const newValue = currentValue === 1 ? 0 : 1
    
    const updatedEvaluations = {
      ...project.evaluations,
      [evaluationKey]: newValue
    }

    const updatedProject = {
      ...project,
      evaluations: updatedEvaluations,
      fechaModificacion: new Date().toISOString()
    }

    console.log('Updated project:', updatedProject)

    // Llamar a la función de actualización si está disponible
    if (onUpdateProject) {
      try {
        onUpdateProject(project.id, updatedProject)
        console.log('Project updated successfully')
      } catch (error) {
        console.error('Error updating project:', error)
      }
    } else {
      console.warn('onUpdateProject function not available')
    }
  }
  
  // Organizar las evaluaciones por dimensión
  const evaluationsByDimension = Object.entries(project.evaluations || {}).reduce((acc, [key, value]) => {
    const category = categories[key]
    if (category) {
      if (!acc[category.dimension]) {
        acc[category.dimension] = []
      }
      acc[category.dimension].push({
        key,
        name: category.name,
        weight: category.weight,
        value: value || 0
      })
    }
    return acc
  }, {})

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header con botón de regreso */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          onClick={onBack}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al Dashboard
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
            Detalles del Proyecto
          </h2>
          <p className="text-slate-600 dark:text-slate-400">
            Información completa y evaluación detallada
          </p>
        </div>
      </div>

      {/* Información general */}
      <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-blue-700 dark:text-blue-300">
            <Building className="h-5 w-5" />
            {project.nombre}
          </CardTitle>
          <CardDescription className="text-blue-600 dark:text-blue-400">
            {project.descripcion}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-center gap-3">
              <DollarSign className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Monto</p>
                <p className="text-xl font-bold text-green-600">
                  ${(project.monto || 0).toLocaleString()}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Año</p>
                <p className="text-xl font-bold text-purple-600">
                  {project.año || 'N/A'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Target className="h-5 w-5 text-amber-600" />
              <div>
                <p className="text-sm text-muted-foreground">Origen del Capital</p>
                <Badge variant="outline" className="mt-1">
                  {project.origenCapital === 'Propio' ? 'SICORP' : project.origenCapital}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resultados de evaluación */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border-emerald-200 dark:border-emerald-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <Star className="h-4 w-4" />
              Puntaje Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              {scores.total.toFixed(1)}%
            </div>
            <Badge className={getClassificationColor(scores.classification)} >
              {scores.classification}
            </Badge>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border-blue-200 dark:border-blue-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300">
              Continuidad Operativa (70%)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {scores.continuidad.toFixed(1)}%
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 border-violet-200 dark:border-violet-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-violet-700 dark:text-violet-300">
              Gestión de Riesgo (30%)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-violet-600 dark:text-violet-400">
              {scores.gestion.toFixed(1)}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Evaluaciones detalladas */}
      <div className="space-y-6">
        {Object.entries(evaluationsByDimension).map(([dimension, evaluations]) => (
          <Card key={dimension} className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="capitalize">
                {dimension === 'continuidad' ? 'Continuidad Operativa' : 'Gestión de Riesgo'}
              </CardTitle>
              <CardDescription>
                Evaluaciones de la dimensión {dimension === 'continuidad' ? 'Continuidad Operativa (70%)' : 'Gestión de Riesgo (30%)'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {evaluations.map((evaluation) => (
                  <div key={evaluation.key} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors">
                    <div className="flex-1">
                      <div className="font-medium text-slate-700 dark:text-slate-300">
                        {evaluation.name}
                      </div>
                      <div className="text-sm text-slate-500 dark:text-slate-400">
                        Peso: {evaluation.weight}%
                      </div>
                    </div>
                    <div className="text-right">
                      <button
                        onClick={() => toggleEvaluation(evaluation.key)}
                        className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 cursor-pointer shadow-sm hover:shadow-md ${
                          evaluation.value === 1 
                            ? 'bg-green-100 hover:bg-green-200 focus:ring-green-500 dark:bg-green-900/30 dark:hover:bg-green-900/50 border border-green-200 dark:border-green-700' 
                            : 'bg-red-100 hover:bg-red-200 focus:ring-red-500 dark:bg-red-900/30 dark:hover:bg-red-900/50 border border-red-200 dark:border-red-700'
                        }`}
                        title={`Click para cambiar a ${evaluation.value === 1 ? 'No' : 'Sí'}`}
                      >
                        <div className={`text-xl font-bold ${evaluation.value === 1 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {evaluation.value === 1 ? 'Sí' : 'No'}
                        </div>
                        <div className={`w-4 h-4 rounded-full ${evaluation.value === 1 ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Información adicional */}
      {(project.fechaCreacion || project.fechaModificacion) && (
        <Card className="bg-slate-50 dark:bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-lg">Información del Sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {project.fechaCreacion && (
                <div>
                  <span className="font-medium text-slate-600 dark:text-slate-400">Creado:</span>
                  <p className="text-slate-700 dark:text-slate-300">
                    {new Date(project.fechaCreacion).toLocaleString()}
                  </p>
                </div>
              )}
              {project.fechaModificacion && (
                <div>
                  <span className="font-medium text-slate-600 dark:text-slate-400">Última actualización:</span>
                  <p className="text-slate-700 dark:text-slate-300">
                    {new Date(project.fechaModificacion).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </motion.div>
  )
}
