import { useCallback, useEffect, useState } from 'react'
import {
  getOrder,
  listOrdersAdmin,
  updateOrderStatus,
  type Order,
  type OrderStatus,
} from '@/lib/api'
import { orderStatusLabel } from '@/lib/orderLabels'
import { formatPrice } from './productUtils'
import { orderHasReview } from '@/lib/orderReview'
import { AdminOrderDetailModal } from './AdminOrderDetailModal'
import { AdminOrderReviewModal } from './AdminOrderReviewModal'
import './AdminOrders.css'

const ADMIN_STATUSES: OrderStatus[] = [
  'paid',
  'preparing',
  'shipping',
  'delivered',
  'cancelled',
  'refunded',
]

function customerName(order: Order): string {
  const u = order.user
  if (u && typeof u === 'object' && 'name' in u) return u.name
  return '—'
}

function customerEmail(order: Order): string {
  const u = order.user
  if (u && typeof u === 'object' && 'email' in u) return u.email
  return ''
}

function OrderProductsCell({ order }: { order: Order }) {
  const items = order.items ?? []
  if (items.length === 0) {
    return <span className="admin-orders__product-more">—</span>
  }

  const [first, ...rest] = items

  return (
    <div className="admin-orders__products-wrap">
      <ul className="admin-orders__products">
        <li className="admin-orders__product">
          <img
            className="admin-orders__product-img"
            src={first.image}
            alt=""
          />
          <p className="admin-orders__product-name">{first.name}</p>
        </li>
        {rest.map((item) => (
          <li key={item._id} className="admin-orders__product">
            <img
              className="admin-orders__product-img"
              src={item.image}
              alt=""
            />
            <p className="admin-orders__product-name">{item.name}</p>
          </li>
        ))}
      </ul>
      {rest.length > 0 ? (
        <p className="admin-orders__product-more">총 {items.length}종</p>
      ) : null}
    </div>
  )
}

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [detailOrder, setDetailOrder] = useState<Order | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { orders: data } = await listOrdersAdmin({
        limit: 50,
        status: statusFilter || undefined,
      })
      setOrders(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '주문 목록을 불러오지 못했습니다.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    void load()
  }, [load])

  async function handleStatusChange(orderId: string, status: OrderStatus) {
    setBusyId(orderId)
    try {
      await updateOrderStatus(orderId, { status })
      await load()
      if (detailOrder?._id === orderId) {
        const { order: refreshed } = await getOrder(orderId)
        setDetailOrder(refreshed)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '상태 변경에 실패했습니다.')
    } finally {
      setBusyId(null)
    }
  }

  async function openDetail(order: Order) {
    setDetailOrder(order)
    setDetailLoading(true)
    setError(null)
    try {
      const { order: full } = await getOrder(order._id)
      setDetailOrder(full)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '주문 상세를 불러오지 못했습니다.',
      )
      setDetailOrder(null)
    } finally {
      setDetailLoading(false)
    }
  }

  function closeDetail() {
    setDetailOrder(null)
    setDetailLoading(false)
  }

  return (
    <div className="admin-products-page">
      <header className="admin-products-page__head">
        <div>
          <h2 className="admin-page-header__title">전체 고객 주문 목록</h2>
          <p className="admin-page-header__subtitle">
            주문 상품·고객 정보를 확인하고 상태를 변경할 수 있습니다.
          </p>
        </div>
        <label className="admin-orders-filter">
          <span>상태</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
          >
            <option value="">전체</option>
            {ADMIN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {orderStatusLabel(s)}
              </option>
            ))}
          </select>
        </label>
      </header>

      {error ? (
        <p className="admin-products-page__error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="admin-products-page__muted">불러오는 중…</p>
      ) : orders.length === 0 ? (
        <p className="admin-products-page__muted">주문이 없습니다.</p>
      ) : (
        <div className="admin-card admin-orders__table-wrap">
          <table className="admin-orders__table">
            <thead>
              <tr>
                <th scope="col">상품정보</th>
                <th scope="col">주문일자</th>
                <th scope="col">주문고객</th>
                <th scope="col">주문번호</th>
                <th scope="col">주문금액</th>
                <th scope="col">주문상태</th>
                <th scope="col">관리</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td>
                    <OrderProductsCell order={order} />
                  </td>
                  <td className="admin-orders__date">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleString('ko-KR')
                      : '—'}
                  </td>
                  <td>
                    <p className="admin-orders__customer">{customerName(order)}</p>
                    <p className="admin-orders__email">{customerEmail(order)}</p>
                  </td>
                  <td className="admin-orders__id">{order.orderNo}</td>
                  <td>{formatPrice(order.pricing.totalAmount)}</td>
                  <td>
                    <select
                      className="admin-orders__status-select"
                      value={order.status}
                      disabled={busyId === order._id}
                      onChange={(e) =>
                        void handleStatusChange(
                          order._id,
                          e.target.value as OrderStatus,
                        )
                      }
                    >
                      {ADMIN_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {orderStatusLabel(s)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div className="admin-orders__actions">
                      <button
                        type="button"
                        className="admin-orders__detail-btn"
                        disabled={busyId === order._id}
                        onClick={() => void openDetail(order)}
                      >
                        상세 보기
                      </button>
                      {orderHasReview(order) ? (
                        <button
                          type="button"
                          className="admin-orders__review-btn"
                          disabled={busyId === order._id}
                          onClick={() => setReviewOrder(order)}
                        >
                          리뷰 보기
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detailOrder ? (
        <AdminOrderDetailModal
          order={detailOrder}
          loading={detailLoading}
          onClose={closeDetail}
        />
      ) : null}

      {reviewOrder ? (
        <AdminOrderReviewModal
          order={reviewOrder}
          onClose={() => setReviewOrder(null)}
        />
      ) : null}
    </div>
  )
}
