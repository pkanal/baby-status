/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// GitHub Pages serves the site at /<repo>/. CI sets BASE_PATH from the repo name.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    tailwindcss(),
    // Our own service worker (src/sw.ts), because it also handles pushes. src/main.tsx registers it.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false,
      // Fixed generic names: the manifest comes from the repo, so it never holds a family's page name (F44).
      // One theme_color only, so it takes the light value of index.html (F20).
      manifest: {
        name: 'Baby status',
        short_name: 'Baby status',
        description: 'Is the baby here yet? See the status.',
        start_url: base,
        scope: base,
        display: 'standalone',
        theme_color: '#deeec9',
        background_color: '#deeec9',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Every file the app can load, so an old cached shell always finds its own screen files,
      // even after the deploy step has dropped them (#29 keeps only the deploy before).
      // The list goes in at self.precacheList, not the default self.__WB_MANIFEST: oxlint bans the underscores.
      injectManifest: {
        injectionPoint: 'self.precacheList',
        globPatterns: ['index.html', 'assets/*.{js,css}', 'fonts/*.woff2'],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: { assetsInlineLimit: 0 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'supabase/functions/**/*.test.ts', 'e2e/**/*.test.ts', 'scripts/**/*.test.mjs'],
    coverage: {
      provider: 'v8',
      include: ['src/features/**/[!u]*.ts', 'src/data/errors.ts'],
      // Hooks need a browser, so Playwright covers them. The [!u] glob above does not skip them on its own.
      exclude: ['**/*.test.ts', 'src/features/**/use*.ts'],
      thresholds: { lines: 90 },
      reporter: ['text-summary'],
    },
  },
})
