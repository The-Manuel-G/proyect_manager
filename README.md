# Evaluación de Proyectos - Sistema de Gestión

Sistema web para la evaluación y gestión de proyectos con análisis de dimensiones, reportes y exportación de datos.

## 🚀 Características

- **Dashboard Interactivo**: Vista general de proyectos con métricas clave
- **Gestión de Proyectos**: Crear, editar y evaluar proyectos individuales
- **Carga Masiva**: Importar múltiples proyectos desde archivos Excel
- **Reportes Avanzados**: Gráficas de distribución y análisis comparativo
- **Exportación Profesional**: Excel con formato profesional y hoja de resumen
- **Tutorial Interactivo**: Guía paso a paso para nuevos usuarios
- **Diseño Responsivo**: Optimizado para desktop y móvil

## 🛠️ Tecnologías

- **Frontend**: React 19 + Vite
- **UI**: Tailwind CSS + Radix UI + Framer Motion
- **Gráficas**: Recharts
- **Excel**: ExcelJS + XLSX
- **Formularios**: React Hook Form + Zod
- **Routing**: React Router DOM

## 📦 Instalación

### Prerrequisitos

### Pasos de instalación

1. **Clonar el repositorio**
```bash
git clone <url-del-repositorio>
cd evaluacion-proyectos
```

2. **Instalar dependencias**
```bash
pnpm install
```

3. **Ejecutar en desarrollo**
```bash
pnpm dev
```

4. **Abrir en el navegador**
```
http://localhost:5173
```
### Ejecutar como aplicación de escritorio (Electron)

Requisitos: Node.js LTS y pnpm instalado.

- Desarrollo (abre una ventana de Electron apuntando al servidor Vite):

```
pnpm install
pnpm electron:dev
```

- Generar instalador .exe para Windows:

```
pnpm install
pnpm electron:build
```

El instalador se guardará en la carpeta `release/`.

## 🏗️ Scripts Disponibles

```bash
# Desarrollo
pnpm dev          # Servidor de desarrollo
pnpm build        # Construir para producción
pnpm preview      # Vista previa de producción
pnpm lint         # Linting del código
```

## 🌐 Despliegue en Netlify

### Opción 1: Despliegue Automático (Recomendado)

1. **Conectar repositorio a Netlify**
   - Ir a [netlify.com](https://netlify.com)
   - Conectar cuenta de GitHub/GitLab
   - Seleccionar este repositorio

2. **Configuración automática**
   - Build command: `pnpm build`
   - Publish directory: `dist`
   - Node version: `18`

3. **Desplegar**
   - Netlify detectará automáticamente la configuración
   - Cada push a `main` desplegará automáticamente

### Opción 2: Despliegue Manual

1. **Construir el proyecto**
```bash
pnpm build
```

2. **Subir a Netlify**
   - Arrastrar la carpeta `dist` a Netlify
   - O usar Netlify CLI:
```bash
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

## 📁 Estructura del Proyecto

```
src/
├── components/          # Componentes React
│   ├── ui/             # Componentes de UI reutilizables
│   ├── Dashboard.jsx   # Dashboard principal
│   ├── ProjectForm.jsx # Formulario de proyectos
│   └── Reports.jsx     # Reportes y gráficas
├── hooks/              # Custom hooks
├── lib/                # Utilidades y lógica de negocio
│   ├── calculations.js # Cálculos de evaluación
│   └── excelExport.js  # Exportación a Excel
└── main.jsx           # Punto de entrada
```

## 🔧 Configuración

### Variables de Entorno
Crear archivo `.env.local` para configuraciones locales:

```env
VITE_APP_TITLE=Evaluación de Proyectos
VITE_APP_VERSION=1.0.0
```

### Personalización
- **Colores**: Editar `tailwind.config.js`
- **Categorías**: Modificar en `src/lib/calculations.js`
- **Formularios**: Ajustar en `src/components/ProjectForm.jsx`

## 📊 Funcionalidades Principales

### Dashboard
- Vista general de todos los proyectos
- Métricas clave y estadísticas
- Filtros y búsqueda
- Exportación a Excel

### Gestión de Proyectos
- Crear proyectos individuales
- Evaluar dimensiones (Continuidad Operativa, Gestión de Riesgo)
- Clasificación automática
- Historial de cambios

### Carga Masiva
- Importar desde Excel
- Validación automática
- Vista previa antes de confirmar
- Mapeo flexible de columnas

### Reportes
- Gráficas de distribución
- Análisis comparativo
- Exportación de gráficas como imágenes
- Filtros avanzados

## 🎨 Diseño y UX

- **Tema**: Diseño moderno y profesional
- **Animaciones**: Transiciones suaves con Framer Motion
- **Responsivo**: Optimizado para todos los dispositivos
- **Accesibilidad**: Cumple estándares WCAG
- **Tutorial**: Guía interactiva para nuevos usuarios

## 🚀 Optimizaciones

- **Lazy Loading**: Carga bajo demanda
- **Code Splitting**: División automática de bundles
- **Tree Shaking**: Eliminación de código no usado
- **Compresión**: Assets optimizados
- **Caching**: Estrategias de caché eficientes

## 📝 Licencia

Este proyecto está bajo la Licencia MIT.

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📞 Soporte

Para soporte técnico o preguntas:
- Crear un issue en GitHub
- Contactar al equipo de desarrollo

---

**Desarrollado con ❤️ para la gestión eficiente de proyectos** 