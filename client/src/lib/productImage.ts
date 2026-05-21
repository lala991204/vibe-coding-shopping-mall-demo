import type { Product } from '@/lib/api'

/** 상품 카드에 쓸 수 있는 이미지 URL인지 */
export function hasProductImage(url: string | undefined | null): boolean {
  const trimmed = url?.trim()
  if (!trimmed) return false
  return /^https?:\/\/.+/i.test(trimmed)
}

export function filterProductsWithImage(products: Product[]): Product[] {
  return products.filter((p) => hasProductImage(p.image))
}
