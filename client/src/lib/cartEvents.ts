export const CART_UPDATED_EVENT = 'lumijeong-cart-updated'

export function notifyCartUpdated(): void {
  window.dispatchEvent(new Event(CART_UPDATED_EVENT))
}
