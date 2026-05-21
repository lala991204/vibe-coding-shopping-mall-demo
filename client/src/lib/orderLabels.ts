import type { OrderStatus } from '@/lib/api'

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  paid: '주문 확인 중',
  preparing: '상품 준비 중',
  shipping: '배송 중',
  delivered: '배송 완료',
  cancelled: '주문 취소',
  refunded: '환불 완료',
}

/** 서버 Order.ORDER_STATUSES 와 동일 순서 */
export const ORDER_STATUS_LIST: OrderStatus[] = [
  'paid',
  'preparing',
  'shipping',
  'delivered',
  'cancelled',
  'refunded',
]

export type OrderStatusTab = 'all' | OrderStatus

export const ORDER_STATUS_TABS: { key: OrderStatusTab; label: string }[] = [
  { key: 'all', label: '전체' },
  ...ORDER_STATUS_LIST.map((status) => ({
    key: status as OrderStatusTab,
    label: ORDER_STATUS_LABEL[status],
  })),
]

export function orderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABEL[status] ?? status
}

export function filterOrdersByStatusTab<T extends { status: OrderStatus }>(
  orders: T[],
  tab: OrderStatusTab,
): T[] {
  if (tab === 'all') return orders
  return orders.filter((order) => order.status === tab)
}
