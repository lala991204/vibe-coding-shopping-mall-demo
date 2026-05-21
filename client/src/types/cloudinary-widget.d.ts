interface CloudinaryUploadWidgetInfo {
  secure_url: string
  public_id: string
  width: number
  height: number
}

interface CloudinaryUploadWidgetResult {
  event: string
  info?: CloudinaryUploadWidgetInfo
}

interface CloudinaryUploadWidget {
  open: (
    source?: string,
    options?: { files?: string[]; defaultSource?: string },
  ) => void
  close: () => void
  destroy?: () => void
}

interface CloudinaryUploadWidgetOptions {
  cloudName: string
  uploadPreset: string
  sources?: string[]
  multiple?: boolean
  maxFiles?: number
  clientAllowedFormats?: string[]
  maxFileSize?: number
  folder?: string
}

interface CloudinaryNamespace {
  createUploadWidget: (
    options: CloudinaryUploadWidgetOptions,
    callback: (error: unknown, result: CloudinaryUploadWidgetResult) => void,
  ) => CloudinaryUploadWidget
}

interface Window {
  cloudinary?: CloudinaryNamespace
}
