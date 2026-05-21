import { memo, useCallback, useEffect, useRef, type FormEvent, type MouseEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BrandLogo } from '@/components/BrandLogo'
import { useCartCount } from '@/hooks/useCartCount'
import type { PublicUser } from '@/lib/api'
import { getWelcomeMessage } from '@/lib/welcomeMessage'
import { NAV_CATEGORIES } from './content'
import './NavBar.css'

export type NavBarSearchConfig = {
  open: boolean
  query: string
  onToggle: () => void
  onQueryChange: (query: string) => void
  onSubmit?: () => void
}

export type NavBarProps = {
  user: PublicUser | null
  authLoading: boolean
  onLogout: () => void
  /** 로그인·회원가입 등에서는 카테고리 메뉴 숨김 */
  showCategories?: boolean
  /** 메인 등 — 상단 검색 */
  search?: NavBarSearchConfig
  /** 카테고리 클릭 시 (검색 닫기 등) */
  onCategoryNavigate?: () => void
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function CartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 6h15l-1.5 9h-11L4 4H2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="20" r="1.2" fill="currentColor" />
      <circle cx="18" cy="20" r="1.2" fill="currentColor" />
    </svg>
  )
}

function NavCartLink({ userId }: { userId: string | null | undefined }) {
  const { count } = useCartCount(userId)

  return (
    <Link
      className="nav-bar__cart"
      to="/cart"
      aria-label={count > 0 ? `장바구니, ${count}개` : '장바구니'}
    >
      <CartIcon />
      {count > 0 ? (
        <span className="nav-bar__cart-count" aria-hidden>
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </Link>
  )
}

function NavBarComponent({
  user,
  authLoading,
  onLogout,
  showCategories = true,
  search,
  onCategoryNavigate,
}: NavBarProps) {
  const location = useLocation()
  const searchInputRef = useRef<HTMLInputElement>(null)

  const scrollToCategory = useCallback(
    (href: string) => {
      const hash = href.includes('#') ? href.split('#').pop() : ''
      if (!hash) return
      const el = document.getElementById(hash)
      if (!el) return
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      window.history.replaceState(null, '', `/#${hash}`)
    },
    [],
  )

  function handleCategoryClick(e: MouseEvent<HTMLAnchorElement>, href: string) {
    onCategoryNavigate?.()
    if (location.pathname !== '/') return
    e.preventDefault()
    scrollToCategory(href)
  }

  useEffect(() => {
    if (!search?.open) return
    const id = requestAnimationFrame(() => searchInputRef.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [search?.open])

  useEffect(() => {
    if (!search?.open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') search?.onToggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [search?.open, search?.onToggle])

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    search?.onSubmit?.()
  }

  return (
    <header
      className={[
        'nav-bar',
        showCategories ? '' : 'nav-bar--no-categories',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="nav-bar__top">
        <Link className="nav-bar__logo" to="/">
          <BrandLogo variant="nav" />
        </Link>

        <div className="nav-bar__actions">
          {authLoading ? (
            <span className="nav-bar__muted">확인 중…</span>
          ) : user ? (
            <>
              <span className="nav-bar__welcome">
                {getWelcomeMessage(user)}
              </span>
              <Link className="nav-bar__link nav-bar__orders" to="/orders">
                내 주문 목록
              </Link>
              {user.user_type === 'admin' && (
                <Link className="nav-bar__link nav-bar__admin" to="/admin">
                  Admin
                </Link>
              )}
              <button
                type="button"
                className="nav-bar__link nav-bar__btn"
                onClick={onLogout}
              >
                LOGOUT
              </button>
            </>
          ) : (
            <>
              <Link className="nav-bar__link" to="/login">
                LOGIN
              </Link>
              <Link className="nav-bar__link" to="/signup">
                JOIN
              </Link>
            </>
          )}
          <NavCartLink userId={user?._id} />
          <button
            type="button"
            className={[
              'nav-bar__search',
              search?.open ? 'nav-bar__search--active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label={search?.open ? '검색 닫기' : '검색'}
            aria-expanded={search?.open ?? false}
            disabled={!search}
            onClick={() => search?.onToggle()}
          >
            <SearchIcon />
          </button>
        </div>
      </div>

      {search?.open ? (
        <div className="nav-bar__search-panel">
          <form
            className="nav-bar__search-form"
            role="search"
            onSubmit={handleSearchSubmit}
          >
            <label className="nav-bar__search-label" htmlFor="nav-bar-search-input">
              상품 검색
            </label>
            <div className="nav-bar__search-row">
              <input
                id="nav-bar-search-input"
                ref={searchInputRef}
                type="search"
                className="nav-bar__search-input"
                placeholder="상품명, 카테고리로 검색"
                value={search.query}
                onChange={(e) => search.onQueryChange(e.target.value)}
                autoComplete="off"
              />
              <button type="submit" className="nav-bar__search-submit">
                검색
              </button>
              <button
                type="button"
                className="nav-bar__search-close"
                onClick={() => search.onToggle()}
              >
                닫기
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {showCategories ? (
        <nav className="nav-bar__menu" aria-label="카테고리">
          <ul className="nav-bar__categories">
            {NAV_CATEGORIES.map((item) => (
              <li key={item.category}>
                <a
                  href={item.href}
                  onClick={(e) => handleCategoryClick(e, item.href)}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  )
}

export const NavBar = memo(NavBarComponent)
