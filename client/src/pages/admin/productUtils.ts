import type { Product } from '@/lib/api'

export function formatPrice(price: number): string {
  return `₩${price.toLocaleString('ko-KR')}`
}

export type ProductStatus = '판매중' | '품절'

export function getProductStatus(stock: number): ProductStatus {
  return stock > 0 ? '판매중' : '품절'
}

export function filterProductsByName(products: Product[], query: string): Product[] {
  const q = query.trim().toLowerCase()
  if (!q) return products
  return products.filter((p) => p.name.toLowerCase().includes(q))
}
