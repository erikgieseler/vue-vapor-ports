import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import svgLoader from '@vue-vapor-ports/vite-svg-loader'

export default defineConfig({
  plugins: [vue(), svgLoader()],
  build: { outDir: 'dist-cand' },
  define: { __SVG_IMPL__: JSON.stringify('cand') },
  server: { host: '127.0.0.1', port: 5604, strictPort: true },
  preview: { host: '127.0.0.1', port: 5604, strictPort: true },
})
