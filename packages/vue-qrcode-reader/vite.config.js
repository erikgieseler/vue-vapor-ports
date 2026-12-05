import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: 'src/index.js',
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rollupOptions: {
      external: [
        'vue',
        'barcode-detector',
        'barcode-detector/pure',
        'webrtc-adapter',
        /^webrtc-adapter\//,
      ],
    },
    emptyOutDir: true,
    sourcemap: false,
  },
})
