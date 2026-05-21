import { type ReactNode, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAuthSession } from '@/hooks/useAuthSession'
import { getOrder, type Order } from '@/lib/api'
import { OrderLightJourney } from '@/components/OrderLightJourney'
import {
  getFailureCopy,
  isOrderFailed,
} from '@/lib/orderJourney'
import { formatPrice } from '@/pages/admin/productUtils'
import {
  deliveryMethodLabel,
  giftLabel,
  paymentMethodLabel,
} from './checkoutOptions'
import { NavBar } from '@/pages/home/NavBar'
import './OrderComplete.css'

type FailedLocationState = {
  message?: string
  paymentCancelled?: boolean
  paymentLookupFailed?: boolean
}

function formatAddress(order: Order): string {
  const { postalCode, address1, address2 } = order.shipping
  const base = `[${postalCode}] ${address1}`
  return address2?.trim() ? `${base} ${address2.trim()}` : base
}

function ShippingConfirm({ order }: { order: Order }) {
  const { shipping, deliveryMethod } = order
  return (
    <section className="order-complete__shipping">
      <h2 className="order-complete__section-title">배송 정보 확인</h2>
      <dl className="order-complete__shipping-list">
        <div className="order-complete__shipping-row">
          <dt>이름:</dt>
          <dd>{shipping.recipientName}</dd>
        </div>
        <div className="order-complete__shipping-row">
          <dt>전화번호:</dt>
          <dd>{shipping.phone}</dd>
        </div>
        <div className="order-complete__shipping-row">
          <dt>주소:</dt>
          <dd>{formatAddress(order)}</dd>
        </div>
        {deliveryMethod ? (
          <div className="order-complete__shipping-row">
            <dt>배송:</dt>
            <dd>{deliveryMethodLabel(deliveryMethod)}</dd>
          </div>
        ) : null}
        {shipping.deliveryMemo?.trim() ? (
          <div className="order-complete__shipping-row">
            <dt>배송 메모:</dt>
            <dd>{shipping.deliveryMemo}</dd>
          </div>
        ) : null}
        {order.customerNote?.trim() ? (
          <div className="order-complete__shipping-row">
            <dt>요청 사항:</dt>
            <dd>{order.customerNote}</dd>
          </div>
        ) : null}
      </dl>
    </section>
  )
}

