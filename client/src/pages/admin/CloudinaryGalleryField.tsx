import { type DragEvent, useEffect, useRef, useState } from 'react'
import {
  getCloudinaryConfig,
  isCloudinaryConfigured,
  loadCloudinaryWidgetScript,
} from '@/lib/cloudinary'

const MAX_GALLERY_IMAGES = 10

type CloudinaryGalleryFieldProps = {
  values: string[]
  mainImage?: string
  onChange: (urls: string[]) => void
  disabled?: boolean
}

export function CloudinaryGalleryField({
  values,
  mainImage = '',
  onChange,
  disabled = false,
}: CloudinaryGalleryFieldProps) {
  const widgetRef = useRef<CloudinaryUploadWidget | null>(null)
  const valuesRef = useRef(values)
  const onChangeRef = useRef(onChange)
  const [widgetReady, setWidgetReady] = useState(false)
  const [widgetError, setWidgetError] = useState<string | null>(null)
  const [manualUrl, setManualUrl] = useState('')
  const [previewErrors, setPreviewErrors] = useState<Set<number>>(() => new Set())
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)

  const configured = isCloudinaryConfigured()
  const canAddMore = values.length < MAX_GALLERY_IMAGES

  valuesRef.current = values
  onChangeRef.current = onChange

  useEffect(() => {
    setPreviewErrors(new Set())
  }, [values])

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
            sources: ['local', 'url'],
            multiple: true,
            maxFiles: MAX_GALLERY_IMAGES,
            clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
            maxFileSize: 5_000_000,
            folder: 'products/gallery',
          },
          (error, result) => {
            if (error) {
              setWidgetError('이미지 업로드에 실패했습니다.')
              return
            }
            if (result.event === 'success' && result.info?.secure_url) {
              const url = result.info.secure_url
              const main = mainImage.trim()
              if (main && url === main) {
                setWidgetError('대표이미지와 동일한 URL은 추가 이미지에 넣을 수 없습니다.')
                return
              }
              const current = valuesRef.current
              if (current.includes(url)) return
              if (current.length >= MAX_GALLERY_IMAGES) {
                setWidgetError(`상세 이미지는 최대 ${MAX_GALLERY_IMAGES}개까지입니다.`)
                return
              }
              onChangeRef.current([...current, url])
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
  }, [configured, mainImage])

  function openWidget() {
    if (!canAddMore) {
      setWidgetError(`상세 이미지는 최대 ${MAX_GALLERY_IMAGES}개까지 등록할 수 있습니다.`)
      return
    }
    if (!widgetReady || !widgetRef.current) {
      setWidgetError('업로드 위젯을 준비하는 중입니다. 잠시 후 다시 시도해 주세요.')
      return
    }
    widgetRef.current.open()
  }

  function removeAt(index: number) {
    onChange(values.filter((_, i) => i !== index))
  }

  const canReorder = !disabled && values.length > 1

  function reorder(from: number, to: number) {
    if (!canReorder || from === to) return
    const next = [...values]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onChange(next)
  }

  function handleDragStart(index: number, e: DragEvent<HTMLLIElement>) {
    if (!canReorder) {
      e.preventDefault()
      return
    }
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(index))
  }

  function handleDragOver(index: number, e: DragEvent<HTMLLIElement>) {
    if (!canReorder || dragIndex === null) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (index !== dragIndex) setOverIndex(index)
  }

  function handleDrop(index: number, e: DragEvent<HTMLLIElement>) {
    if (!canReorder) return
    e.preventDefault()
    const from =
      dragIndex ?? Number.parseInt(e.dataTransfer.getData('text/plain'), 10)
    if (!Number.isNaN(from)) reorder(from, index)
    setDragIndex(null)
    setOverIndex(null)
  }

  function handleDragEnd() {
    setDragIndex(null)
    setOverIndex(null)
  }

  function addManualUrl() {
    const url = manualUrl.trim()
    if (!url) return
    if (mainImage.trim() && url === mainImage.trim()) {
      setWidgetError('대표이미지와 동일한 URL은 추가할 수 없습니다.')
      return
    }
    if (values.includes(url)) {
      setWidgetError('이미 등록된 이미지입니다.')
      return
    }
    if (values.length >= MAX_GALLERY_IMAGES) {
      setWidgetError(`상세 이미지는 최대 ${MAX_GALLERY_IMAGES}개까지입니다.`)
      return
    }
    onChange([...values, url])
    setManualUrl('')
    setWidgetError(null)
  }

  return (
    <div className="admin-product-form__image-field admin-product-form__field--full">
      <span>상세 페이지 갤러리 이미지 (선택)</span>
      <p className="admin-product-form__image-hint">
        상품 상세의 썸네일·슬라이드에 표시됩니다. 대표이미지 외 추가 컷을 등록하세요. (최대{' '}
        {MAX_GALLERY_IMAGES}장)
        {values.length > 1 ? ' · 썸네일을 드래그하면 순서를 바꿀 수 있습니다.' : ''}
      </p>

      {configured ? (
        <div className="admin-product-form__image-actions">
          <button
            type="button"
            className="admin-product-form__upload-btn"
            onClick={openWidget}
            disabled={disabled || !widgetReady || !canAddMore}
          >
            이미지 추가 업로드
          </button>
          <span className="admin-product-form__gallery-count">
            {values.length} / {MAX_GALLERY_IMAGES}
          </span>
        </div>
      ) : (
        <div className="admin-product-form__gallery-manual">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://..."
            disabled={disabled || !canAddMore}
          />
          <button
            type="button"
            className="admin-product-form__upload-btn"
            onClick={addManualUrl}
            disabled={disabled || !canAddMore || !manualUrl.trim()}
          >
            URL 추가
          </button>
        </div>
      )}

      {!configured && (
        <p className="admin-product-form__image-hint admin-product-form__image-hint--warn">
          Cloudinary 미설정 시 URL을 직접 입력해 추가할 수 있습니다.
        </p>
      )}

      {widgetError && (
        <p
          className="admin-product-form__image-hint admin-product-form__image-hint--warn"
          role="alert"
        >
          {widgetError}
        </p>
      )}

      {values.length > 0 ? (
        <ul className="admin-product-form__gallery-grid">
          {values.map((url, index) => (
            <li
              key={url}
              className={[
                'admin-product-form__gallery-item',
                canReorder ? 'admin-product-form__gallery-item--draggable' : '',
                dragIndex === index ? 'admin-product-form__gallery-item--dragging' : '',
                overIndex === index && dragIndex !== index
                  ? 'admin-product-form__gallery-item--drop-target'
                  : '',
              ]
                .filter(Boolean)
                .join(' ')}
              draggable={canReorder}
              onDragStart={(e) => {
                if ((e.target as HTMLElement).closest('button')) {
                  e.preventDefault()
                  return
                }
                handleDragStart(index, e)
              }}
              onDragOver={(e) => handleDragOver(index, e)}
              onDragEnter={(e) => handleDragOver(index, e)}
              onDrop={(e) => handleDrop(index, e)}
              onDragEnd={handleDragEnd}
            >
              <span className="admin-product-form__gallery-order" aria-hidden>
                {index + 1}
              </span>
              {!previewErrors.has(index) ? (
                <img
                  src={url}
                  alt={`갤러리 ${index + 1}`}
                  draggable={false}
                  onError={() =>
                    setPreviewErrors((prev) => new Set(prev).add(index))
                  }
                />
              ) : (
                <span className="admin-product-form__gallery-fallback">미리보기 실패</span>
              )}
              <button
                type="button"
                className="admin-product-form__gallery-remove"
                disabled={disabled}
                aria-label={`갤러리 이미지 ${index + 1} 삭제`}
                onClick={() => removeAt(index)}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-product-form__image-hint">
          등록된 추가 이미지가 없습니다. 업로드하면 상세 페이지 갤러리에 표시됩니다.
        </p>
      )}
    </div>
  )
}
