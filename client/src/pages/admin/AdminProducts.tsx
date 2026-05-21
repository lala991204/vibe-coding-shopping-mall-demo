import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  deleteProduct,
  listProducts,
  PRODUCTS_PAGE_SIZE,
  type Product,
  type ProductPagination,
} from '@/lib/api'
import { formatPrice, getProductStatus } from './productUtils'
import './AdminProducts.css'

function IconSearch() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function IconPlus() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function IconEdit() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 20h4l10.5-10.5a2.12 2.12 0 00-3-3L5 17v3zM14 6l3 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconTrash() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7h16M9 7V5h6v2M10 11v6M14 11v6M6 7l1 12h10l1-12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [pagination, setPagination] = useState<ProductPagination | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadProducts = useCallback(async (targetPage: number, searchQuery: string) => {
    setLoading(true)
    setError(null)
    try {
      const { products: items, pagination: meta } = await listProducts({
        page: targetPage,
        limit: PRODUCTS_PAGE_SIZE,
        search: searchQuery || undefined,
      })
      setProducts(items)
      setPagination(meta)
      setPage(meta.page)
    } catch (err) {
      setError(err instanceof Error ? err.message : '상품 목록을 불러오지 못했습니다.')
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
    loadProducts(page, search)
  }, [loadProducts, page, search])

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`「${name}」 상품을 삭제할까요?`)) return
    setDeletingId(id)
    try {
      await deleteProduct(id)
      const nextPage =
        products.length === 1 && page > 1 ? page - 1 : page
      await loadProducts(nextPage, search)
    } catch (err) {
      alert(err instanceof Error ? err.message : '삭제에 실패했습니다.')
    } finally {
      setDeletingId(null)
    }
  }

  const total = pagination?.total ?? 0
  const totalPages = pagination?.totalPages ?? 0
  const currentPage = pagination?.page ?? page

  return (
    <div className="admin-products-page">
      <header className="admin-products-page__head">
        <div>
          <h2 className="admin-page-header__title">상품 관리</h2>
          <p className="admin-page-header__subtitle">
            총 {total}개의 상품
            {totalPages > 0 && ` · ${currentPage} / ${totalPages} 페이지`}
          </p>
        </div>
        <Link className="admin-products-page__add" to="/admin/products/new">
          <IconPlus />
          상품 추가
        </Link>
      </header>

      <div className="admin-products-page__search">
        <span className="admin-products-page__search-icon" aria-hidden>
          <IconSearch />
        </span>
        <input
          type="search"
          placeholder="상품명 검색..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="상품명 검색"
        />
      </div>

      {error && (
        <p className="admin-products-page__error" role="alert">
          {error}
        </p>
      )}

      <div className="admin-card admin-products-page__table-card">
        {loading ? (
          <p className="admin-products-page__muted">불러오는 중…</p>
        ) : products.length === 0 ? (
          <p className="admin-products-page__muted">
            {total === 0 && !search.trim()
              ? '등록된 상품이 없습니다. 상품을 추가해 주세요.'
              : '검색 결과가 없습니다.'}
          </p>
        ) : (
          <>
            <div className="admin-products-table-wrap">
            <table className="admin-products-table">
              <thead>
                <tr>
                  <th scope="col">상품</th>
                  <th scope="col">카테고리</th>
                  <th scope="col">가격</th>
                  <th scope="col">재고</th>
                  <th scope="col">상태</th>
                  <th scope="col">관리</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const status = getProductStatus(product.stock ?? 0)
                  return (
                    <tr key={product._id}>
                      <td>
                        <div className="admin-products-table__product">
                          <img src={product.image} alt="" loading="lazy" />
                          <div>
                            <p className="admin-products-table__name">{product.name}</p>
                            <p className="admin-products-table__sku">{product.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td>{formatPrice(product.price)}</td>
                      <td>{product.stock ?? 0}</td>
                      <td>
                        <span
                          className={`admin-product-status admin-product-status--${
                            status === '판매중' ? 'sale' : 'soldout'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td>
                        <div className="admin-products-table__actions">
                          <Link
                            className="admin-products-table__action"
                            to={`/admin/products/${product._id}/edit`}
                            aria-label={`${product.name} 수정`}
                          >
                            <IconEdit />
                          </Link>
                          <button
                            type="button"
                            className="admin-products-table__action admin-products-table__action--danger"
                            aria-label={`${product.name} 삭제`}
                            disabled={deletingId === product._id}
                            onClick={() => handleDelete(product._id, product.name)}
                          >
                            <IconTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
            {totalPages > 1 && (
              <nav
                className="admin-products-pagination"
                aria-label="상품 목록 페이지"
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
            )}
          </>
        )}
      </div>
    </div>
  )
}
