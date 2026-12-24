import path from 'node:path'
import process from 'node:process'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'

export default defineConfig({
  base: process.env.NODE_ENV === 'production' ? '/1kcp/' : '/',
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), 'src'),
    },
  },
  plugins: [
    vue(),
    vueJsx(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vue: [
            'vue',
            'vue-router',
            'pinia',
            'vite/modulepreload-polyfill',
            '\0commonjsHelpers.js',
            '\0plugin-vue:export-helper',
          ],
          api: [
            'src/stores/index.ts',
            'src/apis/index.ts',
          ],
          d3: [
            'd3',
          ],
          x6: [
            '@antv/x6',
            '@antv/x6-vue-shape',
          ],
          layout: [
            '@antv/layout',
          ],
          ag: [
            '@ag-grid-community/core',
            '@ag-grid-community/styles',
            '@ag-grid-community/client-side-row-model',
            '@ag-grid-community/vue3',
          ],
        },
      },
    },
  },
  server: {
    proxy: {
      '/1kcp/api': {
        target: 'http://localhost:3000/',
        changeOrigin: true,
      },
    },
  },
})
