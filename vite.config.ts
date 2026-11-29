import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Без @types/node: описываем только то, что нужно.
declare const process: { env: Record<string, string | undefined> };

// BASE_PATH задаёт GitHub Actions (например, /orane/). Локально — /testoranemedia/, для Firebase: npm run build:firebase.
export default defineConfig({
  base: process.env.BASE_PATH || '/testoranemedia/',
  plugins: [react()],
});
