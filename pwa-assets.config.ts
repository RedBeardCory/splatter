import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// The app icons, made from public/logo.png at build time by vite-plugin-pwa (see vite.config.ts),
// which also adds their <link> tags to index.html and lists them in the web manifest.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    // Maskable and Apple icons are cropped or shown on a solid tile, so give them a white one.
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#ffffff' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#ffffff' } },
  },
  images: ['public/logo.png'],
})
