import type { ReactNode } from 'react'
import {
  getLightJourneyIndex,
  LIGHT_JOURNEY_STEPS,
} from '@/lib/orderJourney'
import type { Order } from '@/lib/api'

type OrderLightJourneyProps = {
  order: Pick<Order, 'status' | 'payment'>
  className?: string
  /** 「불이 켜질 시간」 단계 라벨 옆 (예: 리뷰하기 전구) */
  litStepExtra?: ReactNode
}

export function OrderLightJourney({
  order,
  className,
  litStepExtra,
}: OrderLightJourneyProps) {
  const activeIndex = getLightJourneyIndex(order.status, order.payment.status)
  if (activeIndex < 0) return null

  return (
    <ol
      className={['order-complete__journey', className].filter(Boolean).join(' ')}
      aria-label="주문 진행"
    >
      {LIGHT_JOURNEY_STEPS.map((step, i) => {
        const done = i < activeIndex
        const active = i === activeIndex
        const state = done ? 'done' : active ? 'active' : 'upcoming'
        return (
          <li
            key={step.key}
            className={`order-complete__journey-step order-complete__journey-step--${state}`}
          >
            <span className="order-complete__journey-dot" aria-hidden />
            <div className="order-complete__journey-step-content">
              <span className="order-complete__journey-label">{step.label}</span>
              {step.key === 'lit' && litStepExtra ? litStepExtra : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
