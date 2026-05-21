import { useCallback, useEffect, useState } from 'react'
import {
  clearAuthSession,
  getAuthToken,
  getAuthUser,
  getMe,
  saveAuthUser,
  type PublicUser,
} from '@/lib/api'

/** 로컬 세션 복원 + 토큰 유효성 검증 */
export function useAuthSession() {
  const [user, setUser] = useState<PublicUser | null>(() => getAuthUser())
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()))

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      setLoading(false)
      setUser(null)
      return
    }

    let cancelled = false

    getMe()
      .then(({ user: me }) => {
        if (cancelled) return
        saveAuthUser(me)
        setUser(me)
      })
      .catch(() => {
        if (cancelled) return
        clearAuthSession()
        setUser(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const logout = useCallback(() => {
    clearAuthSession()
    setUser(null)
  }, [])

  return { user, loading, logout }
}
