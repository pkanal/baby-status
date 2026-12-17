/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }

// GitHub Pages serves the site at /<repo>/. CI sets BASE_PATH from the repo name.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react(), tailwindcss()],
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
