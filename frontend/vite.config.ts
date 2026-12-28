import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:8000'

const apiProxy = {
  '/api': {
    target: backendUrl,
    changeOrigin: true,
  },
  '/uploads': {
    target: backendUrl,
    changeOrigin: true,
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    allowedHosts: ['grateful-encouragement-production-c8fa42bd.up.railway.app'],
    proxy: apiProxy,
  },
})

