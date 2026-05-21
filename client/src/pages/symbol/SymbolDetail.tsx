import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuthSession } from '@/hooks/useAuthSession'
import { addCartItem, getProduct, isLoggedIn, type Product } from '@/lib/api'
import { NavBar } from '@/pages/home/NavBar'
import { notifyCartUpdated } from '@/lib/cartEvents'
import { ColorSelect } from '@/components/ColorSelect'
import { getProductColorOptions } from '@/lib/productColors'
import { formatPrice } from '@/pages/admin/productUtils'
import {
  buildProductGallery,
  hasProductDescription,
  productDescriptionText,
  productDetailsBody,
  SERVICE_HIGHLIGHTS,
  SHIPPING_RETURNS_BODY,
} from './symbolDetailContent'
import './SymbolDetail.css'

function IconHeart({ filled }: { filled: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} aria-hidden>
      <path
        d="M12 21s-7-4.5-9.5-8.5C1 9 2.5 5.5 6 5.5c2 0 3.5 1.5 4 2.5.5-1 2-2.5 4-2.5 3.5 0 5 3.5 3.5 7S12 21 12 21z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconShare() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="18" cy="5" r="3" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="6" cy="12" r="3" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="18" cy="19" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M8.59 13.51 15.42 17.49M15.41 6.51 8.59 10.49"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconTruck() {
  return (
    <svg className="symbol-detail__highlight-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M2 8h12v8H2V8zM14 10h4l3 3v3h-7v-6z" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="6" cy="18" r="2" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="18" cy="18" r="2" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}

function IconReturn() {
  return (
    <svg className="symbol-detail__highlight-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 8H3v5M6 16a6 6 0 106-6"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconShield() {
  return (
    <svg className="symbol-detail__highlight-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}

const HIGHLIGHT_ICONS = {
  shipping: IconTruck,
  returns: IconReturn,
  payment: IconShield,
} as const

export function SymbolDetail() {
  const navigate = useNavigate()
  const { user, loading: authLoading, logout } = useAuthSession()
  const { id } = useParams<{ id: string }>()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [imageIndex, setImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [selectedColor, setSelectedColor] = useState('')
  const [wishlisted, setWishlisted] = useState(false)
  const [openAccordion, setOpenAccordion] = useState<'details' | 'shipping' | null>(null)
  const [addingToCart, setAddingToCart] = useState(false)

  useEffect(() => {
    if (!id) {
      setError('상품을 찾을 수 없습니다.')
      setLoading(false)
      return
    }

    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await getProduct(id!)
        if (!cancelled) {
          setProduct(data)
          setImageIndex(0)
          const colors = getProductColorOptions(data)
          setSelectedColor(colors[0]?.name ?? '')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '상품을 불러오지 못했습니다.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const gallery = useMemo(
    () => (product ? buildProductGallery(product) : []),
    [product],
  )

  const colorOptions = useMemo(
    () => (product ? getProductColorOptions(product) : []),
    [product],
  )
  const hasColors = colorOptions.length > 0

  const maxQty = product?.stock ?? 1
  const outOfStock = !product || product.stock < 1

  const goPrev = useCallback(() => {
    setImageIndex((i) => (i <= 0 ? gallery.length - 1 : i - 1))
  }, [gallery.length])

  const goNext = useCallback(() => {
    setImageIndex((i) => (i >= gallery.length - 1 ? 0 : i + 1))
  }, [gallery.length])

  const handleShare = useCallback(async () => {
    const url = window.location.href
    const title = product?.name ?? 'LUMIJEONG'
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
      } else {
        await navigator.clipboard.writeText(url)
        window.alert('링크가 복사되었습니다.')
      }
    } catch {
      /* user cancelled */
    }
  }, [product?.name])

  const handleCta = useCallback(async () => {
    if (!product || addingToCart || outOfStock) return
    if (hasColors && !selectedColor) {
      window.alert('색상을 선택해 주세요.')
      return
    }
    if (!isLoggedIn()) {
      navigate('/login')
      return
    }
    setAddingToCart(true)
    try {
      await addCartItem({
        productId: product._id,
        quantity,
        ...(hasColors ? { color: selectedColor } : {}),
      })
      notifyCartUpdated()
      navigate('/cart')
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : '장바구니에 담지 못했습니다.',
      )
    } finally {
      setAddingToCart(false)
    }
  }, [addingToCart, hasColors, navigate, outOfStock, product, quantity, selectedColor])

  if (loading) {
    return (
      <div className="symbol-detail symbol-detail--loading">
        <NavBar user={user} authLoading={authLoading} onLogout={logout} />
        <p>불러오는 중…</p>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="symbol-detail symbol-detail--error">
        <NavBar user={user} authLoading={authLoading} onLogout={logout} />
        <p role="alert">{error ?? '상품을 찾을 수 없습니다.'}</p>
        <Link className="symbol-detail__back" to="/">
          HOME으로 돌아가기
        </Link>
      </div>
    )
  }

  const mainImage = gallery[imageIndex] ?? product.image
  return (
    <div className="symbol-detail">
      <NavBar user={user} authLoading={authLoading} onLogout={logout} />

      <nav className="symbol-detail__breadcrumbs" aria-label="breadcrumb">
        <Link to="/">HOME</Link>
        <span aria-hidden> / </span>
        <Link to="/#shop">{product.category}</Link>
        <span aria-hidden> / </span>
        <span>{product.name}</span>
      </nav>

      <div className="symbol-detail__layout">
        <section className="symbol-detail__gallery" aria-label="상품 이미지">
          <div className="symbol-detail__main-image-wrap">
            <img
              className="symbol-detail__main-image"
              src={mainImage}
              alt={product.name}
            />
            {gallery.length > 1 ? (
              <>
                <button
                  type="button"
                  className="symbol-detail__arrow symbol-detail__arrow--prev"
                  aria-label="이전 이미지"
                  onClick={goPrev}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="symbol-detail__arrow symbol-detail__arrow--next"
                  aria-label="다음 이미지"
                  onClick={goNext}
                >
                  ›
                </button>
              </>
            ) : null}
          </div>
          {gallery.length > 1 ? (
            <div className="symbol-detail__thumbs" role="tablist" aria-label="썸네일">
              {gallery.map((src, idx) => (
                <button
                  key={src + idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === imageIndex}
                  className={[
                    'symbol-detail__thumb',
                    idx === imageIndex ? 'symbol-detail__thumb--active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setImageIndex(idx)}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section className="symbol-detail__info">
          <p className="symbol-detail__category">{product.category}</p>
          <h1 className="symbol-detail__title">{product.name}</h1>
          <p className="symbol-detail__price">{formatPrice(product.price)}</p>
          <p
            className={`symbol-detail__desc${hasProductDescription(product) ? '' : ' symbol-detail__desc--empty'}`}
          >
            {productDescriptionText(product)}
          </p>

          {hasColors ? (
            <div className="symbol-detail__option">
              <p className="symbol-detail__option-label">COLOR</p>
              <ColorSelect
                layout="detail"
                options={colorOptions}
                value={selectedColor}
                disabled={outOfStock || addingToCart}
                onChange={setSelectedColor}
              />
            </div>
          ) : null}

          <div className="symbol-detail__qty-row">
            <p className="symbol-detail__option-label">QUANTITY</p>
            <div className="symbol-detail__qty-control">
              <button
                type="button"
                className="symbol-detail__qty-btn"
                aria-label="수량 감소"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span className="symbol-detail__qty-value">{quantity}</span>
              <button
                type="button"
                className="symbol-detail__qty-btn"
                aria-label="수량 증가"
                disabled={quantity >= maxQty || outOfStock}
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              >
                +
              </button>
            </div>
          </div>

          <div className="symbol-detail__actions">
            <button
              type="button"
              className={[
                'symbol-detail__cta',
                !outOfStock ? 'symbol-detail__cta--ready' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              disabled={outOfStock || addingToCart}
              onClick={() => void handleCta()}
            >
              {outOfStock
                ? '품절'
                : addingToCart
                  ? '담는 중…'
                  : '장바구니 담기'}
            </button>
            <button
              type="button"
              className={[
                'symbol-detail__action-icon',
                wishlisted ? 'symbol-detail__action-icon--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={wishlisted ? '위시리스트에서 제거' : '위시리스트에 추가'}
              aria-pressed={wishlisted}
              onClick={() => setWishlisted((v) => !v)}
            >
              <IconHeart filled={wishlisted} />
            </button>
            <button
              type="button"
              className="symbol-detail__action-icon"
              aria-label="공유"
              onClick={() => void handleShare()}
            >
              <IconShare />
            </button>
          </div>

          <ul className="symbol-detail__highlights">
            {SERVICE_HIGHLIGHTS.map((item) => {
              const Icon = HIGHLIGHT_ICONS[item.id]
              return (
                <li key={item.id} className="symbol-detail__highlight">
                  <Icon />
                  {item.text}
                </li>
              )
            })}
          </ul>

          <div className="symbol-detail__accordions">
            <div className="symbol-detail__accordion">
              <button
                type="button"
                className="symbol-detail__accordion-trigger"
                aria-expanded={openAccordion === 'details'}
                onClick={() =>
                  setOpenAccordion((v) => (v === 'details' ? null : 'details'))
                }
              >
                PRODUCT DETAILS
                <span className="symbol-detail__accordion-icon" aria-hidden>
                  {openAccordion === 'details' ? '−' : '+'}
                </span>
              </button>
              {openAccordion === 'details' ? (
                <p className="symbol-detail__accordion-panel">
                  {productDetailsBody(product)}
                </p>
              ) : null}
            </div>
            <div className="symbol-detail__accordion">
              <button
                type="button"
                className="symbol-detail__accordion-trigger"
                aria-expanded={openAccordion === 'shipping'}
                onClick={() =>
                  setOpenAccordion((v) => (v === 'shipping' ? null : 'shipping'))
                }
              >
                SHIPPING &amp; RETURNS
                <span className="symbol-detail__accordion-icon" aria-hidden>
                  {openAccordion === 'shipping' ? '−' : '+'}
                </span>
              </button>
              {openAccordion === 'shipping' ? (
                <p className="symbol-detail__accordion-panel">{SHIPPING_RETURNS_BODY}</p>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
