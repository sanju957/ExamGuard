import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { existsSync, readFileSync } from 'node:fs';

const certPath = new URL('../localhost+ip.pem', import.meta.url);
const keyPath = new URL('../localhost+ip-key.pem', import.meta.url);
const hasLocalCerts = existsSync(certPath) && existsSync(keyPath);

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      workbox: {
        navigateFallbackDenylist: [/^\/api/, /^\/docs/, /^\/ws/],
      },
      manifest: {
        name: 'ExamGuard - Proctored Exam Platform',
        short_name: 'ExamGuard',
        description: 'Secure live-proctored online examination and classroom supervision platform',
        theme_color: '#0284C7',
        background_color: '#F8FAFC',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    ...(hasLocalCerts
      ? {
          https: {
            cert: readFileSync(certPath),
            key: readFileSync(keyPath),
          },
        }
      : {}),
  },
});