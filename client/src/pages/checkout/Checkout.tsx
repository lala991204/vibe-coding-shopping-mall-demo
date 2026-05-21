import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthSession } from '@/hooks/useAuthSession'
import {
  createOrderAfterPayment,
  getCart,
  OrderApiError,
  type CartItem,
  type CreateOrderPayload,
} from '@/lib/api'
import { notifyCartUpdated } from '@/lib/cartEvents'
import { calcOrderTotals } from '@/lib/orderPricing'
import {
  createMerchantUid,
  requestPortonePay,
  toImpPayMethod,
  waitForPortone,
} from '@/lib/portone'
import { getProductColorOptions } from '@/lib/productColors'
import { formatPrice } from '@/pages/admin/productUtils'
import { NavBar } from '@/pages/home/NavBar'
import { CheckoutOptionGroup } from './CheckoutOptionGroup'
import {
  DELIVERY_METHODS,
  OPENING_GIFTS,
  PAYMENT_METHODS,
  type DeliveryMethodId,
  type GiftId,
  type PaymentMethodId,
} from './checkoutOptions'
import './Checkout.css'

type CheckoutLocationState = {
  cartItemIds?: string[]
}

function buildOrderName(items: CartItem[]): string {
  if (items.length === 0) return '루미정 주문'
  const first = items[0].product.name
  if (items.length === 1) return first
  return `${first} 외 ${items.length - 1}건`
}

