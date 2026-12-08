import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// BASE_PATH diisi oleh GitHub Actions (mis. '/Aplikasi-Multi-Lokasi/') saat deploy ke GitHub Pages
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
});
