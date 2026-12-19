/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Makes Splatter installable and lets it open offline: a service worker caches the built files.
    // Roadmaps already live in IndexedDB, so everything but live sharing works without a network.
    VitePWA({
      // A new version waits until the user chooses to reload (see UpdatePrompt), so it never
      // replaces the app underneath someone who is in the middle of editing.
      registerType: 'prompt',
      // The icons and their <link> tags come from pwa-assets.config.ts.
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'Splatter roadmaps',
        short_name: 'Splatter',
        description: 'Plan roadmaps by team and sprint, offline and in your browser.',
        theme_color: '#4f46e5',
        background_color: '#f1f5f9',
        display: 'standalone',
        start_url: '/',
        scope: '/',
      },
      workbox: {
        // Every built file, including the QR scanner chunk that is only loaded when scanning.
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        // The web manifest is added by the plugin itself; listing it here too would add it twice.
        // Any address opens the app, as the Worker's single-page-application handling does online.
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
