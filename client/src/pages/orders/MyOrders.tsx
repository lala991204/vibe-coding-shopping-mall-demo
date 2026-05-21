import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { OrderLightJourney } from '@/components/OrderLightJourney'
import { useAuthSession } from '@/hooks/useAuthSession'
import { cancelMyOrder, listMyOrders, type Order } from '@/lib/api'
import { OrderReviewForm } from './OrderReviewForm'
import {
  canCustomerCancelOrder,
  countOrdersForMyOrdersTab,
  filterOrdersByMyOrdersTab,
  getOrderListHeadline,
  getOrderListSubcopy,
  isOrderFailed,
  MY_ORDERS_TABS,
  orderUsesLightJourney,
  type MyOrdersTabKey,
} from '@/lib/orderJourney'
import { orderStatusLabel } from '@/lib/orderLabels'
import { formatPrice } from '@/pages/admin/productUtils'
import {
  deliveryMethodLabel,
  paymentMethodLabel,
} from '@/pages/checkout/checkoutOptions'
import { NavBar } from '@/pages/home/NavBar'
import '../checkout/OrderComplete.css'
import './MyOrders.css'

function formatOrderDate(order: Order): string {
  const raw = order.createdAt ?? order.orderedAt
  if (!raw) return ''
  return new Date(raw).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function OrderListCard({
  order,
  onCancel,
  cancelling,
  reviewing,
  onStartReview,
  onReviewSuccess,
  onCloseReview,
}: {
  order: Order
  onCancel: (order: Order) => void
  cancelling: boolean
  reviewing: boolean
  onStartReview: (orderId: string) => void
  onReviewSuccess: (order: Order) => void
  onCloseReview: () => void
}) {
  const failed = isOrderFailed(order.status, order.payment.status)
  const detailTo = `/orders/${order._id}/complete`
  const showCancel = canCustomerCancelOrder(order.status)
  const hasReview = Boolean(order.review?.content?.trim())
  const canReview = order.status === 'delivered' && !hasReview
  const canEditReview = order.status === 'delivered' && hasReview
  const showReviewForm = reviewing && (canReview || canEditReview)

  return (
    <li className="my-orders__item">
      <article
        className={[
          'order-complete__card',
          'my-orders__card',
          failed ? 'order-complete__card--failed' : 'order-complete__card--success',
        ].join(' ')}
      >
        {!failed ? <div className="order-complete__glow" aria-hidden /> : null}

        <p className="order-complete__eyebrow">{order.orderNo}</p>
        <h2 className="order-complete__headline my-orders__card-headline">
          {getOrderListHeadline(order)}
        </h2>
        <p className="order-complete__sub my-orders__card-sub">
          {getOrderListSubcopy(order)}
        </p>

        {orderUsesLightJourney(order.status) ? (
          <OrderLightJourney
            order={order}
            className="my-orders__journey"
            litStepExtra={
              canReview ? (
                <button
                  type="button"
                  className="my-orders__review-btn"
                  disabled={cancelling}
                  onClick={() => onStartReview(order._id)}
                >
                  리뷰하기
                </button>
              ) : canEditReview ? (
                <button
                  type="button"
                  className="my-orders__review-btn my-orders__review-btn--outline"
                  disabled={cancelling}
                  onClick={() => onStartReview(order._id)}
                >
                  리뷰 수정
                </button>
              ) : null
            }
          />
        ) : null}

        <section className="order-complete__summary my-orders__summary">
          <h3 className="order-complete__section-title">주문 상품</h3>
          <ul className="order-complete__extras my-orders__products">
            {order.items.map((item) => (
              <li key={item._id} className="my-orders__product-row">
                {item.image ? (
                  <img
                    className="my-orders__product-thumb"
                    src={item.image}
                    alt=""
                  />
                ) : null}
                <span className="my-orders__product-info">
                  <span className="my-orders__product-name">{item.name}</span>
                  {item.quantity > 1 ? (
                    <span className="my-orders__product-qty"> × {item.quantity}</span>
                  ) : null}
                  {item.color?.trim() ? (
                    <span className="my-orders__product-color"> · {item.color}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
          <p className="order-complete__amount">
            <span className="order-complete__label">결제 금액:</span>{' '}
            {formatPrice(order.pricing.totalAmount)}
          </p>
          <p className="my-orders__status-line">
            <span className="order-complete__label">상태:</span>{' '}
            {orderStatusLabel(order.status)}
            {order.createdAt || order.orderedAt ? (
              <>
                {' '}
                · <span className="my-orders__date">{formatOrderDate(order)}</span>
              </>
            ) : null}
          </p>
          {(order.deliveryMethod || order.payment.method) && (
            <ul className="order-complete__extras">
              {order.deliveryMethod ? (
                <li>
                  <span className="order-complete__label">배송:</span>{' '}
                  {deliveryMethodLabel(order.deliveryMethod)}
                </li>
              ) : null}
              {order.payment.method ? (
                <li>
                  <span className="order-complete__label">결제:</span>{' '}
                  {paymentMethodLabel(order.payment.method)}
                </li>
              ) : null}
              {order.gift && order.gift.id !== 'none' ? (
                <li>
                  <span className="order-complete__label">사은품:</span>{' '}
                  {order.gift.name}
                </li>
              ) : null}
            </ul>
          )}
        </section>

        <div className="order-complete__actions my-orders__card-actions">
          <Link className="order-complete__primary my-orders__detail-link" to={detailTo}>
            주문 상세 보기
          </Link>
          {showCancel ? (
            <button
              type="button"
              className="my-orders__cancel"
              disabled={cancelling}
              onClick={() => onCancel(order)}
            >
              {cancelling ? '취소 처리 중…' : '주문 취소'}
            </button>
          ) : null}
        </div>

        {showReviewForm ? (
          <OrderReviewForm
            orderId={order._id}
            initialReview={canEditReview ? order.review : undefined}
            onSuccess={onReviewSuccess}
            onCancel={onCloseReview}
          />
        ) : null}
      </article>
    </li>
  )
}

function OrdersTabPanel({
  orders,
  onCancel,
  cancellingId,
  reviewingOrderId,
  onStartReview,
  onReviewSuccess,
  onCloseReview,
}: {
  orders: Order[]
  onCancel: (order: Order) => void
  cancellingId: string | null
  reviewingOrderId: string | null
  onStartReview: (orderId: string) => void
  onReviewSuccess: (order: Order) => void
  onCloseReview: () => void
}) {
  if (orders.length === 0) return null

  return (
    <ul className="my-orders__list">
      {orders.map((order) => (
        <OrderListCard
          key={order._id}
          order={order}
          onCancel={onCancel}
          cancelling={cancellingId === order._id}
          reviewing={reviewingOrderId === order._id}
          onStartReview={onStartReview}
          onReviewSuccess={onReviewSuccess}
          onCloseReview={onCloseReview}
        />
      ))}
    </ul>
  )
}

export function MyOrdersPage() {
  const { user, loading: authLoading, logout } = useAuthSession()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<MyOrdersTabKey>('preparing')
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [reviewingOrderId, setReviewingOrderId] = useState<string | null>(null)
  const [reviewError, setReviewError] = useState<string | null>(null)

  function handleStartReview(orderId: string) {
    setReviewError(null)
    setReviewingOrderId((prev) => (prev === orderId ? null : orderId))
  }

  function handleCloseReview() {
    setReviewingOrderId(null)
  }

  function handleReviewSuccess(order: Order) {
    setReviewError(null)
    setReviewingOrderId(null)
    setOrders((prev) => prev.map((o) => (o._id === order._id ? order : o)))
  }

  async function handleCancelOrder(order: Order) {
    const ok = window.confirm(
      `주문번호 ${order.orderNo}을(를) 취소할까요?\n취소 후에는 되돌릴 수 없습니다.`,
    )
    if (!ok) return

    setCancellingId(order._id)
    setCancelError(null)
    try {
      const { order: updated } = await cancelMyOrder(order._id)
      setOrders((prev) =>
        prev.map((o) => (o._id === updated._id ? updated : o)),
      )
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : '주문 취소에 실패했습니다.',
      )
    } finally {
      setCancellingId(null)
    }
  }

  useEffect(() => {
    if (!user && !authLoading) return

    let cancelled = false

    async function load() {
      setLoading(true)
      try {
        const { orders: data } = await listMyOrders()
        if (!cancelled) setOrders(data)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : '주문 목록을 불러오지 못했습니다.',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    if (user) void load()
    else setLoading(false)

    return () => {
      cancelled = true
    }
  }, [user, authLoading])

  const sortedOrders = useMemo(
    () =>
      [...orders].sort((a, b) => {
        const ta = new Date(a.createdAt ?? a.orderedAt ?? 0).getTime()
        const tb = new Date(b.createdAt ?? b.orderedAt ?? 0).getTime()
        return tb - ta
      }),
    [orders],
  )

  const activeTabDef = MY_ORDERS_TABS.find((t) => t.key === activeTab)

  const filteredOrders = useMemo(
    () => filterOrdersByMyOrdersTab(sortedOrders, activeTab),
    [sortedOrders, activeTab],
  )

  const activeTabLabel = activeTabDef?.label ?? '선택'

  return (
    <div className="order-complete my-orders">
      <NavBar user={user} authLoading={authLoading} onLogout={logout} />

      <main className="order-complete__main my-orders__main">
        <header className="my-orders__page-head">
          <p className="order-complete__eyebrow">LUMIJEONG</p>
          <h1 className="my-orders__page-title">주문 내역</h1>
          <p className="my-orders__page-sub">
            당신이 고른 작은 빛들이, 어디쯤 와 있는지 조용히 확인해 보세요.
          </p>
        </header>

        {!user && !authLoading ? (
          <p className="order-complete__status">
            <Link className="order-complete__secondary" to="/login">
              로그인
            </Link>{' '}
            후 이용할 수 있습니다.
          </p>
        ) : loading ? (
          <p className="order-complete__status">불빛을 확인하는 중…</p>
        ) : error ? (
          <article className="order-complete__card order-complete__card--failed">
            <p className="order-complete__fail-detail" role="alert">
              {error}
            </p>
          </article>
        ) : sortedOrders.length === 0 ? (
          <article className="order-complete__card order-complete__card--success">
            <div className="order-complete__glow" aria-hidden />
            <p className="order-complete__eyebrow">LUMIJEONG</p>
            <h2 className="order-complete__headline">아직 담긴 빛이 없어요</h2>
            <p className="order-complete__sub">
              마음에 드는 조명을 찾으시면, 여기에 기록이 남습니다.
            </p>
            <div className="order-complete__actions">
              <Link className="order-complete__primary" to="/">
                쇼핑하러 가기
              </Link>
            </div>
          </article>
        ) : (
          <>
            <div
              className="my-orders__tabs"
              role="tablist"
              aria-label="주문 상태별 보기"
            >
              {MY_ORDERS_TABS.map((tab) => {
                const count = countOrdersForMyOrdersTab(sortedOrders, tab)
                const selected = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    id={`my-orders-tab-${tab.key}`}
                    aria-selected={selected}
                    aria-controls="my-orders-panel"
                    className={`my-orders__tab${selected ? ' my-orders__tab--active' : ''}`}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    {tab.label}
                    <span className="my-orders__tab-count">{count}</span>
                  </button>
                )
              })}
            </div>

            <div
              id="my-orders-panel"
              role="tabpanel"
              aria-labelledby={`my-orders-tab-${activeTab}`}
            >
              {filteredOrders.length === 0 ? (
                <p className="order-complete__status my-orders__empty-tab">
                  {activeTabLabel} 단계의 주문이 없습니다.
                </p>
              ) : (
                <>
                  {cancelError ? (
                    <p className="order-complete__fail-detail my-orders__cancel-error" role="alert">
                      {cancelError}
                    </p>
                  ) : null}
                  {reviewError ? (
                    <p className="order-complete__fail-detail my-orders__cancel-error" role="alert">
                      {reviewError}
                    </p>
                  ) : null}
                  <OrdersTabPanel
                    orders={filteredOrders}
                    onCancel={handleCancelOrder}
                    cancellingId={cancellingId}
                    reviewingOrderId={reviewingOrderId}
                    onStartReview={handleStartReview}
                    onReviewSuccess={handleReviewSuccess}
                    onCloseReview={handleCloseReview}
                  />
                </>
              )}
            </div>
          </>
        )}

        {sortedOrders.length > 0 ? (
          <div className="order-complete__actions my-orders__footer-actions">
            <Link className="order-complete__secondary" to="/">
              쇼핑 계속하기
            </Link>
          </div>
        ) : null}
      </main>
    </div>
  )
}
