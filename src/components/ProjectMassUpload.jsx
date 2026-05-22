import { useState } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { ScrollArea } from '@/components/ui/scroll-area.jsx'
import { motion } from 'framer-motion'
import { Upload, FileSpreadsheet, Eye, EyeOff, CheckCircle, AlertCircle, Download, Edit3 } from 'lucide-react'
import * as XLSX from 'xlsx'

export default function ProjectMassUpload({ onProjectsUpload, onCancel }) {
  const [successMessage, setSuccessMessage] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)
  const [projects, setProjects] = useState([])
  const [isUploading, setIsUploading] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [viewMode, setViewMode] = useState('table') // 'table' | 'cards'
  const [expandedRows, setExpandedRows] = useState(new Set())

  const handleExcelUpload = (e) => {
    setSuccessMessage(null)
    setErrorMessage(null)
    setIsUploading(true)
    const file = e.target.files[0]
    if (!file) {
      setIsUploading(false)
      return
    }
    
    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' })
        
        if (rows.length === 0) throw new Error('El archivo no contiene datos.')
        
        // Validar que exista la columna "Nombre"
        if (!Object.keys(rows[0]).includes('Nombre')) {
          throw new Error('El archivo debe contener la columna "Nombre".')
        }
        
        setProjects(rows)
        setShowPreview(true)
        setSuccessMessage(`¡${rows.length} proyectos cargados y listos para revisión!`)
        
      } catch (err) {
        setErrorMessage('Error al leer el archivo: ' + err.message)
      } finally {
        setIsUploading(false)
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const handleEditProject = (index, field, value) => {
    const updatedProjects = [...projects]
    updatedProjects[index][field] = value
    setProjects(updatedProjects)
  }

  const toggleRowExpansion = (index) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedRows(newExpanded)
  }

  const handleConfirmUpload = async () => {
    setIsUploading(true)
    setSuccessMessage(null)
    setErrorMessage(null)
    
    if (onProjectsUpload) {
      try {
        await onProjectsUpload(projects)
        setSuccessMessage(`✅ ${projects.length} proyectos creados exitosamente.`)
        setProjects([])
        setShowPreview(false)
        
        // Si hay función onCancel, redirigir después de un breve delay
        if (onCancel) {
          setTimeout(() => {
            onCancel()
          }, 2000) // 2 segundos para que el usuario vea el mensaje de éxito
        }
      } catch (uploadError) {
        setErrorMessage('❌ Error al crear los proyectos: ' + uploadError.message)
      }
    } else {
      setErrorMessage('❌ No se proporcionó una función para crear proyectos.')
    }
    setIsUploading(false)
  }

  const requiredColumns = [
    'Nombre', 'Monto', 'Año', 'Puntaje', 'Origen', 'Clasificación', 'Tipo', 'Presupuesto Requiere', 'Presupuesto Asignado',
    'Descripción2', 'Descripción', 'Moneda'
  ]

  const filteredColumns = projects.length > 0 
    ? Array.from(new Set([
        ...requiredColumns,
        ...Object.keys(projects[0]).filter((col) => projects.some((row) => typeof row[col] === 'string' && row[col].trim() !== ''))
      ]))
    : requiredColumns

  const isLongText = (text) => {
    return typeof text === 'string' && text.length > 50
  }

  const truncateText = (text, maxLength = 50) => {
    if (typeof text !== 'string') return text
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
  }

  const renderProjectCard = (project, index) => (
    <motion.div
      key={index}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card className="mb-4 hover:shadow-lg transition-shadow duration-200">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg text-blue-700">
              {project.Nombre || `Proyecto ${index + 1}`}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleRowExpansion(index)}
              className="text-blue-600"
            >
              <Edit3 className="h-4 w-4" />
            </Button>
          </div>
          <CardDescription>
            {project.Tipo} - {project.Año} - {project.Moneda} {project.Monto?.toLocaleString()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredColumns.slice(0, 6).map((col) => (
              <div key={col} className="space-y-1">
                <Label className="text-sm font-medium text-gray-600">{col}</Label>
                {expandedRows.has(index) ? (
                  col.toLowerCase().includes('descripcion') ? (
                    <Textarea
                      value={project[col] || ''}
                      onChange={(e) => handleEditProject(index, col, e.target.value)}
                      className="min-h-[80px]"
                      placeholder={`Ingrese ${col.toLowerCase()}`}
                    />
                  ) : (
                    <Input
                      value={project[col] || ''}
                      onChange={(e) => handleEditProject(index, col, e.target.value)}
                      placeholder={`Ingrese ${col.toLowerCase()}`}
                    />
                  )
                ) : (
                  <div className="p-2 bg-gray-50 rounded border text-sm">
                    {isLongText(project[col]) ? truncateText(project[col]) : (project[col] || 'Sin datos')}
                  </div>
                )}
              </div>
            ))}
          </div>
          {expandedRows.has(index) && filteredColumns.length > 6 && (
            <div className="mt-4 pt-4 border-t">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredColumns.slice(6).map((col) => (
                  <div key={col} className="space-y-1">
                    <Label className="text-sm font-medium text-gray-600">{col}</Label>
                    {col.toLowerCase().includes('descripcion') ? (
                      <Textarea
                        value={project[col] || ''}
                        onChange={(e) => handleEditProject(index, col, e.target.value)}
                        className="min-h-[80px]"
                        placeholder={`Ingrese ${col.toLowerCase()}`}
                      />
                    ) : (
                      <Input
                        value={project[col] || ''}
                        onChange={(e) => handleEditProject(index, col, e.target.value)}
                        placeholder={`Ingrese ${col.toLowerCase()}`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )

  const renderTableView = () => (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <ScrollArea className="h-[600px]">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gradient-to-r from-blue-50 to-indigo-50 sticky top-0 z-10">
              <tr>
                {filteredColumns.map((col) => (
                  <th key={col} className="px-4 py-3 text-left text-sm font-semibold text-blue-700 border-b border-blue-200 min-w-[150px]">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {projects.map((row, idx) => (
                <motion.tr 
                  key={idx} 
                  className="hover:bg-blue-50 transition-colors duration-150"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  {filteredColumns.map((col) => (
                    <td key={col} className="px-4 py-3 border-b border-gray-100">
                      {col.toLowerCase().includes('descripcion') ? (
                        <Textarea
                          value={row[col] || ''}
                          onChange={(e) => handleEditProject(idx, col, e.target.value)}
                          className="min-h-[60px] text-sm resize-none"
                          placeholder={`Ingrese ${col.toLowerCase()}`}
                        />
                      ) : (
                        <Input
                          value={row[col] || ''}
                          onChange={(e) => handleEditProject(idx, col, e.target.value)}
                          className="text-sm"
                          placeholder={`Ingrese ${col.toLowerCase()}`}
                        />
                      )}
                    </td>
                  ))}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScrollArea>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Card className="shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
            <CardHeader className="text-center bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-t-lg">
              <CardTitle className="text-4xl font-bold flex items-center justify-center gap-3">
                <FileSpreadsheet className="h-10 w-10" />
                Carga Masiva de Proyectos
              </CardTitle>
              <CardDescription className="text-blue-100 text-lg mt-2">
                Importa múltiples proyectos desde un archivo Excel de manera rápida y eficiente
              </CardDescription>
            </CardHeader>
            
            <CardContent className="p-8">
              {/* Upload Section */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="mb-8"
              >
                <div className="border-2 border-dashed border-blue-300 rounded-lg p-8 bg-blue-50/50 hover:bg-blue-50 transition-colors duration-200">
                  <div className="text-center">
                    <Upload className="mx-auto h-16 w-16 text-blue-500 mb-4" />
                    <Label className="block text-xl font-semibold text-blue-700 mb-2">
                      Seleccionar archivo Excel
                    </Label>
                    <p className="text-blue-600 mb-4">
                      Debe contener una columna llamada "Nombre" y los datos de los proyectos
                    </p>
                    <Input 
                      type="file" 
                      accept=".xlsx,.xls" 
                      onChange={handleExcelUpload} 
                      className="max-w-md mx-auto border-2 border-blue-300 focus:border-blue-500 transition-colors duration-200"
                      disabled={isUploading}
                    />
                    {isUploading && (
                      <div className="mt-4 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                        <span className="ml-2 text-blue-600">Procesando archivo...</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Messages */}
              {successMessage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <Alert className="mb-6 border-green-200 bg-green-50">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <AlertDescription className="text-green-700 font-medium text-lg">
                      {successMessage}
                    </AlertDescription>
                  </Alert>
                </motion.div>
              )}
              
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <Alert className="mb-6 border-red-200 bg-red-50" variant="destructive">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                    <AlertDescription className="text-red-700 font-medium text-lg">
                      {errorMessage}
                    </AlertDescription>
                  </Alert>
                </motion.div>
              )}

              {/* Preview Section */}
              {showPreview && projects.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="space-y-6"
                >
                  {/* Preview Header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Eye className="h-6 w-6 text-blue-600" />
                        Vista Previa de Proyectos
                      </h3>
                      <p className="text-gray-600 mt-1">
                        {projects.length} proyecto{projects.length !== 1 ? 's' : ''} cargado{projects.length !== 1 ? 's' : ''}. 
                        Revisa y edita los datos antes de confirmar.
                      </p>
                    </div>
                    
                    {/* View Toggle */}
                    <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                      <Button
                        variant={viewMode === 'cards' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('cards')}
                        className="text-sm"
                      >
                        Tarjetas
                      </Button>
                      <Button
                        variant={viewMode === 'table' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('table')}
                        className="text-sm"
                      >
                        Tabla
                      </Button>
                    </div>
                  </div>

                  {/* Preview Content */}
                  <div className="bg-white rounded-lg border border-gray-200 p-6">
                    {viewMode === 'cards' ? (
                      <div className="space-y-4">
                        {projects.map((project, index) => renderProjectCard(project, index))}
                      </div>
                    ) : (
                      renderTableView()
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6 border-t">
                    <Button
                      onClick={handleConfirmUpload}
                      disabled={isUploading}
                      className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold text-lg px-8 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      {isUploading ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                          Creando proyectos...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-5 w-5 mr-2" />
                          Confirmar y Crear {projects.length} Proyecto{projects.length !== 1 ? 's' : ''}
                        </>
                      )}
                    </Button>
                    
                    <Button
                      variant="outline"
                      onClick={() => {
                        setProjects([])
                        setShowPreview(false)
                        setSuccessMessage(null)
                        setErrorMessage(null)
                        // Si hay una función onCancel, la llamamos también
                        if (onCancel) {
                          onCancel()
                        }
                      }}
                      disabled={isUploading}
                      className="border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold text-lg px-8 py-3"
                    >
                      Cancelar
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Help Section */}
              {!showPreview && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200"
                >
                  <h4 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
                    <Download className="h-5 w-5" />
                    Formato del archivo Excel
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-700">
                    <div>
                      <h5 className="font-medium mb-2">Columnas requeridas:</h5>
                      <ul className="space-y-1 list-disc list-inside">
                        <li>Nombre (obligatorio)</li>
                        <li>Monto</li>
                        <li>Año</li>
                        <li>Tipo</li>
                      </ul>
                    </div>
                    <div>
                      <h5 className="font-medium mb-2">Columnas opcionales:</h5>
                      <ul className="space-y-1 list-disc list-inside">
                        <li>Descripción</li>
                        <li>Origen del Capital</li>
                        <li>Clasificación</li>
                        <li>Moneda</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}