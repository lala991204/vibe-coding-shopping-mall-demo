import type { ProductColorOption } from '@/lib/api'
import './ProductColorSwatches.css'

type ProductColorSwatchesProps = {
  colors: ProductColorOption[]
  size?: 'sm' | 'md'
  className?: string
}

export function ProductColorSwatches({
  colors,
  size = 'sm',
  className = '',
}: ProductColorSwatchesProps) {
  if (colors.length === 0) return null

  return (
    <span
      className={[
        'product-color-swatches',
        `product-color-swatches--${size}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={`${colors.length}가지 색상`}
    >
      {colors.map((color) => (
        <span
          key={color.name}
          className="product-color-swatches__dot"
          style={{ backgroundColor: color.hex }}
          title={color.name}
        />
      ))}
    </span>
  )
}
