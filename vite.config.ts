import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite deploy pe GitHub Pages; rutare cu HashRouter.
export default defineConfig({
  base: './',
  plugins: [react()],
  worker: { format: 'es' },
  resolve: { preserveSymlinks: true },
  server: { fs: { strict: false } },
  test: { environment: 'node' },
} as any);
