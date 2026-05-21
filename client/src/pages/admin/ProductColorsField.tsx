import { type KeyboardEvent, useState } from 'react'
import type { ProductColorOption } from '@/lib/api'
import { normalizeHex } from '@/lib/productColors'

const MAX_COLORS = 20
const DEFAULT_PICKER_HEX = '#E8D5A3'

type ProductColorsFieldProps = {
  values: ProductColorOption[]
  onChange: (colors: ProductColorOption[]) => void
  disabled?: boolean
}

export function ProductColorsField({
  values,
  onChange,
  disabled = false,
}: ProductColorsFieldProps) {
  const [nameInput, setNameInput] = useState('')
  const [hexInput, setHexInput] = useState(DEFAULT_PICKER_HEX)
  const [fieldError, setFieldError] = useState<string | null>(null)

  function addColor() {
    const name = nameInput.trim()
    if (!name) return
    if (values.some((v) => v.name === name)) {
      setFieldError('이미 등록된 색상입니다.')
      return
    }
    if (values.length >= MAX_COLORS) {
      setFieldError(`색상은 최대 ${MAX_COLORS}개까지 등록할 수 있습니다.`)
      return
    }
    onChange([...values, { name, hex: normalizeHex(hexInput) }])
    setNameInput('')
    setHexInput(DEFAULT_PICKER_HEX)
    setFieldError(null)
  }

  function updateHexAt(index: number, hex: string) {
    onChange(
      values.map((item, i) =>
        i === index ? { ...item, hex: normalizeHex(hex) } : item,
      ),
    )
  }

  function removeAt(index: number) {
    onChange(values.filter((_, i) => i !== index))
    setFieldError(null)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      addColor()
    }
  }

  return (
    <div className="admin-product-form__field admin-product-form__field--full">
      <span>색상 옵션 (선택)</span>
      <p className="admin-product-form__image-hint">
        색상 이름과 표시 색을 함께 등록하세요. 상세·장바구니에서 드롭다운과 색상
        견본으로 표시됩니다. (최대 {MAX_COLORS}개)
      </p>

      <div className="admin-product-form__colors-add admin-product-form__colors-add--picker">
        <input
          type="color"
          className="admin-product-form__color-picker"
          value={hexInput}
          disabled={disabled || values.length >= MAX_COLORS}
          aria-label="추가할 색상 선택"
          onChange={(e) => setHexInput(e.target.value)}
        />
        <input
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="색상 이름 (예: 버터 옐로우)"
          disabled={disabled || values.length >= MAX_COLORS}
        />
        <button
          type="button"
          className="admin-product-form__upload-btn"
          onClick={addColor}
          disabled={disabled || !nameInput.trim() || values.length >= MAX_COLORS}
        >
          추가
        </button>
      </div>

      {fieldError ? (
        <p
          className="admin-product-form__image-hint admin-product-form__image-hint--warn"
          role="alert"
        >
          {fieldError}
        </p>
      ) : null}

      {values.length > 0 ? (
        <ul className="admin-product-form__colors-rows">
          {values.map((item, index) => (
            <li key={item.name + index} className="admin-product-form__colors-row">
              <input
                type="color"
                className="admin-product-form__color-picker"
                value={item.hex}
                disabled={disabled}
                aria-label={`${item.name} 색상`}
                onChange={(e) => updateHexAt(index, e.target.value)}
              />
              <span
                className="admin-product-form__colors-swatch"
                style={{ backgroundColor: item.hex }}
                aria-hidden
              />
              <span className="admin-product-form__colors-name">{item.name}</span>
              <button
                type="button"
                className="admin-product-form__colors-remove"
                disabled={disabled}
                aria-label={`${item.name} 삭제`}
                onClick={() => removeAt(index)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-product-form__image-hint">
          등록된 색상이 없으면 상세·장바구니에서 색상 선택 UI가 표시되지 않습니다.
        </p>
      )}
    </div>
  )
}
