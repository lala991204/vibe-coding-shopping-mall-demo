import type { Product, ProductColorOption } from '@/lib/api'

const DEFAULT_HEX = '#CCCCCC'

export function normalizeHex(hex: string | undefined): string {
  let h = (hex ?? DEFAULT_HEX).trim()
  if (!h.startsWith('#')) h = `#${h}`
  if (!/^#[0-9A-Fa-f]{6}$/.test(h)) return DEFAULT_HEX
  return h.toUpperCase()
}

export function normalizeColorOption(
  item: string | ProductColorOption,
): ProductColorOption | null {
  if (typeof item === 'string') {
    const name = item.trim()
    return name ? { name, hex: DEFAULT_HEX } : null
  }
  const name = item.name?.trim() ?? ''
  if (!name) return null
  return { name, hex: normalizeHex(item.hex) }
}

export function normalizeProductColors(
  colors: Product['colors'],
): ProductColorOption[] {
  if (!colors?.length) return []
  const result: ProductColorOption[] = []
  const seen = new Set<string>()
  for (const item of colors) {
    const opt = normalizeColorOption(item as string | ProductColorOption)
    if (!opt || seen.has(opt.name)) continue
    seen.add(opt.name)
    result.push(opt)
  }
  return result
}

export function getProductColorOptions(
  product: Product | null | undefined,
): ProductColorOption[] {
  return normalizeProductColors(product?.colors)
}

export function productHasColorOptions(product: Product | null | undefined): boolean {
  return getProductColorOptions(product).length > 0
}

export function findColorHex(
  options: ProductColorOption[],
  colorName: string,
): string {
  return options.find((o) => o.name === colorName)?.hex ?? DEFAULT_HEX
}
