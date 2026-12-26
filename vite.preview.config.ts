import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Dev-only: serves the renderer as a plain web page (no Electron) so the UI can be
 * previewed in a normal browser. Not used by `npm run dev`/`npm run build`, which go
 * through electron.vite.config.ts instead. Run with: npx vite --config vite.preview.config.ts
 */
export default defineConfig({
  root: resolve(__dirname, 'src/renderer/editor'),
  plugins: [react()],
  server: { port: 5180 }
});
