import { useCallback, useEffect, useState } from 'react'
import { getCart, getCartItemCount, isLoggedIn } from '@/lib/api'
import { CART_UPDATED_EVENT } from '@/lib/cartEvents'

export function useCartCount(
  userId: string | null | undefined,
): { count: number; refresh: () => void } {
  const [count, setCount] = useState(0)

  const refresh = useCallback(() => {
    if (!userId || !isLoggedIn()) {
      setCount(0)
      return
    }

    getCart()
      .then(({ cart }) => setCount(getCartItemCount(cart)))
      .catch(() => setCount(0))
  }, [userId])

  useEffect(() => {
    refresh()
    window.addEventListener(CART_UPDATED_EVENT, refresh)
    return () => window.removeEventListener(CART_UPDATED_EVENT, refresh)
  }, [refresh])

  return { count, refresh }
}
