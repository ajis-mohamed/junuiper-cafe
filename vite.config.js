import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/cms': {
        target: 'https://api.buildfree.dev',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/cms/, ''),
      },
    },
  },
})