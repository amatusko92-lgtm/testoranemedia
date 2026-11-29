import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined> };

// GitHub Pages: сайт лежит в /testoranemedia/
export default defineConfig({
  base: process.env.BASE_PATH || '/testoranemedia/',
  plugins: [react()],
});