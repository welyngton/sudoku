import { defineConfig } from 'vite';

/** `base: './'` permite publicar em qualquer subpasta (ex.: GitHub Pages). */
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
