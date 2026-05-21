import type { Order, OrderReview } from '@/lib/api'

export const MAX_REVIEW_IMAGES = 3

export function orderHasReview(order: Pick<Order, 'review'>): boolean {
  return Boolean(order.review?.content?.trim())
}

/** 리뷰 첨부 사진 URL (최대 3장, 레거시 `image` 포함) */
export function getReviewImages(review?: OrderReview | null): string[] {
  if (!review) return []
  const fromArray = (review.images ?? []).filter(
    (url) => typeof url === 'string' && url.trim().length > 0,
  )
  if (fromArray.length > 0) return fromArray.slice(0, MAX_REVIEW_IMAGES)
  const legacy = review.image?.trim()
  return legacy ? [legacy] : []
}
