import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  }, // <-- Closed 'resolve' here!
  server: {
    port: 5173, // <-- Updated to 5173 to match frontend port
    proxy: {
      // Any request starting with /api will be forwarded to port 3000
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
