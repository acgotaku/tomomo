import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import svgr from 'vite-plugin-svgr';
import { prerender } from './plugins/prerender.ts';

// the server build is only used to prerender the pages
const SERVER_DIR = resolve(import.meta.dirname, 'node_modules/.prerender');

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  server: {
    host: true,
    port: 3300
  },
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src')
    }
  },
  build: isSsrBuild
    ? { outDir: SERVER_DIR, emptyOutDir: true, copyPublicDir: false }
    : {
        sourcemap: 'hidden',
        // one small file, so that the prerendered pages are styled at once
        cssCodeSplit: false
      },
  plugins: [
    react(),
    svgr(),
    prerender(resolve(SERVER_DIR, 'entry-server.js')),
    VitePWA({
      // The file name and cache id must not change: browsers that installed an
      // earlier version of the site only find the update at the same URL.
      filename: 'service-worker.js',
      manifestFilename: 'manifest.json',
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      workbox: {
        cacheId: 'tomomo',
        // take over from the previous version right away
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        globIgnores: ['img/icons/**', '404.html'],
        // every page has its own HTML file, unknown URLs go to the network
        navigateFallback: null,
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^text$/]
      },
      manifest: {
        name: 'Tomomo',
        short_name: 'Tomomo',
        theme_color: '#FF5454',
        background_color: '#000000',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/img/icons/android-chrome-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/img/icons/android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/img/icons/android-chrome-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable'
          },
          {
            src: '/img/icons/android-chrome-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    })
  ]
}));
