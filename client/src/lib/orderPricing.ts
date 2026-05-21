/** 서버 Order.FREE_SHIPPING_THRESHOLD 와 동일 */
export const FREE_SHIPPING_THRESHOLD = 100_000
export const DEFAULT_SHIPPING_FEE = 3_000

export function calcShippingFee(
  subtotal: number,
  deliveryMethod: 'parcel' | 'pickup' = 'parcel',
): number {
  if (deliveryMethod === 'pickup') return 0
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : DEFAULT_SHIPPING_FEE
}

export function calcOrderTotals(
  subtotal: number,
  discount = 0,
  deliveryMethod: 'parcel' | 'pickup' = 'parcel',
) {
  const shippingFee = calcShippingFee(subtotal, deliveryMethod)
  const totalAmount = subtotal + shippingFee - discount
  return { subtotal, shippingFee, discount, totalAmount }
}