function OrderPurchasedItems({ order }: { order: Order }) {
  if (!order.items.length) return null

  return (
    <section className="order-complete__items-section" aria-label="주문 상품">
      <h2 className="order-complete__section-title">주문 상품</h2>
      <ul className="order-complete__items">
        {order.items.map((item) => (
          <li key={item._id} className="order-complete__item">
            <img
              className="order-complete__item-img"
              src={item.image}
              alt=""
            />
            <div className="order-complete__item-body">
              <p className="order-complete__item-name">{item.name}</p>
              <p className="order-complete__item-meta">
                {item.color?.trim() ? (
                  <>
                    {item.colorHex?.trim() ? (
                      <span
                        className="order-complete__item-color"
                        style={{ backgroundColor: item.colorHex }}
                        aria-hidden
                      />
                    ) : null}
                    {item.color}
                    {' · '}
                  </>
                ) : null}
                {item.quantity}개 · {formatPrice(item.lineTotal)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function OrderSummary({ order }: { order: Order }) {
  return (
    <section className="order-complete__summary">
      <OrderPurchasedItems order={order} />
      <p className="order-complete__order-no">
        <span className="order-complete__label">주문번호:</span> {order.orderNo}
      </p>
      <p className="order-complete__amount">
        <span className="order-complete__label">결제 금액:</span>{' '}
        {formatPrice(order.pricing.totalAmount)}
      </p>
      <ul className="order-complete__extras">
        {order.payment.method ? (
          <li>
            <span className="order-complete__label">결제:</span>{' '}
            {paymentMethodLabel(order.payment.method)}
          </li>
        ) : null}
        {order.gift && order.gift.id !== 'none' ? (
          <li>
            <span className="order-complete__label">사은품:</span>{' '}
            {order.gift.name ?? giftLabel(order.gift.id)}
          </li>
        ) : null}
      </ul>
    </section>
  )
}

function PageActions() {
  return (
    <div className="order-complete__actions">
      <Link className="order-complete__primary" to="/">
        쇼핑 계속하기
      </Link>
      <Link className="order-complete__secondary" to="/orders">
        주문 내역 보기
      </Link>
    </div>
  )
}

function SuccessView({ order }: { order: Order }) {
  const paymentPending = order.payment.status === 'pending'

  return (
    <article className="order-complete__card order-complete__card--success">
      <div className="order-complete__glow" aria-hidden />
      <p className="order-complete__eyebrow">LUMIJEONG</p>
      <h1 className="order-complete__headline">
        {paymentPending ? '작은 빛을 기다리고 있어요' : '작은 빛을 준비하고 있어요'}
      </h1>
      <p className="order-complete__sub">
        {paymentPending
          ? '입금이 확인되면 포장을 시작합니다. 조금만 기다려 주세요.'
          : '당신의 공간을 밝힐 조명이 조심스럽게 준비되고 있습니다.'}
      </p>

      <OrderLightJourney order={order} />

      {paymentPending && order.payment.method === 'bank_transfer' ? (
        <p className="order-complete__bank" role="status">
          <span className="order-complete__label">입금 계좌:</span> 국민 123-456-789012
          (예금주 루미정)
          <br />
          입금자명에 주문번호를 기재해 주세요.
        </p>
      ) : null}

      <OrderSummary order={order} />
      <ShippingConfirm order={order} />
      <PageActions />
    </article>
  )
}

function FailedView({
  description,
  order,
  detail,
  hint,
}: {
  description: string
  order?: Order | null
  detail?: string | null
  hint?: string | null
}) {
  return (
    <article className="order-complete__card order-complete__card--failed">
      <p className="order-complete__eyebrow">LUMIJEONG</p>
      <h1 className="order-complete__headline order-complete__headline--failed">
        주문에 실패하였습니다.
      </h1>
      <p className="order-complete__sub">{description}</p>
      {hint ? <p className="order-complete__fail-hint">{hint}</p> : null}
      {detail ? (
        <p className="order-complete__fail-detail" role="alert">
          {detail}
        </p>
      ) : null}
      {order ? (
        <>
          <OrderSummary order={order} />
          <ShippingConfirm order={order} />
        </>
      ) : null}
      <div className="order-complete__actions">
        <Link className="order-complete__primary" to="/checkout">
          다시 주문하기
        </Link>
        <Link className="order-complete__secondary" to="/cart">
          장바구니로
        </Link>
        <Link className="order-complete__secondary" to="/">
          홈으로
        </Link>
      </div>
    </article>
  )
}

export function OrderCompletePage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const failedState = (location.state ?? {}) as FailedLocationState
  const isFailedRoute = location.pathname.endsWith('/failed')

  const { user, loading: authLoading, logout } = useAuthSession()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(!isFailedRoute)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isFailedRoute) {
      setLoading(false)
      setError(failedState.message ?? '주문 또는 결제에 실패했습니다.')
      return
    }

    if (!id) {
      setError('주문을 찾을 수 없습니다.')
      setLoading(false)
      return
    }

    let cancelled = false

    async function load() {
      try {
        const { order: data } = await getOrder(id!)
        if (!cancelled) setOrder(data)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '주문을 불러오지 못했습니다.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [
    id,
    isFailedRoute,
    failedState.message,
    failedState.paymentCancelled,
    failedState.paymentLookupFailed,
  ])

  const orderFailed =
    order !== null && isOrderFailed(order.status, order.payment.status)

  const failureOptions = {
    errorMessage: error,
    paymentCancelled: failedState.paymentCancelled,
    paymentLookupFailed: failedState.paymentLookupFailed,
  }

  let main: ReactNode
  if (loading) {
    main = <p className="order-complete__status">불빛을 확인하는 중…</p>
  } else if (isFailedRoute || (error && !order)) {
    const copy = getFailureCopy(failureOptions)
    main = (
      <FailedView
        description={copy.description}
        hint={copy.hint}
        detail={error}
      />
    )
  } else if (order && orderFailed) {
    const copy = getFailureCopy({
      hasOrder: true,
      orderStatus: order.status,
    })
    main = (
      <FailedView
        description={copy.description}
        hint={copy.hint}
        order={order}
      />
    )
  } else if (order) {
    main = <SuccessView order={order} />
  } else {
    const copy = getFailureCopy(failureOptions)
    main = (
      <FailedView
        description={copy.description}
        hint={copy.hint}
        detail={error}
      />
    )
  }

  return (
    <div className="order-complete">
      <NavBar user={user} authLoading={authLoading} onLogout={logout} />
      <main className="order-complete__main">{main}</main>
    </div>
  )
}
