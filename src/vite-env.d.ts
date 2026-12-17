/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  readonly VITE_HONEYCOMB_WEB_KEY?: string
  /** "test" on the test site, which shows a "Test site" tag. Empty on production. */
  readonly VITE_SITE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare const __APP_VERSION__: string
