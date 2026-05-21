import { useEffect, useId, useRef, useState } from 'react'
import {
  getCloudinaryConfig,
  isCloudinaryConfigured,
  loadCloudinaryWidgetScript,
} from '@/lib/cloudinary'
import {
  getReviewImages,
  MAX_REVIEW_IMAGES,
} from '@/lib/orderReview'
import { submitOrderReview, type Order, type OrderReview } from '@/lib/api'

const MAX_CONTENT = 100

type OrderReviewFormProps = {
  orderId: string
  /** 수정 시 기존 리뷰 (내용·사진 미리 채움) */
  initialReview?: OrderReview | null
  onSuccess: (order: Order) => void
  onCancel: () => void
}

export function OrderReviewForm({
  orderId,
  initialReview,
  onSuccess,
  onCancel,
}: OrderReviewFormProps) {
  const isEdit = Boolean(initialReview?.content?.trim())
  const formId = useId()
  const [content, setContent] = useState(initialReview?.content ?? '')
  const [imageUrls, setImageUrls] = useState<string[]>(() =>
    getReviewImages(initialReview),
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [widgetReady, setWidgetReady] = useState(false)
  const widgetRef = useRef<ReturnType<
    NonNullable<typeof window.cloudinary>['createUploadWidget']
  > | null>(null)

  useEffect(() => {
    setContent(initialReview?.content ?? '')
    setImageUrls(getReviewImages(initialReview))
    setError(null)
    widgetRef.current = null
  }, [orderId, initialReview])

  useEffect(() => {
    if (!isCloudinaryConfigured()) return
    let cancelled = false
    void loadCloudinaryWidgetScript()
      .then(() => {
        if (!cancelled) setWidgetReady(true)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  function appendImage(url: string) {
    setImageUrls((prev) => {
      if (prev.length >= MAX_REVIEW_IMAGES || prev.includes(url)) return prev
      return [...prev, url].slice(0, MAX_REVIEW_IMAGES)
    })
    setError(null)
  }

  function openCloudinaryWidget() {
    const config = getCloudinaryConfig()
    if (!config || !window.cloudinary?.createUploadWidget) return
    if (imageUrls.length >= MAX_REVIEW_IMAGES) {
      setError(`사진은 최대 ${MAX_REVIEW_IMAGES}장까지 등록할 수 있습니다.`)
      return
    }

    const remaining = MAX_REVIEW_IMAGES - imageUrls.length
    widgetRef.current?.destroy?.()
    widgetRef.current = window.cloudinary.createUploadWidget(
      {
        cloudName: config.cloudName,
        uploadPreset: config.uploadPreset,
        sources: ['local', 'camera'],
        multiple: remaining > 1,
        maxFiles: remaining,
      },
      (err, result) => {
        if (err || !result) return
        if (result.event === 'success' && result.info) {
          const info = result.info
          const url = typeof info === 'string' ? info : info.secure_url
          if (url) appendImage(url)
        }
      },
    )
    widgetRef.current.open()
  }

  function removeImage(index: number) {
    setImageUrls((prev) => prev.filter((_, i) => i !== index))
  }

  function clearAllImages() {
    setImageUrls([])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = content.trim()
    if (!text) {
      setError('리뷰 내용을 입력해 주세요.')
      return
    }
    for (const url of imageUrls) {
      if (!/^https?:\/\//i.test(url)) {
        setError('사진은 Cloudinary로 업로드해 주세요.')
        return
      }
    }

    setSubmitting(true)
    setError(null)
    try {
      const { order } = await submitOrderReview(orderId, {
        content: text,
        images: imageUrls.length > 0 ? imageUrls : undefined,
      })
      onSuccess(order)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEdit
            ? '리뷰 수정에 실패했습니다.'
            : '리뷰 등록에 실패했습니다.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const cloudinaryReady = isCloudinaryConfigured() && widgetReady
  const canAddMore = imageUrls.length < MAX_REVIEW_IMAGES

  return (
    <form
      className="my-orders__review-form"
      onSubmit={(e) => void handleSubmit(e)}
      aria-labelledby={`${formId}-title`}
    >
      <p id={`${formId}-title`} className="my-orders__review-form-title">
        {isEdit ? '리뷰 수정' : '리뷰 작성'}
      </p>

      <label className="my-orders__review-label" htmlFor={`${formId}-content`}>
        내용 ({content.length}/{MAX_CONTENT}자)
      </label>
      <textarea
        id={`${formId}-content`}
        className="my-orders__review-textarea"
        rows={3}
        maxLength={MAX_CONTENT}
        placeholder="받으신 상품은 어떠셨나요?"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        disabled={submitting}
      />

      <p className="my-orders__review-label">
        사진 (선택, 최대 {MAX_REVIEW_IMAGES}장)
      </p>
      <div className="my-orders__review-photo-actions">
        {cloudinaryReady && canAddMore ? (
          <button
            type="button"
            className="my-orders__review-file-btn"
            disabled={submitting}
            onClick={openCloudinaryWidget}
          >
            사진 {imageUrls.length > 0 ? '추가' : '업로드'}
          </button>
        ) : cloudinaryReady ? null : (
          <p className="my-orders__review-upload-hint">
            사진 업로드는 Cloudinary 설정이 필요합니다.
          </p>
        )}
        {imageUrls.length > 0 ? (
          <button
            type="button"
            className="my-orders__review-clear-photo"
            disabled={submitting}
            onClick={clearAllImages}
          >
            사진 모두 제거
          </button>
        ) : null}
      </div>

      {cloudinaryReady && !canAddMore ? (
        <p className="my-orders__review-upload-hint">
          사진 {MAX_REVIEW_IMAGES}장이 모두 등록되었습니다.
        </p>
      ) : null}

      {imageUrls.length > 0 ? (
        <ul className="my-orders__review-preview-grid" aria-label="첨부 사진">
          {imageUrls.map((url, index) => (
            <li key={`${url}-${index}`} className="my-orders__review-preview-item">
              <figure className="my-orders__review-preview">
                <img src={url} alt={`리뷰 첨부 사진 ${index + 1}`} />
              </figure>
              <button
                type="button"
                className="my-orders__review-remove-one"
                disabled={submitting}
                onClick={() => removeImage(index)}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p className="my-orders__review-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="my-orders__review-form-actions">
        <button
          type="submit"
          className="order-complete__primary my-orders__review-submit"
          disabled={submitting}
        >
          {submitting ? (isEdit ? '저장 중…' : '등록 중…') : isEdit ? '저장' : '완료'}
        </button>
        <button
          type="button"
          className="my-orders__review-cancel-form"
          disabled={submitting}
          onClick={onCancel}
        >
          닫기
        </button>
      </div>
    </form>
  )
}
