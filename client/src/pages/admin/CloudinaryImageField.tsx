import { useEffect, useRef, useState } from 'react'
import {
  getCloudinaryConfig,
  isCloudinaryConfigured,
  loadCloudinaryWidgetScript,
} from '@/lib/cloudinary'

type CloudinaryImageFieldProps = {
  value: string
  onChange: (url: string) => void
  disabled?: boolean
}

export function CloudinaryImageField({
  value,
  onChange,
  disabled = false,
}: CloudinaryImageFieldProps) {
  const widgetRef = useRef<CloudinaryUploadWidget | null>(null)
  const onChangeRef = useRef(onChange)
  const [widgetReady, setWidgetReady] = useState(false)
  const [widgetError, setWidgetError] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState(false)

  const configured = isCloudinaryConfigured()
  const imageUrl = value.trim()

  onChangeRef.current = onChange

  useEffect(() => {
    setPreviewError(false)
  }, [imageUrl])

  useEffect(() => {
    if (!configured) return

    let cancelled = false

    async function initWidget() {
      const config = getCloudinaryConfig()
      if (!config || cancelled) return

      try {
        await loadCloudinaryWidgetScript()
        if (cancelled || !window.cloudinary?.createUploadWidget) {
          throw new Error('Cloudinary 위젯을 초기화할 수 없습니다.')
        }

        widgetRef.current = window.cloudinary.createUploadWidget(
          {
            cloudName: config.cloudName,
            uploadPreset: config.uploadPreset,
            sources: ['local', 'url', 'camera'],
            multiple: false,
            maxFiles: 1,
            clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
            maxFileSize: 5_000_000,
            folder: 'products',
          },
          (error, result) => {
            if (error) {
              setWidgetError('이미지 업로드에 실패했습니다.')
              return
            }
            if (result.event === 'success' && result.info?.secure_url) {
              onChangeRef.current(result.info.secure_url)
              setWidgetError(null)
            }
          },
        )

        if (!cancelled) {
          setWidgetReady(true)
          setWidgetError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setWidgetError(
            err instanceof Error ? err.message : 'Cloudinary 위젯 로드 실패',
          )
          setWidgetReady(false)
        }
      }
    }

    initWidget()

    return () => {
      cancelled = true
      widgetRef.current?.close()
      widgetRef.current = null
      setWidgetReady(false)
    }
  }, [configured])

  function openWidget() {
    if (!widgetReady || !widgetRef.current) {
      setWidgetError('업로드 위젯을 준비하는 중입니다. 잠시 후 다시 시도해 주세요.')
      return
    }
    widgetRef.current.open()
  }

  if (!configured) {
    return (
      <div className="admin-product-form__image-field admin-product-form__field--full">
        <span>대표이미지 *</span>
        <p className="admin-product-form__image-hint admin-product-form__image-hint--warn">
          Cloudinary 설정이 필요합니다. client/.env에{' '}
          <code>VITE_CLOUDINARY_CLOUD_NAME</code>,{' '}
          <code>VITE_CLOUDINARY_UPLOAD_PRESET</code>을 추가해 주세요.
        </p>
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://res.cloudinary.com/..."
          disabled={disabled}
        />
        {imageUrl && !previewError && (
          <div className="admin-product-form__preview-box">
            <img
              src={imageUrl}
              alt="대표이미지 미리보기"
              onError={() => setPreviewError(true)}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="admin-product-form__image-field admin-product-form__field--full">
      <span>대표이미지 *</span>

      <div className="admin-product-form__image-actions">
        <button
          type="button"
          className="admin-product-form__upload-btn"
          onClick={openWidget}
          disabled={disabled || !widgetReady}
        >
          {imageUrl ? '이미지 변경' : '이미지 업로드'}
        </button>
        {imageUrl && (
          <button
            type="button"
            className="admin-product-form__clear-btn"
            onClick={() => onChange('')}
            disabled={disabled}
          >
            제거
          </button>
        )}
      </div>

      {widgetError && (
        <p className="admin-product-form__image-hint admin-product-form__image-hint--warn" role="alert">
          {widgetError}
        </p>
      )}

      {imageUrl ? (
        <div className="admin-product-form__preview-box">
          {previewError ? (
            <p className="admin-product-form__image-hint">
              미리보기를 불러올 수 없습니다. URL을 확인해 주세요.
            </p>
          ) : (
            <img
              src={imageUrl}
              alt="대표이미지 미리보기"
              onError={() => setPreviewError(true)}
            />
          )}
          <p className="admin-product-form__image-url" title={imageUrl}>
            {imageUrl}
          </p>
        </div>
      ) : (
        <p className="admin-product-form__image-hint">
          업로드 버튼을 눌러 대표 이미지를 등록하세요.
        </p>
      )}
    </div>
  )
}
