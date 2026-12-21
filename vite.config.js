import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const host = process.env.TAURI_DEV_HOST;

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    ...(mode === 'android' ? [{
      name: 'android-offline-fonts',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) => html.replace(/<link\b[^>]*\bhref=["']https:\/\/fonts\.(?:googleapis|gstatic)\.com(?:\/[^"']*)?["'][^>]*>/gi, ''),
      },
    }] : []),
  ],
  ...(mode === 'android' && { build: { outDir: 'dist-android' } }),
  server: {
    ...(mode === 'android' && {
      port: 5173,
      strictPort: true,
      host: host || false,
      hmr: host ? { protocol: 'ws', host, port: 1421 } : undefined,
    }),
    watch: { ignored: ['**/src-tauri/**', '**/dist/**', '**/dist-android/**'] },
    ...(mode !== 'android' && { proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    } }),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
}));
