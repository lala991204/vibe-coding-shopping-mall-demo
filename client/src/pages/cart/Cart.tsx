import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthSession } from '@/hooks/useAuthSession'
import {
  getCart,
  isLoggedIn,
  removeCartItem,
  updateCartItem,
  type CartItem,
} from '@/lib/api'
import { notifyCartUpdated } from '@/lib/cartEvents'
import { ColorSelect } from '@/components/ColorSelect'
import { getProductColorOptions } from '@/lib/productColors'
import { calcOrderTotals } from '@/lib/orderPricing'
import { formatPrice } from '@/pages/admin/productUtils'
import { NavBar } from '@/pages/home/NavBar'
import './Cart.css'

export function CartPage() {
  const navigate = useNavigate()
  const { user, loading: authLoading, logout } = useAuthSession()
  const [items, setItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const selectAllRef = useRef<HTMLInputElement>(null)

  const loadCart = useCallback(async () => {
    if (!isLoggedIn()) {
      setItems([])
      setSelectedIds(new Set())
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { cart } = await getCart()
      setItems(cart.items ?? [])
      notifyCartUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : '장바구니를 불러오지 못했습니다.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setItems([])
      setSelectedIds(new Set())
      setLoading(false)
      setError(null)
      return
    }
    void loadCart()
  }, [authLoading, user, loadCart])

  useEffect(() => {
    setSelectedIds((prev) => {
      const valid = new Set(items.map((i) => i._id))
      const next = new Set([...prev].filter((id) => valid.has(id)))
      if (next.size > 0) return next.size === prev.size ? prev : next
      return items.length > 0 ? valid : next
    })
  }, [items])

  const allSelected =
    items.length > 0 && items.every((item) => selectedIds.has(item._id))
  const someSelected = items.some((item) => selectedIds.has(item._id))

  useEffect(() => {
    const el = selectAllRef.current
    if (!el) return
    el.indeterminate = someSelected && !allSelected
  }, [allSelected, someSelected])

  const selectedItems = items.filter((item) => selectedIds.has(item._id))
  const subtotal = selectedItems.reduce(
    (sum, item) => sum + (item.unitPrice ?? item.product.price) * item.quantity,
    0,
  )
  const selectedCount = selectedItems.reduce((sum, item) => sum + item.quantity, 0)
  const pricing = calcOrderTotals(subtotal)

  function goCheckout() {
    if (selectedIds.size === 0) {
      window.alert('주문할 상품을 선택해 주세요.')
      return
    }
    navigate('/checkout', { state: { cartItemIds: [...selectedIds] } })
  }

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(items.map((item) => item._id)))
    }
  }

  function toggleSelect(itemId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(itemId)) next.delete(itemId)
      else next.add(itemId)
      return next
    })
  }

  async function handleColorChange(item: CartItem, color: string) {
    if (item.color === color) return
    setBusyId(item._id)
    setError(null)
    try {
      await updateCartItem(item._id, { color })
      notifyCartUpdated()
      await loadCart()
    } catch (err) {
      setError(err instanceof Error ? err.message : '색상 변경에 실패했습니다.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleQtyChange(item: CartItem, delta: number) {
    const next = item.quantity + delta
    if (next < 1) return
    setBusyId(item._id)
    try {
      await updateCartItem(item._id, { quantity: next })
      notifyCartUpdated()
      await loadCart()
    } catch (err) {
      setError(err instanceof Error ? err.message : '수량 변경에 실패했습니다.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleRemoveSelected() {
    if (selectedIds.size === 0) return
    const count = selectedIds.size
    if (!window.confirm(`선택한 ${count}개 항목을 삭제할까요?`)) return

    setBusyId('bulk')
    setError(null)
    try {
      await Promise.all([...selectedIds].map((id) => removeCartItem(id)))
      setSelectedIds(new Set())
      notifyCartUpdated()
      await loadCart()
    } catch (err) {
      setError(err instanceof Error ? err.message : '선택 항목 삭제에 실패했습니다.')
    } finally {
      setBusyId(null)
    }
  }

  const bulkBusy = busyId === 'bulk'

  return (
    <div className="cart-page">
      <NavBar user={user} authLoading={authLoading} onLogout={logout} />

      <main className="cart-page__main">
        <h1 className="cart-page__title">장바구니</h1>

        {authLoading ? (
          <p className="cart-page__status">로그인 상태 확인 중…</p>
        ) : !user ? (
          <div className="cart-page__empty">
            <p>로그인 후 장바구니를 이용할 수 있습니다.</p>
            <Link className="cart-page__cta" to="/login">
              로그인하기
            </Link>
          </div>
        ) : loading ? (
          <p className="cart-page__status">불러오는 중…</p>
        ) : error ? (
          <p className="cart-page__status cart-page__status--error" role="alert">
            {error}
          </p>
        ) : items.length === 0 ? (
          <div className="cart-page__empty">
            <p>장바구니가 비어 있습니다.</p>
            <Link className="cart-page__cta" to="/#shop">
              쇼핑 계속하기
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-page__toolbar">
              <label className="cart-page__select-all">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allSelected}
                  disabled={bulkBusy}
                  onChange={toggleSelectAll}
                />
                <span>전체 선택</span>
              </label>
              <button
                type="button"
                className="cart-page__delete-selected"
                disabled={selectedIds.size === 0 || bulkBusy}
                onClick={() => void handleRemoveSelected()}
              >
                선택 삭제
                {selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
              </button>
            </div>

            <ul className="cart-page__list">
              {items.map((item) => {
                const unit = item.unitPrice ?? item.product.price
                const checked = selectedIds.has(item._id)
                const itemBusy = busyId === item._id || bulkBusy
                const colorOptions = getProductColorOptions(item.product)
                const showColorPicker = colorOptions.length > 0

                return (
                  <li
                    key={item._id}
                    className={[
                      'cart-page__item',
                      checked ? 'cart-page__item--selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <label className="cart-page__check">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={itemBusy}
                        aria-label={`${item.product.name} 선택`}
                        onChange={() => toggleSelect(item._id)}
                      />
                    </label>
                    <Link
                      to={`/symbol/${item.product._id}`}
                      className="cart-page__thumb"
                    >
                      <img src={item.product.image} alt={item.product.name} />
                    </Link>
                    <div className="cart-page__info">
                      <p className="cart-page__category">{item.product.category}</p>
                      <Link
                        to={`/symbol/${item.product._id}`}
                        className="cart-page__name"
                      >
                        {item.product.name}
                      </Link>
                      <p className="cart-page__price">{formatPrice(unit)}</p>
                      {showColorPicker ? (
                        <div className="cart-page__color">
                          <span className="cart-page__color-label">색상</span>
                          <ColorSelect
                            options={colorOptions}
                            value={item.color ?? colorOptions[0]?.name ?? ''}
                            disabled={itemBusy}
                            aria-label={`${item.product.name} 색상`}
                            onChange={(name) => void handleColorChange(item, name)}
                          />
                        </div>
                      ) : item.color ? (
                        <p className="cart-page__color-text">색상: {item.color}</p>
                      ) : null}
                      <div className="cart-page__actions">
                        <div className="cart-page__qty">
                          <button
                            type="button"
                            aria-label="수량 감소"
                            disabled={itemBusy || item.quantity <= 1}
                            onClick={() => void handleQtyChange(item, -1)}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="수량 증가"
                            disabled={
                              itemBusy || item.quantity >= item.product.stock
                            }
                            onClick={() => void handleQtyChange(item, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <p className="cart-page__line-total">
                      {formatPrice(unit * item.quantity)}
                    </p>
                  </li>
                )
              })}
            </ul>

            <footer className="cart-page__footer">
              <p className="cart-page__summary">
                선택 {selectedCount}개 · 상품 {formatPrice(pricing.subtotal)}
                {pricing.shippingFee > 0
                  ? ` · 배송 ${formatPrice(pricing.shippingFee)}`
                  : ' · 배송 무료'}
                {' · '}
                <strong>합계 {formatPrice(pricing.totalAmount)}</strong>
              </p>
              <div className="cart-page__footer-actions">
                <button
                  type="button"
                  className="cart-page__checkout"
                  disabled={selectedIds.size === 0 || bulkBusy}
                  onClick={goCheckout}
                >
                  주문하기 ({selectedIds.size})
                </button>
              </div>
            </footer>
          </>
        )}
      </main>
    </div>
  )
}
