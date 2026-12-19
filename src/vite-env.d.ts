/// <reference types="vite/client" />

declare module 'virtual:scorm-theme' {}

interface ImportMetaEnv {
  readonly VITE_SCO_TICKET?: string;
  readonly VITE_SCO_DEMO_HUB?: string;
  readonly VITE_BUILD_TARGET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
