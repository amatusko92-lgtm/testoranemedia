import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH задаёт GitHub Actions (например, /orane/). Для Firebase и локально — '/'.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
});
