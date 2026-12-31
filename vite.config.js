import { defineConfig } from 'vite';
import { forAgents } from './scripts/agents.mjs';

export default defineConfig({
  base: './',
  plugins: [forAgents()],
  server: { port: 4201 },
  worker: { format: 'es' },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500 },
});
