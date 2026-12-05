import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import svgLoader from 'vite-svg-loader'

export default defineConfig({
  plugins: [vue(), svgLoader()],
  build: {
    ssr: 'tests/ssr/svg-ref-ssr.js',
    outDir: 'tests/ssr/dist-svg-ref',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: { output: { format: 'es' } },
  },
  ssr: { noExternal: true },
})
