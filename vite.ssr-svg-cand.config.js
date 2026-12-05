import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import svgLoader from '@vue-vapor-ports/vite-svg-loader'
import path from 'node:path'

const alias = (find, replacement) => ({ find, replacement: path.resolve(replacement) })

export default defineConfig({
  plugins: [vue(), svgLoader()],
  resolve: {
    alias: [
      alias(/^vue$/, 'node_modules/vue/dist/vue.runtime.esm-bundler.js'),
      alias(/^vue\/server-renderer$/, 'node_modules/@vue/server-renderer/dist/server-renderer.esm-bundler.js'),
      alias(/^@vue\/runtime-dom$/, 'node_modules/@vue/runtime-dom/dist/runtime-dom.esm-bundler.js'),
      alias(/^@vue\/runtime-core$/, 'node_modules/@vue/runtime-core/dist/runtime-core.esm-bundler.js'),
      alias(/^@vue\/runtime-vapor$/, 'node_modules/@vue/runtime-vapor/dist/runtime-vapor.esm-bundler.js'),
    ],
  },
  define: {
    __VUE_OPTIONS_API__: false,
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
  },
  build: {
    ssr: 'tests/ssr/svg-cand-ssr.js',
    outDir: 'tests/ssr/dist-svg-cand',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: { output: { format: 'es' } },
  },
  ssr: { noExternal: true },
})
