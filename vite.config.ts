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
    // Our own service worker (src/sw.ts), so push handlers can go in it later. src/main.tsx registers it.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false,
      manifest: false,
      // Only the app shell: the files that index.html loads. Screen files load when a person opens
      // the screen, so guests never download Setup or People (F45).
      // The list goes in at self.precacheList, not the default self.__WB_MANIFEST: oxlint bans the underscores.
      injectManifest: {
        injectionPoint: 'self.precacheList',
        globPatterns: ['index.html', 'assets/{index,rolldown-runtime}-*.{js,css}', 'fonts/*.woff2'],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: { assetsInlineLimit: 0 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'e2e/**/*.test.ts', 'scripts/**/*.test.mjs'],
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
