export const DELIVERY_METHODS = [
  {
    id: 'parcel',
    label: '택배 배송',
    description: '2–3영업일 내 출고 · 10만원 이상 무료배송',
  },
  {
    id: 'pickup',
    label: '매장 픽업',
    description: '루미정 쇼룸 방문 수령 · 배송비 없음',
  },
] as const

export const PAYMENT_METHODS = [
  {
    id: 'card',
    label: '신용·체크카드',
    description: 'Portone 결제창',
  },
  {
    id: 'bank_transfer',
    label: '가상계좌',
    description: '입금 확인 후 주문 확정',
  },
  {
    id: 'naver_pay',
    label: '네이버페이',
    description: 'Portone 결제창',
  },
  {
    id: 'kakao_pay',
    label: '카카오페이',
    description: 'Portone 결제창',
  },
] as const

/** 오픈 기념 사은품 (조명 스토어 추천) */
export const OPENING_GIFTS = [
  {
    id: 'none',
    label: '사은품 없음',
    description: '사은품을 받지 않습니다.',
  },
  {
    id: 'led_candle',
    label: '미니 LED 캔들 라이트',
    description: '건전지식 · 침실·선반 무드 연출용',
  },
  {
    id: 'bulb_pack',
    label: 'LED 전구 15W 2구',
    description: '따뜻한 색온도 · E26 규격',
  },
  {
    id: 'diffuser_sample',
    label: '디퓨저 오일 샘플',
    description: '라벤더·시더우드 · 5ml 듀오',
  },
  {
    id: 'cable_clip',
    label: '케이블 클립 세트',
    description: '조명·충전선 정리용 6p',
  },
] as const

export type DeliveryMethodId = (typeof DELIVERY_METHODS)[number]['id']
export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]['id']
export type GiftId = (typeof OPENING_GIFTS)[number]['id']

export function deliveryMethodLabel(id: string): string {
  return DELIVERY_METHODS.find((m) => m.id === id)?.label ?? id
}

export function paymentMethodLabel(id: string): string {
  return PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id
}

export function giftLabel(id: string): string {
  return OPENING_GIFTS.find((g) => g.id === id)?.label ?? id
}
