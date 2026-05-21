import './CheckoutOptionGroup.css'

type Option = {
  id: string
  label: string
  description: string
}

type CheckoutOptionGroupProps = {
  name: string
  legend: string
  options: readonly Option[]
  value: string
  onChange: (id: string) => void
  disabled?: boolean
}

export function CheckoutOptionGroup({
  name,
  legend,
  options,
  value,
  onChange,
  disabled = false,
}: CheckoutOptionGroupProps) {
  return (
    <fieldset className="checkout-options" disabled={disabled}>
      <legend className="checkout-options__legend">{legend}</legend>
      <div className="checkout-options__list">
        {options.map((opt) => {
          const checked = value === opt.id
          return (
            <label
              key={opt.id}
              className={[
                'checkout-options__card',
                checked ? 'checkout-options__card--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <input
                type="radio"
                name={name}
                value={opt.id}
                checked={checked}
                onChange={() => onChange(opt.id)}
              />
              <span className="checkout-options__label">{opt.label}</span>
              <span className="checkout-options__desc">{opt.description}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
