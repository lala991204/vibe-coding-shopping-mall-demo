import type { Product } from '@/lib/api'
import { getProductColorOptions } from '@/lib/productColors'

export const SERVICE_HIGHLIGHTS = [
  {
    id: 'shipping',
    text: '10만원 이상 구매 시 무료 배송',
  },
  {
    id: 'returns',
    text: '14일 이내 무료 반품',
  },
  {
    id: 'payment',
    text: '안전 결제 보장',
  },
] as const

/** 대표이미지 + 관리자 등록 추가 이미지 */
export function buildProductGallery(product: Product): string[] {
  const main = product.image?.trim()
  const extras = (product.images ?? [])
    .map((url) => url.trim())
    .filter((url) => url.length > 0 && url !== main)

  const merged = main ? [main, ...extras] : extras
  return merged.length > 0 ? merged : main ? [main] : []
}

export const EMPTY_PRODUCT_DESCRIPTION = '등록된 설명이 없습니다.'

export function hasProductDescription(product: Product): boolean {
  return Boolean(product.description?.trim())
}

export function productDescriptionText(product: Product): string {
  const text = product.description?.trim()
  return text || EMPTY_PRODUCT_DESCRIPTION
}

export function productDetailsBody(product: Product): string {
  const colorNames = getProductColorOptions(product).map((c) => c.name)
  return [
    `SKU: ${product.sku}`,
    `카테고리: ${product.category}`,
    colorNames.length > 0 ? `색상: ${colorNames.join(', ')}` : null,
    `재고: ${product.stock > 0 ? `${product.stock}개` : '품절'}`,
    '',
    '· LED 광원 / 디머 호환 (모델별 상이)',
    '· 실내 전용 / 정격 전압 220V',
    '· 설치 가이드 및 보증서 동봉',
  ]
    .filter((line): line is string => line != null)
    .join('\n')
}

export const SHIPPING_RETURNS_BODY = `배송 안내
· 결제 완료 후 2–3영업일 내 출고 (주문 폭주 시 지연될 수 있습니다)
· 전국 택배 배송 (도서·산간 추가 배송비 발생 가능)

반품·교환
· 수령 후 14일 이내 미개봉·미사용 상품에 한해 무료 반품
· 단순 변심 반품 시 왕복 배송비 고객 부담
· 제품 하자 시 무료 교환·환불`
