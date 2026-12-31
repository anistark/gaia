import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 4201 },
  worker: { format: 'es' },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500 },
});
