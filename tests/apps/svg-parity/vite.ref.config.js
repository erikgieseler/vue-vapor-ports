import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import svgLoader from 'vite-svg-loader'

export default defineConfig({
  plugins: [vue(), svgLoader()],
  build: { outDir: 'dist-ref' },
  define: { __SVG_IMPL__: JSON.stringify('ref') },
  server: { host: '127.0.0.1', port: 5603, strictPort: true },
  preview: { host: '127.0.0.1', port: 5603, strictPort: true },
})
