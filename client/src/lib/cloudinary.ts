export type CloudinaryConfig = {
  cloudName: string
  uploadPreset: string
}

export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim()
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim()
  if (!cloudName || !uploadPreset) return null
  return { cloudName, uploadPreset }
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null
}

let widgetScriptPromise: Promise<void> | null = null

/** Cloudinary Upload Widget 스크립트 1회 로드 */
export function loadCloudinaryWidgetScript(): Promise<void> {
  if (typeof window !== 'undefined' && window.cloudinary?.createUploadWidget) {
    return Promise.resolve()
  }

  if (!widgetScriptPromise) {
    widgetScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector(
        'script[data-cloudinary-upload-widget]',
      )
      if (existing) {
        existing.addEventListener('load', () => resolve())
        existing.addEventListener('error', () =>
          reject(new Error('Cloudinary 위젯 스크립트를 불러오지 못했습니다.')),
        )
        return
      }

      const script = document.createElement('script')
      script.src = 'https://upload-widget.cloudinary.com/global/all.js'
      script.async = true
      script.dataset.cloudinaryUploadWidget = 'true'
      script.onload = () => resolve()
      script.onerror = () =>
        reject(new Error('Cloudinary 위젯 스크립트를 불러오지 못했습니다.'))
      document.body.appendChild(script)
    })
  }

  return widgetScriptPromise
}
