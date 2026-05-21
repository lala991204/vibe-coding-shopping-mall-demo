import type { Order, OrderStatus } from '@/lib/api'
import { ORDER_STATUS_LABEL, orderStatusLabel } from '@/lib/orderLabels'

export const LIGHT_JOURNEY_STEPS = [
  { key: 'choosing', label: '빛을 준비하는 중' },
  { key: 'packing', label: '조심히 포장하는 중' },
  { key: 'moving', label: '당신의 공간으로 이동 중' },
  { key: 'lit', label: '불이 켜질 시간' },
] as const

/** 현재 진행 단계 인덱스 (0–3). 실패·취소 시 -1 */
export function getLightJourneyIndex(
  status: OrderStatus,
  _paymentStatus: 'pending' | 'completed' | 'failed',
): number {
  if (status === 'cancelled' || status === 'refunded') return -1
  if (status === 'delivered') return 3
  if (status === 'shipping') return 2
  if (status === 'preparing') return 1
  if (status === 'paid') return 0
  return 0
}

/** 주문 상태 ↔ 빛의 여정 단계 (취소·환불 제외) */
export function getJourneyLabelForStatus(status: OrderStatus): string | null {
  if (status === 'delivered') {
    return LIGHT_JOURNEY_STEPS[3].label
  }
  if (status === 'shipping') return LIGHT_JOURNEY_STEPS[2].label
  if (status === 'preparing') {
    return LIGHT_JOURNEY_STEPS[1].label
  }
  if (status === 'paid') {
    return LIGHT_JOURNEY_STEPS[0].label
  }
  return null
}

export function orderUsesLightJourney(status: OrderStatus): boolean {
  return getJourneyLabelForStatus(status) !== null
}

/** 고객이 목록에서 직접 취소 가능한 주문 상태 */
export const CUSTOMER_CANCELLABLE_STATUSES: OrderStatus[] = ['paid', 'preparing']

export function canCustomerCancelOrder(status: OrderStatus): boolean {
  return CUSTOMER_CANCELLABLE_STATUSES.includes(status)
}

/** 주문 목록 카드용 헤드라인 */
export function getOrderListHeadline(order: Pick<Order, 'status'>): string {
  return orderStatusLabel(order.status)
}

export function getOrderListSubcopy(
  order: Pick<Order, 'status' | 'payment' | 'review'>,
): string {
  const { status } = order

  if (status === 'paid') {
    if (order.payment.status === 'pending') {
      return '입금 확인 후 포장을 시작합니다.'
    }
    return '주문이 확인되었습니다. 곧 포장을 시작합니다.'
  }
  if (status === 'delivered') {
    if (order.review?.content?.trim()) {
      return '리뷰가 등록된 주문입니다. 감사합니다.'
    }
    return '곧 당신의 공간에서 불이 켜질 시간이 다가옵니다.'
  }
  if (status === 'cancelled') {
    return '취소된 주문입니다.'
  }
  if (status === 'refunded') {
    return '환불이 완료된 주문입니다.'
  }
  if (status === 'shipping') {
    return '조심히 포장한 조명이 당신의 공간으로 이동 중입니다.'
  }
  if (status === 'preparing') {
    return '당신의 공간을 밝힐 조명을 조심히 포장하고 있습니다.'
  }
  return '당신의 공간을 밝힐 조명을 조심히 포장하고 있습니다.'
}

/** 주문 목록 상단 탭 */
export type MyOrdersTabKey =
  | 'paid'
  | 'preparing'
  | 'shipping'
  | 'delivered'
  | 'cancelled'
  | 'refunded'

export type MyOrdersTab = {
  key: MyOrdersTabKey
  /** 탭 표시명 (ORDER_STATUS_LABEL 기준) */
  label: string
  statuses: OrderStatus[]
  showJourney: boolean
  cardVariant: 'success' | 'failed'
}

