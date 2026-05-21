import type { ProductColorOption } from '@/lib/api'
import './ColorSelect.css'

type ColorSelectProps = {
  options: ProductColorOption[]
  value: string
  onChange: (colorName: string) => void
  disabled?: boolean
  id?: string
  'aria-label'?: string
  /** compact: 견본+드롭다운 한 줄 | detail: 견본 전체 나열 후 드롭다운 */
  layout?: 'compact' | 'detail'
}

export function ColorSelect({
  options,
  value,
  onChange,
  disabled = false,
  id,
  'aria-label': ariaLabel = '색상 선택',
  layout = 'compact',
}: ColorSelectProps) {
  if (layout === 'detail') {
    return (
      <div className="color-select color-select--detail">
        <div
          className="color-select__swatches"
          role="radiogroup"
          aria-label={ariaLabel}
        >
          {options.map((opt) => {
            const selected = value === opt.name
            return (
              <button
                key={opt.name}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={opt.name}
                title={opt.name}
                disabled={disabled}
                className={[
                  'color-select__swatch-btn',
                  selected ? 'color-select__swatch-btn--active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ backgroundColor: opt.hex }}
                onClick={() => onChange(opt.name)}
              />
            )
          })}
        </div>
        <select
          id={id}
          className="color-select__native color-select__native--full"
          value={value}
          disabled={disabled || options.length === 0}
          aria-label={`${ariaLabel} (이름)`}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((opt) => (
            <option key={opt.name} value={opt.name}>
              {opt.name}
            </option>
          ))}
        </select>
      </div>
    )
  }

  const selected = options.find((o) => o.name === value)

  return (
    <div className="color-select color-select--compact">
      <span
        className="color-select__swatch"
        style={{ backgroundColor: selected?.hex ?? '#ccc' }}
        aria-hidden
      />
      <select
        id={id}
        className="color-select__native"
        value={value}
        disabled={disabled || options.length === 0}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((opt) => (
          <option key={opt.name} value={opt.name}>
            {opt.name}
          </option>
        ))}
      </select>
    </div>
  )
}
