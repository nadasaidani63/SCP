/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional base URL of the CoastGuard FastAPI backend. Defaults to localhost:8001. */
  readonly VITE_COASTGUARD_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
