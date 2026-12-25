import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/datos-abiertos/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
})