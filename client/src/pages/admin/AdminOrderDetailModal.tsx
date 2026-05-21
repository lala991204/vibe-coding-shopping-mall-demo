import { useEffect } from 'react'
import type { Order } from '@/lib/api'
import { orderStatusLabel } from '@/lib/orderLabels'
import {
  deliveryMethodLabel,
  giftLabel,
  paymentMethodLabel,
} from '@/pages/checkout/checkoutOptions'
import { formatPrice } from './productUtils'
import './AdminOrders.css'

function formatAddress(order: Order): string {
  const { postalCode, address1, address2 } = order.shipping
  const base = `[${postalCode}] ${address1}`
  return address2?.trim() ? `${base} ${address2.trim()}` : base
}

function customerName(order: Order): string {
  const u = order.user
  if (u && typeof u === 'object' && 'name' in u) return u.name
  return '—'
}

function customerEmail(order: Order): string {
  const u = order.user
  if (u && typeof u === 'object' && 'email' in u) return u.email
  return '—'
}

type AdminOrderDetailModalProps = {
  order: Order
  loading?: boolean
  onClose: () => void
}

export function AdminOrderDetailModal({
  order,
  loading = false,
  onClose,
}: AdminOrderDetailModalProps) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const { shipping } = order

  return (
    <div
      className="admin-order-modal__overlay"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="admin-order-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-order-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-order-modal__head">
          <h3 id="admin-order-modal-title" className="admin-order-modal__title">
            주문 상세
          </h3>
          <button
            type="button"
            className="admin-order-modal__close"
            onClick={onClose}
            aria-label="닫기"
          >
            ×
          </button>
        </header>

        {loading ? (
          <p className="admin-order-modal__loading">불러오는 중…</p>
        ) : (
          <div className="admin-order-modal__body">
            <section className="admin-order-modal__section">
              <h4 className="admin-order-modal__section-title">주문 정보</h4>
              <dl className="admin-order-modal__dl">
                <div>
                  <dt>주문번호</dt>
                  <dd>{order.orderNo}</dd>
                </div>
                <div>
                  <dt>주문일시</dt>
                  <dd>
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleString('ko-KR')
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt>상태</dt>
                  <dd>{orderStatusLabel(order.status)}</dd>
                </div>
                <div>
                  <dt>결제 금액</dt>
                  <dd>{formatPrice(order.pricing.totalAmount)}</dd>
                </div>
                {order.payment.method ? (
                  <div>
                    <dt>결제 방법</dt>
                    <dd>{paymentMethodLabel(order.payment.method)}</dd>
                  </div>
                ) : null}
                {order.deliveryMethod ? (
                  <div>
                    <dt>배송 방법</dt>
                    <dd>{deliveryMethodLabel(order.deliveryMethod)}</dd>
                  </div>
                ) : null}
                {order.gift && order.gift.id !== 'none' ? (
                  <div>
                    <dt>사은품</dt>
                    <dd>{order.gift.name ?? giftLabel(order.gift.id)}</dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <section className="admin-order-modal__section">
              <h4 className="admin-order-modal__section-title">주문 고객</h4>
              <dl className="admin-order-modal__dl">
                <div>
                  <dt>이름</dt>
                  <dd>{customerName(order)}</dd>
                </div>
                <div>
                  <dt>이메일</dt>
                  <dd>{customerEmail(order)}</dd>
                </div>
              </dl>
            </section>

            <section className="admin-order-modal__section">
              <h4 className="admin-order-modal__section-title">주문 상품</h4>
              <ul className="admin-order-modal__items">
                {order.items.map((item) => (
                  <li key={item._id} className="admin-order-modal__item">
                    <img src={item.image} alt="" />
                    <div>
                      <p className="admin-order-modal__item-name">{item.name}</p>
                      <p className="admin-order-modal__item-meta">
                        {item.color?.trim() ? `${item.color} · ` : ''}
                        {item.quantity}개 · {formatPrice(item.lineTotal)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="admin-order-modal__section">
              <h4 className="admin-order-modal__section-title">배송 정보</h4>
              <dl className="admin-order-modal__dl">
                <div>
                  <dt>수령인</dt>
                  <dd>{shipping.recipientName}</dd>
                </div>
                <div>
                  <dt>연락처</dt>
                  <dd>{shipping.phone}</dd>
                </div>
                <div>
                  <dt>주소</dt>
                  <dd>{formatAddress(order)}</dd>
                </div>
                {shipping.deliveryMemo?.trim() ? (
                  <div>
                    <dt>배송 메모</dt>
                    <dd>{shipping.deliveryMemo}</dd>
                  </div>
                ) : null}
              </dl>
            </section>

            {order.customerNote?.trim() ? (
              <section className="admin-order-modal__section">
                <h4 className="admin-order-modal__section-title">요청 사항</h4>
                <p className="admin-order-modal__note">{order.customerNote}</p>
              </section>
            ) : null}
          </div>
        )}

        <footer className="admin-order-modal__foot">
          <button type="button" className="admin-order-modal__btn" onClick={onClose}>
            닫기
          </button>
        </footer>
      </div>
    </div>
  )
}
