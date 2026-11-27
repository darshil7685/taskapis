/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Task API. Defaults to `/api` (proxied by Vite in dev and nginx in prod). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
