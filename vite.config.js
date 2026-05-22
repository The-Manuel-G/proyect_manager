import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc' // Priorizamos SWC por rendimiento
import tailwindcss from '@tailwindcss/vite'
import * as path from "path"
import { powerApps } from "./plugins/powerApps"

// https://vite.dev/config/
export default defineConfig({
  // 'base: "./"' es vital para rutas relativas en PowerApps
  base: "./",

  plugins: [
    react(),
    tailwindcss(),
    powerApps()
  ],

  server: {
    host: '0.0.0.0', // Acceso desde red local
    port: 5175,      // Puerto fijo
  },

  resolve: {
    alias: {
      // Configuración de alias para carpetas limpias
      "@": path.resolve(__dirname, "./src"),
    },
  },

  build: {
    rollupOptions: {
      output: {
        // Segmentación de código para mejorar la carga
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-tabs'],
          charts: ['recharts'],
          excel: ['exceljs', 'xlsx'],
          animations: ['framer-motion'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
    sourcemap: false,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Limpia la consola en producción
        drop_debugger: true,
      },
    },
  },

  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
  },
})