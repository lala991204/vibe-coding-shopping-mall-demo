import './BrandLogo.css'

/** 기본 브랜드 태그라인 — `tagline` prop으로 덮어쓸 수 있음 */
export const BRAND_TAGLINE = '언제나 당신의 빛이 되어 드리겠습니다'

type BrandLogoProps = {
  className?: string
  variant?: 'nav' | 'admin' | 'inline'
  suffix?: string
  /** 로고 아래 감성 문구 (기본: 표시, footer·admin 등은 false) */
  showTagline?: boolean
  tagline?: string
}

function LampSymbol() {
  return (
    <svg
      className="brand-logo__symbol-svg"
      viewBox="0 0 20 32"
      aria-hidden
      focusable="false"
    >
      <path
        className="brand-logo__symbol-shade"
        d="M4 10 Q10 4 16 10 L14 12 Q10 8 6 12 Z"
      />
      <line className="brand-logo__symbol-stem" x1="10" y1="12" x2="10" y2="26" />
      <ellipse className="brand-logo__symbol-base" cx="10" cy="27.5" rx="5" ry="1.2" />
      <circle className="brand-logo__symbol-glow" cx="10" cy="9" r="2.5" />
    </svg>
  )
}

/** I 위 — 반짝이는 해 */
function SparkleSun() {
  return (
    <svg
      className="brand-logo__i-sun"
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
    >
      <g className="brand-logo__sun-rays">
        <line x1="12" y1="3" x2="12" y2="6.5" />
        <line x1="12" y1="17.5" x2="12" y2="21" />
        <line x1="3" y1="12" x2="6.5" y2="12" />
        <line x1="17.5" y1="12" x2="21" y2="12" />
        <line x1="5.6" y1="5.6" x2="8.1" y2="8.1" />
        <line x1="15.9" y1="15.9" x2="18.4" y2="18.4" />
        <line x1="15.9" y1="5.6" x2="18.4" y2="8.1" />
        <line x1="5.6" y1="15.9" x2="8.1" y2="18.4" />
      </g>
      <circle className="brand-logo__sun-core" cx="12" cy="12" r="4.2" />
      <path
        className="brand-logo__sun-sparkle"
        d="M4 3.5 L4.9 4.4 L4 5.3 L3.1 4.4 Z"
      />
      <path
        className="brand-logo__sun-sparkle brand-logo__sun-sparkle--sm"
        d="M19.5 6 L20.1 6.6 L19.5 7.2 L18.9 6.6 Z"
      />
      <path
        className="brand-logo__sun-sparkle brand-logo__sun-sparkle--sm"
        d="M18 18.5 L18.6 19.1 L18 19.7 L17.4 19.1 Z"
      />
    </svg>
  )
}

function BrandWordmark() {
  return (
    <>
      <span className="brand-logo__lumi">
        <span className="brand-logo__letter">L</span>
        <span className="brand-logo__letter">U</span>
        <span className="brand-logo__letter">M</span>
        <span className="brand-logo__letter brand-logo__i-wrap">
          <SparkleSun />
          I
        </span>
      </span>
      <span className="brand-logo__jeong">
        <span className="brand-logo__letter">J</span>
        <span className="brand-logo__letter">E</span>
        <span className="brand-logo__letter">O</span>
        <span className="brand-logo__letter">N</span>
        <span className="brand-logo__letter">G</span>
      </span>
    </>
  )
}

export function BrandLogo({
  className = '',
  variant = 'inline',
  suffix,
  showTagline = true,
  tagline = BRAND_TAGLINE,
}: BrandLogoProps) {
  const suffixOutside = variant === 'admin' && suffix
  const ariaLabel = [
    'LUMIJEONG',
    suffix,
    showTagline && tagline ? tagline : null,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <span
      className={[
        'brand-logo',
        `brand-logo--${variant}`,
        suffixOutside ? 'brand-logo--suffix-outside' : '',
        showTagline ? 'brand-logo--with-tagline' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={ariaLabel}
    >
      <span className="brand-logo__stack">
      <span className="brand-logo__cluster">
        <span className="brand-logo__symbol" aria-hidden>
          <LampSymbol />
        </span>

        <span className="brand-logo__wordmark" aria-hidden>
          <BrandWordmark />
          {suffix && !suffixOutside ? (
            <span className="brand-logo__suffix">{suffix}</span>
          ) : null}
        </span>

        {suffixOutside ? (
          <span className="brand-logo__suffix brand-logo__suffix--outside" aria-hidden>
            {suffix}
          </span>
        ) : null}
      </span>

      {showTagline ? (
        <span className="brand-logo__tagline" aria-hidden>
          {tagline}
        </span>
      ) : null}
      </span>
    </span>
  )
}
