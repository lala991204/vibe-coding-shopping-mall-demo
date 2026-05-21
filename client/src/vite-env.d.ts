/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 브라우저에서 호출할 API 베이스 URL. 기본 `/api` (Vite dev 프록시와 맞춤) */
  readonly VITE_API_BASE_URL?: string
  /** Cloudinary Upload Widget — cloud name */
  readonly VITE_CLOUDINARY_CLOUD_NAME?: string
  /** Cloudinary unsigned upload preset */
  readonly VITE_CLOUDINARY_UPLOAD_PRESET?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