export const MY_ORDERS_TABS: MyOrdersTab[] = [
  {
    key: 'paid',
    label: ORDER_STATUS_LABEL.paid,
    statuses: ['paid'],
    showJourney: true,
    cardVariant: 'success',
  },
  {
    key: 'preparing',
    label: ORDER_STATUS_LABEL.preparing,
    statuses: ['preparing'],
    showJourney: true,
    cardVariant: 'success',
  },
  {
    key: 'shipping',
    label: ORDER_STATUS_LABEL.shipping,
    statuses: ['shipping'],
    showJourney: true,
    cardVariant: 'success',
  },
  {
    key: 'delivered',
    label: ORDER_STATUS_LABEL.delivered,
    statuses: ['delivered'],
    showJourney: true,
    cardVariant: 'success',
  },
  {
    key: 'cancelled',
    label: ORDER_STATUS_LABEL.cancelled,
    statuses: ['cancelled'],
    showJourney: false,
    cardVariant: 'failed',
  },
  {
    key: 'refunded',
    label: ORDER_STATUS_LABEL.refunded,
    statuses: ['refunded'],
    showJourney: false,
    cardVariant: 'failed',
  },
]

export function filterOrdersByMyOrdersTab<T extends { status: OrderStatus }>(
  orders: T[],
  tab: MyOrdersTabKey,
): T[] {
  const def = MY_ORDERS_TABS.find((t) => t.key === tab)
  if (!def) return orders
  return orders.filter((o) => def.statuses.includes(o.status))
}

export function countOrdersForMyOrdersTab<T extends { status: OrderStatus }>(
  orders: T[],
  tab: MyOrdersTab,
): number {
  return orders.filter((o) => tab.statuses.includes(o.status)).length
}

export function isOrderFailed(
  status: OrderStatus,
  paymentStatus: 'pending' | 'completed' | 'failed',
): boolean {
  return (
    status === 'cancelled' ||
    status === 'refunded' ||
    paymentStatus === 'failed'
  )
}

function isPaymentCancelledMessage(message: string): boolean {
  return /결제를 취소|결제 취소|cancel/i.test(message)
}

/** 조명 컨셉 실패 화면 문구 */
export function getFailureCopy(options: {
  errorMessage?: string | null
  hasOrder?: boolean
  orderStatus?: OrderStatus
  paymentCancelled?: boolean
  paymentLookupFailed?: boolean
}): { description: string; hint?: string } {
  const msg = options.errorMessage?.trim() ?? ''
  const refunded =
    options.paymentCancelled === true ||
    /자동 취소|자동 환불/.test(msg)

  if (options.paymentLookupFailed) {
    return {
      description:
        '결제는 완료됐을 수 있으나, 서버에서 결제 내역을 확인하지 못했습니다.',
      hint: 'Portone 콘솔의 REST API Key·Secret이 결제 가맹점 코드(imp78232356)와 같은 계정인지 확인해 주세요. 문제가 계속되면 고객센터로 문의해 주세요.',
    }
  }

  if (refunded) {
    return {
      description:
        '주문 처리에 실패해 결제가 자동 취소(환불)되었습니다. 카드사·PG사 반영까지 3~5영업일이 걸릴 수 있습니다.',
      hint: '마음이 바뀌시면 언제든 다시 주문하실 수 있습니다.',
    }
  }

  if (options.hasOrder && options.orderStatus) {
    if (
      options.orderStatus === 'cancelled' ||
      options.orderStatus === 'refunded'
    ) {
      return {
        description:
          '주문이 취소되었습니다. 궁금한 점이 있으시면 고객센터로 문의해 주세요.',
      }
    }
  }

  if (isPaymentCancelledMessage(msg)) {
    return {
      description:
        '이번엔, 당신의 공간으로 향할 작은 빛이 아직 켜지지 않았어요. 잠시 뒤 다시 맡겨 주세요.',
      hint: '언제든 다시 찾아오셔도, 조용히 기다리고 있을게요.',
    }
  }

  if (msg && /찾을 수 없|불러오지 못|확인할 수 없/i.test(msg)) {
    return {
      description: '주문 내역을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.',
    }
  }

  if (options.hasOrder) {
    return {
      description: '결제가 완료되지 않아 주문이 확정되지 않았습니다.',
    }
  }

  return {
    description:
      '결제나 주문 처리 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.',
  }
}
