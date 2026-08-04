/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_TENANT_APP_PUBLISHED?: string;
  /** Android APK path or Play Store / store listing URL for the tenant mobile app. */
  readonly VITE_MOBILE_APP_DOWNLOAD_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

