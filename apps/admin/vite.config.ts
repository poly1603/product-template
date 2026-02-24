import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/admin/' : '/',
  plugins: [vue()],
  resolve: {
    // Ensure workspace packages that export source files are resolved correctly
    dedupe: ['vue', 'vue-router', 'tdesign-vue-next'],
    alias: [
      {
        find: /^@product\/admin-common\/style\.css$/,
        replacement: resolve(__dirname, '../../packages/admin-common/src/styles/base.css'),
      },
      {
        find: /^@product\/admin-common$/,
        replacement: resolve(__dirname, '../../packages/admin-common/src/index.ts'),
      },
    ],
  },
  optimizeDeps: {
    // Exclude workspace packages that export source Vue/TS files from pre-bundling
    exclude: [
      '@product/admin-common',
      '@product/user-module',
      '@product/auth-module',
      '@product/config-module',
      '@product/cms-module',
      '@product/app-module',
    ],
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path: string) => path.replace(/^\/api/, ''),
      },
    },
  },
}));
