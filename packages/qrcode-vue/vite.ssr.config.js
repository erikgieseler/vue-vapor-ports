import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: {
    ssr: 'src/index.js',
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: false,
    rollupOptions: {
      external: ['vue'],
      output: {
        format: 'es',
        entryFileNames: 'index.ssr.js',
      },
    },
  },
})
