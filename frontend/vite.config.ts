import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // Lets us write `@/components/...` instead of long `../../` paths.
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    // Forward /api/... to the backend, so the browser talks to one address
    // and the frontend never needs to know the backend's port.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  preview: {
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
