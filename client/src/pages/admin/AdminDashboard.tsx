import { useEffect, useMemo, useState } from 'react'
import {
  getAdminDashboard,
  type AdminDashboardStats,
  type AdminMonthlySales,
  type AdminPopularProduct,
  type AdminRecentOrder,
  type OrderStatus,
} from '@/lib/api'
import { orderStatusLabel } from '@/lib/orderLabels'
import { formatPrice } from './productUtils'
import {
  IconCustomers,
  IconOrders,
  IconSales,
  IconStock,
  IconTrendDown,
  IconTrendUp,
} from './AdminIcons'
import type { StatTrend } from './types'
import { SalesChart } from './SalesChart'

const LOW_STOCK_LABEL = '재고 5개 이하'

const STATUS_CLASS: Record<OrderStatus, string> = {
  paid: 'admin-badge--blue',
  preparing: 'admin-badge--amber',
  shipping: 'admin-badge--purple',
  delivered: 'admin-badge--green',
  cancelled: 'admin-badge--amber',
  refunded: 'admin-badge--amber',
}

function formatTrendText(pct: number): { text: string; trendType: StatTrend } {
  const sign = pct > 0 ? '+' : ''
  return {
    text: `${sign}${pct.toFixed(1)}% vs 지난달`,
    trendType: pct >= 0 ? 'up' : 'down',
  }
}

function formatDate(iso?: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('ko-KR')
}

type StatView = {
  id: string
  title: string
  value: string
  trend: string
  trendType: StatTrend
  icon: 'sales' | 'orders' | 'customers' | 'stock'
}

function buildStatCards(stats: AdminDashboardStats): StatView[] {
  const salesTrend = formatTrendText(stats.salesTrendPct)
  const ordersTrend = formatTrendText(stats.ordersTrendPct)
  const customersTrend = formatTrendText(stats.customersTrendPct)

  return [
    {
      id: 'sales',
      title: '이번 달 매출',
      value: formatPrice(stats.totalSales),
      trend: salesTrend.text,
      trendType: salesTrend.trendType,
      icon: 'sales',
    },
    {
      id: 'orders',
      title: '주문 수',
      value: `${stats.orderCount.toLocaleString('ko-KR')}건`,
      trend: ordersTrend.text,
      trendType: ordersTrend.trendType,
      icon: 'orders',
    },
    {
      id: 'customers',
      title: '신규 고객',
      value: `${stats.newCustomers.toLocaleString('ko-KR')}명`,
      trend: customersTrend.text,
      trendType: customersTrend.trendType,
      icon: 'customers',
    },
    {
      id: 'stock',
      title: '재고 부족',
      value: `${stats.lowStockCount.toLocaleString('ko-KR')}개`,
      trend: LOW_STOCK_LABEL,
      trendType: stats.lowStockCount > 0 ? 'down' : 'up',
      icon: 'stock',
    },
  ]
}

const STAT_ICONS = {
  sales: IconSales,
  orders: IconOrders,
  customers: IconCustomers,
  stock: IconStock,
} as const

function StatCardItem({ card }: { card: StatView }) {
  const Icon = STAT_ICONS[card.icon]
  const TrendIcon = card.trendType === 'up' ? IconTrendUp : IconTrendDown

  return (
    <article className="admin-stat">
      <div className="admin-stat__head">
        <span className="admin-stat__label">{card.title}</span>
        <span className="admin-stat__icon" aria-hidden>
          <Icon />
        </span>
      </div>
      <p className="admin-stat__value">{card.value}</p>
      <p className={`admin-stat__trend admin-stat__trend--${card.trendType}`}>
        <TrendIcon />
        {card.trend}
      </p>
    </article>
  )
}

export function AdminDashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<AdminDashboardStats | null>(null)
  const [monthlySales, setMonthlySales] = useState<AdminMonthlySales[]>([])
  const [popularProducts, setPopularProducts] = useState<AdminPopularProduct[]>([])
  const [recentOrders, setRecentOrders] = useState<AdminRecentOrder[]>([])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await getAdminDashboard()
        if (cancelled) return
        setStats(data.stats)
        setMonthlySales(data.monthlySales)
        setPopularProducts(data.popularProducts)
        setRecentOrders(data.recentOrders)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : '대시보드 데이터를 불러오지 못했습니다.',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const statCards = useMemo(
    () => (stats ? buildStatCards(stats) : []),
    [stats],
  )

  return (
    <>
      <header className="admin-page-header">
        <h2 className="admin-page-header__title">대시보드</h2>
        <p className="admin-page-header__subtitle">
          쇼핑몰 운영 현황을 한눈에 확인하세요 (이번 달 기준, 취소·환불·결제실패 제외)
        </p>
      </header>

      {error ? (
        <p className="admin-products-page__error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="admin-stats" aria-label="요약 지표">
        {loading && !stats
          ? Array.from({ length: 4 }, (_, i) => (
              <article key={i} className="admin-stat admin-stat--loading">
                <p className="admin-products-page__muted">불러오는 중…</p>
              </article>
            ))
          : statCards.map((card) => <StatCardItem key={card.id} card={card} />)}
      </section>

      <SalesChart data={monthlySales} loading={loading} />

      <section className="admin-card admin-products">
        <header className="admin-card__header">
          <h2 className="admin-card__title">인기 상품</h2>
          <p className="admin-card__subtitle">누적 판매 수량 기준</p>
        </header>
        {loading ? (
          <p className="admin-products-page__muted">불러오는 중…</p>
        ) : popularProducts.length === 0 ? (
          <p className="admin-products-page__muted">집계된 판매 데이터가 없습니다.</p>
        ) : (
          <ol className="admin-products__list">
            {popularProducts.map((product) => (
              <li key={product.productId} className="admin-products__item">
                <span className="admin-products__rank">{product.rank}</span>
                {product.image ? (
                  <img
                    className="admin-products__thumb"
                    src={product.image}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <span className="admin-products__thumb admin-products__thumb--empty" />
                )}
                <div className="admin-products__info">
                  <p className="admin-products__name">{product.name}</p>
                  <p className="admin-products__sold">
                    {product.sold.toLocaleString('ko-KR')}개 판매
                  </p>
                </div>
                <p className="admin-products__revenue">
                  {formatPrice(product.revenue)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="admin-card admin-orders">
        <header className="admin-card__header">
          <h2 className="admin-card__title">최근 주문</h2>
          <p className="admin-card__subtitle">최근 5건의 주문 내역</p>
        </header>
        <div className="admin-orders__table-wrap">
          {loading ? (
            <p className="admin-products-page__muted">불러오는 중…</p>
          ) : recentOrders.length === 0 ? (
            <p className="admin-products-page__muted">주문 내역이 없습니다.</p>
          ) : (
            <table className="admin-orders__table">
              <thead>
                <tr>
                  <th scope="col">주문번호</th>
                  <th scope="col">고객</th>
                  <th scope="col">금액</th>
                  <th scope="col">상태</th>
                  <th scope="col">날짜</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="admin-orders__id">{order.orderNo}</td>
                    <td>
                      <p className="admin-orders__customer">{order.customerName}</p>
                      {order.customerEmail ? (
                        <p className="admin-orders__email">{order.customerEmail}</p>
                      ) : null}
                    </td>
                    <td>{formatPrice(order.totalAmount)}</td>
                    <td>
                      <span
                        className={`admin-badge ${STATUS_CLASS[order.status] ?? ''}`}
                      >
                        {orderStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="admin-orders__date">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  )
}