export function CheckoutPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading: authLoading, logout } = useAuthSession()
  const state = (location.state ?? {}) as CheckoutLocationState

  const [items, setItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [recipientName, setRecipientName] = useState('')
  const [phone, setPhone] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [address1, setAddress1] = useState('')
  const [address2, setAddress2] = useState('')
  const [deliveryMemo, setDeliveryMemo] = useState('')
  const [customerNote, setCustomerNote] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethodId>('parcel')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('card')
  const [giftId, setGiftId] = useState<GiftId>('none')
  const [portoneReady, setPortoneReady] = useState(false)

  const cartItemIds = state.cartItemIds ?? []

  useEffect(() => {
    let cancelled = false

    void waitForPortone().then((ready) => {
      if (!cancelled) setPortoneReady(ready)
    })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!user && !authLoading) {
      navigate('/login', { replace: true })
      return
    }
    if (!cartItemIds.length) {
      navigate('/cart', { replace: true })
      return
    }

    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const { cart } = await getCart()
        const idSet = new Set(cartItemIds)
        const selected = (cart.items ?? []).filter((i) => idSet.has(i._id))
        if (!cancelled) {
          if (selected.length !== cartItemIds.length) {
            setError('선택한 상품 중 장바구니에서 찾을 수 없는 항목이 있습니다.')
          }
          setItems(selected)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '장바구니를 불러오지 못했습니다.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [authLoading, cartItemIds, navigate, user])

  useEffect(() => {
    if (!user) return
    setRecipientName(user.name ?? '')
    if (user.address?.trim()) {
      setAddress1(user.address.trim())
    }
  }, [user])

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (item.unitPrice ?? item.product.price) * item.quantity,
        0,
      ),
    [items],
  )

  const pricing = useMemo(
    () => calcOrderTotals(subtotal, 0, deliveryMethod),
    [subtotal, deliveryMethod],
  )

  const isBankTransfer = paymentMethod === 'bank_transfer'
  const isPickup = deliveryMethod === 'pickup'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (items.length === 0 || submitting) return

    const name = recipientName.trim()
    const tel = phone.trim()
    const zip = postalCode.trim()
    const addr1 = address1.trim()

    if (!name || !tel || !zip || !addr1) {
      setError('수령인, 연락처, 우편번호, 주소를 입력해 주세요.')
      return
    }

    if (!portoneReady) {
      setError('결제 모듈을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')
      return
    }

    setSubmitting(true)
    setError(null)

    const merchant_uid = createMerchantUid()
    const orderPayload: CreateOrderPayload = {
      cartItemIds: items.map((i) => i._id),
      deliveryMethod,
      paymentMethod,
      gift: { id: giftId },
      shipping: {
        recipientName: name,
        phone: tel,
        postalCode: zip,
        address1: addr1,
        address2: address2.trim() || undefined,
        deliveryMemo: deliveryMemo.trim() || undefined,
      },
      customerNote: customerNote.trim() || undefined,
    }

    const memberEmail = user?.email?.trim() ?? ''
    if (!memberEmail) {
      setError('회원 이메일이 없습니다.')
      setSubmitting(false)
      return
    }

    let paymentResult = null

    try {
      paymentResult = await requestPortonePay({
        pay_method: toImpPayMethod(paymentMethod),
        merchant_uid,
        name: buildOrderName(items),
        amount: pricing.totalAmount,
        buyer_name: name,
        buyer_tel: tel,
        buyer_email: memberEmail,
        buyer_addr: [addr1, address2.trim()].filter(Boolean).join(' '),
        buyer_postcode: zip,
        m_redirect_url: `${window.location.origin}/checkout`,
      })

      if (!paymentResult.imp_uid) {
        throw new Error('결제 정보를 확인하지 못했습니다.')
      }

      const { order, alreadyProcessed } = await createOrderAfterPayment({
        ...orderPayload,
        imp_uid: paymentResult.imp_uid,
        merchant_uid,
        ...(isBankTransfer
          ? {}
          : {
              paid_amount:
                paymentResult.paid_amount ?? pricing.totalAmount,
            }),
      })

      if (!order?._id) {
        throw new Error('주문 정보를 확인하지 못했습니다.')
      }

      notifyCartUpdated()
      navigate(`/orders/${order._id}/complete`, {
        replace: true,
        state: alreadyProcessed ? { alreadyProcessed: true } : undefined,
      })
    } catch (err) {
      const message =
        err instanceof Error ? err.message : '결제 또는 주문에 실패했습니다.'
      navigate('/orders/failed', {
        replace: true,
        state: {
          message,
          paymentCancelled:
            err instanceof OrderApiError && Boolean(err.paymentCancelled),
          paymentLookupFailed:
            err instanceof OrderApiError && Boolean(err.paymentLookupFailed),
        },
      })
      return
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="checkout-page">
      <NavBar user={user} authLoading={authLoading} onLogout={logout} />

      <main className="checkout-page__main">
        <h1 className="checkout-page__title">주문 / 결제</h1>

        {loading ? (
          <p className="checkout-page__status">불러오는 중…</p>
        ) : items.length === 0 ? (
          <div className="checkout-page__empty">
            <p>{error ?? '주문할 상품이 없습니다.'}</p>
            <Link className="checkout-page__link" to="/cart">
              장바구니로 돌아가기
            </Link>
          </div>
        ) : (
          <form className="checkout-page__layout" onSubmit={handleSubmit} noValidate>
            <section className="checkout-page__section">
              <h2>주문 상품</h2>
              <ul className="checkout-page__items">
                {items.map((item) => {
                  const unit = item.unitPrice ?? item.product.price
                  const colors = getProductColorOptions(item.product)
                  const colorOpt = colors.find((c) => c.name === (item.color ?? ''))
                  return (
                    <li key={item._id} className="checkout-page__item">
                      <img src={item.product.image} alt="" />
                      <div>
                        <p className="checkout-page__item-name">{item.product.name}</p>
                        {item.color ? (
                          <p className="checkout-page__item-meta">
                            {colorOpt ? (
                              <span
                                className="checkout-page__color-dot"
                                style={{ backgroundColor: colorOpt.hex }}
                                aria-hidden
                              />
                            ) : null}
                            {item.color} · {item.quantity}개
                          </p>
                        ) : (
                          <p className="checkout-page__item-meta">{item.quantity}개</p>
                        )}
                      </div>
                      <p className="checkout-page__item-price">
                        {formatPrice(unit * item.quantity)}
                      </p>
                    </li>
                  )
                })}
              </ul>
            </section>

            <section className="checkout-page__section">
              <CheckoutOptionGroup
                name="deliveryMethod"
                legend="배송 방법"
                options={DELIVERY_METHODS}
                value={deliveryMethod}
                onChange={(id) => setDeliveryMethod(id as DeliveryMethodId)}
                disabled={submitting}
              />
            </section>

            <section className="checkout-page__section">
              <h2>{isPickup ? '수령·연락 정보' : '배송 정보'}</h2>
              {isPickup ? (
                <p className="checkout-page__hint">
                  매장 픽업 시에도 연락·본인 확인용 주소를 입력해 주세요. 픽업
                  안내는 주문 완료 후 안내드립니다.
                </p>
              ) : null}
              <div className="checkout-page__grid">
                <label>
                  <span>수령인 *</span>
                  <input
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    required
                    disabled={submitting}
                  />
                </label>
                <label>
                  <span>연락처 *</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010-0000-0000"
                    required
                    disabled={submitting}
                  />
                </label>
                <label>
                  <span>우편번호 *</span>
                  <input
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    required
                    disabled={submitting}
                  />
                </label>
                <label className="checkout-page__field--full">
                  <span>주소 *</span>
                  <input
                    value={address1}
                    onChange={(e) => setAddress1(e.target.value)}
                    required
                    disabled={submitting}
                  />
                </label>
                <label className="checkout-page__field--full">
                  <span>상세 주소</span>
                  <input
                    value={address2}
                    onChange={(e) => setAddress2(e.target.value)}
                    disabled={submitting}
                  />
                </label>
                <label className="checkout-page__field--full">
                  <span>배송 메모</span>
                  <input
                    value={deliveryMemo}
                    onChange={(e) => setDeliveryMemo(e.target.value)}
                    placeholder="부재 시 문 앞에 놓아주세요"
                    disabled={submitting}
                  />
                </label>
                <label className="checkout-page__field--full">
                  <span>요청 사항</span>
                  <textarea
                    rows={2}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    disabled={submitting}
                  />
                </label>
              </div>
            </section>

            <section className="checkout-page__section">
              <CheckoutOptionGroup
                name="paymentMethod"
                legend="결제 방법"
                options={PAYMENT_METHODS}
                value={paymentMethod}
                onChange={(id) => setPaymentMethod(id as PaymentMethodId)}
                disabled={submitting}
              />
            </section>

            <section className="checkout-page__section checkout-page__section--gift">
              <p className="checkout-page__gift-badge">OPENING EVENT</p>
              <CheckoutOptionGroup
                name="gift"
                legend="오픈 기념 사은품"
                options={OPENING_GIFTS}
                value={giftId}
                onChange={(id) => setGiftId(id as GiftId)}
                disabled={submitting}
              />
            </section>

            <aside className="checkout-page__summary">
              <h2>결제 금액</h2>
              <dl>
                <div>
                  <dt>상품 합계</dt>
                  <dd>{formatPrice(pricing.subtotal)}</dd>
                </div>
                <div>
                  <dt>배송비</dt>
                  <dd>
                    {pricing.shippingFee === 0
                      ? '무료'
                      : formatPrice(pricing.shippingFee)}
                  </dd>
                </div>
                <div className="checkout-page__total">
                  <dt>총 결제</dt>
                  <dd>{formatPrice(pricing.totalAmount)}</dd>
                </div>
              </dl>
              <p className="checkout-page__note">
                {isPickup
                  ? '매장 픽업은 배송비가 없습니다.'
                  : '택배: 10만원 이상 무료 배송'}
                {portoneReady
                  ? isBankTransfer
                    ? ' · 가상계좌 발급 후 입금 확인 시 주문이 확정됩니다.'
                    : ' · Portone 결제창에서 결제 후 주문이 생성됩니다.'
                  : ' · 결제 모듈을 불러오는 중입니다.'}
              </p>

              {error ? (
                <p className="checkout-page__error" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                className="checkout-page__submit"
                disabled={submitting || !portoneReady}
              >
                {submitting
                  ? '결제 진행 중…'
                  : isBankTransfer
                    ? '가상계좌 발급 · 주문하기'
                    : '결제하기'}
              </button>
              <Link className="checkout-page__back" to="/cart">
                장바구니로
              </Link>
            </aside>
          </form>
        )}
      </main>
    </div>
  )
}
