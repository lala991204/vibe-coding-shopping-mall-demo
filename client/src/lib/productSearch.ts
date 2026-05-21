import type { Product } from '@/lib/api'

/** 상품명·SKU·카테고리·설명 기준 검색 */
export function filterProductsBySearch(
  products: Product[],
  query: string,
): Product[] {
  const q = query.trim().toLowerCase()
  if (!q) return products
  return products.filter((p) => {
    const haystack = [
      p.name,
      p.sku,
      p.category,
      p.description ?? '',
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}
