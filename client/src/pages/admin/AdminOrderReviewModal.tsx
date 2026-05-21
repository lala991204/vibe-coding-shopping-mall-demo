import { useEffect } from 'react'
import type { Order } from '@/lib/api'
import { getReviewImages } from '@/lib/orderReview'
import './AdminOrders.css'

function customerName(order: Order): string {
  const u = order.user
  if (u && typeof u === 'object' && 'name' in u) return u.name
  return '—'
}

type AdminOrderReviewModalProps = {
  order: Order
  onClose: () => void
}

export function AdminOrderReviewModal({ order, onClose }: AdminOrderReviewModalProps) {
  const review = order.review
  const content = review?.content?.trim() ?? ''
  const images = getReviewImages(review)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="admin-order-modal__overlay"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="admin-order-modal admin-order-modal--review"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-order-review-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-order-modal__head">
          <h3 id="admin-order-review-title" className="admin-order-modal__title">
            고객 리뷰
          </h3>
          <button
            type="button"
            className="admin-order-modal__close"
            onClick={onClose}
            aria-label="닫기"
          >
            ×
          </button>
        </header>

        <div className="admin-order-modal__body">
          <dl className="admin-order-modal__dl admin-order-review__meta">
            <div>
              <dt>주문번호</dt>
              <dd>{order.orderNo}</dd>
            </div>
            <div>
              <dt>고객</dt>
              <dd>{customerName(order)}</dd>
            </div>
            {review?.createdAt ? (
              <div>
                <dt>작성일</dt>
                <dd>{new Date(review.createdAt).toLocaleString('ko-KR')}</dd>
              </div>
            ) : null}
          </dl>

          {images.length > 0 ? (
            <div
              className="admin-order-review__gallery"
              data-count={images.length}
            >
              {images.map((src, index) => (
                <figure key={src} className="admin-order-review__figure">
                  <img src={src} alt={`리뷰 첨부 사진 ${index + 1}`} />
                </figure>
              ))}
            </div>
          ) : null}

          <p className="admin-order-review__content">{content}</p>
        </div>

        <footer className="admin-order-modal__foot">
          <button type="button" className="admin-order-modal__btn" onClick={onClose}>
            닫기
          </button>
        </footer>
      </div>
    </div>
  )
}
