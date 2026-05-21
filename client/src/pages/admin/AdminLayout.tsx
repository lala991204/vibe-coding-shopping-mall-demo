import { useEffect } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { BrandLogo } from '@/components/BrandLogo'
import { useAuthSession } from '@/hooks/useAuthSession'
import { IconMenu } from './AdminIcons'
import { AdminSidebar } from './AdminSidebar'
import '../Admin.css'

export function AdminLayout() {
  const navigate = useNavigate()
  const { user, loading, logout } = useAuthSession()

  useEffect(() => {
    if (loading) return
    if (!user || user.user_type !== 'admin') {
      navigate('/login', { replace: true })
    }
  }, [loading, user, navigate])

  if (loading) {
    return (
      <div className="admin-page admin-page--loading">
        <p>확인 중…</p>
      </div>
    )
  }

  if (!user || user.user_type !== 'admin') {
    return null
  }

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <button type="button" className="admin-topbar__menu" aria-label="메뉴">
          <IconMenu />
        </button>
        <Link className="admin-topbar__brand" to="/">
          <BrandLogo variant="admin" suffix="ADMIN" showTagline={false} />
        </Link>
        <div className="admin-topbar__right">
          <span className="admin-topbar__user">관리자님</span>
          <button type="button" className="admin-topbar__logout" onClick={logout}>
            로그아웃
          </button>
          <Link className="admin-topbar__site" to="/cart">
            장바구니
          </Link>
          <Link className="admin-topbar__site" to="/">
            메인으로
          </Link>
        </div>
      </header>

      <div className="admin-body">
        <AdminSidebar />
        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
