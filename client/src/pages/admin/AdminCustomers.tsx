import { useCallback, useEffect, useState } from 'react'
import {
  CUSTOMERS_PAGE_SIZE,
  listCustomersAdmin,
  type AdminCustomer,
  type ProductPagination,
} from '@/lib/api'
import { formatPrice } from './productUtils'
import './AdminCustomers.css'

function IconSearch() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function formatJoined(iso?: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

export function AdminCustomers() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([])
  const [pagination, setPagination] = useState<ProductPagination | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')

  const load = useCallback(async (targetPage: number, searchQuery: string) => {
    setLoading(true)
    setError(null)
    try {
      const { customers: rows, pagination: meta } = await listCustomersAdmin({
        page: targetPage,
        limit: CUSTOMERS_PAGE_SIZE,
        search: searchQuery || undefined,
      })
      setCustomers(rows)
      setPagination(meta)
      setPage(meta.page)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '고객 목록을 불러오지 못했습니다.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    void load(page, search)
  }, [load, page, search])

  const total = pagination?.total ?? 0
  const totalPages = pagination?.totalPages ?? 0
  const currentPage = pagination?.page ?? page

  return (
    <div className="admin-products-page admin-customers-page">
      <header className="admin-products-page__head">
        <div>
          <h2 className="admin-page-header__title">고객 관리</h2>
          <p className="admin-page-header__subtitle">
            가입 고객 {total.toLocaleString('ko-KR')}명
            {totalPages > 0 && ` · ${currentPage} / ${totalPages} 페이지`}
          </p>
        </div>
      </header>

      <div className="admin-products-page__search">
        <span className="admin-products-page__search-icon" aria-hidden>
          <IconSearch />
        </span>
        <input
          type="search"
          placeholder="이름 또는 이메일 검색..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="고객 검색"
        />
      </div>

      {error ? (
        <p className="admin-products-page__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="admin-card admin-products-page__table-card">
        {loading ? (
          <p className="admin-products-page__muted">불러오는 중…</p>
        ) : customers.length === 0 ? (
          <p className="admin-products-page__muted">
            {total === 0 && !search.trim()
              ? '등록된 고객이 없습니다.'
              : '검색 결과가 없습니다.'}
          </p>
        ) : (
          <>
            <div className="admin-products-table-wrap">
              <table className="admin-products-table admin-customers-table">
                <thead>
                  <tr>
                    <th scope="col">고객</th>
                    <th scope="col">가입일</th>
                    <th scope="col">주문 수</th>
                    <th scope="col">총 구매액</th>
                    <th scope="col">마케팅</th>
                    <th scope="col">주소</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer._id}>
                      <td>
                        <p className="admin-orders__customer">{customer.name}</p>
                        <p className="admin-orders__email">{customer.email}</p>
                      </td>
                      <td className="admin-orders__date">
                        {formatJoined(customer.createdAt)}
                      </td>
                      <td>{customer.orderCount.toLocaleString('ko-KR')}건</td>
                      <td>{formatPrice(customer.totalSpent)}</td>
                      <td>
                        <span
                          className={`admin-badge ${
                            customer.marketingOptIn
                              ? 'admin-badge--green'
                              : 'admin-badge--amber'
                          }`}
                        >
                          {customer.marketingOptIn ? '수신' : '미수신'}
                        </span>
                      </td>
                      <td className="admin-customers__address">
                        {customer.address?.trim() ? customer.address : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 ? (
              <nav
                className="admin-products-pagination"
                aria-label="고객 목록 페이지"
              >
                <button
                  type="button"
                  className="admin-products-pagination__btn"
                  disabled={!pagination?.hasPrevPage || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  이전
                </button>
                <span className="admin-products-pagination__info">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="admin-products-pagination__btn"
                  disabled={!pagination?.hasNextPage || loading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  다음
                </button>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
