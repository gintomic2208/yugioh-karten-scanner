import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/app',
  publicDir: '../../assets',
  build: { outDir: '../../dist', emptyOutDir: true, target: 'es2023', chunkSizeWarningLimit: 2000 },
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  worker: { format: 'es' },
});
