import { useEffect, useMemo, useState } from 'react'
import { getAdminDashboard, type AdminDashboardResponse } from '@/lib/api'
import { formatPrice } from './productUtils'
import './AdminAtmosphere.css'

function formatMonthShort(label: string): string {
  return label.replace('월', '')
}

export function AdminAnalytics() {
  const [data, setData] = useState<AdminDashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await getAdminDashboard()
        if (!cancelled) setData(res)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : '분석 데이터를 불러오지 못했습니다.',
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

  const maxMonthly = useMemo(() => {
    if (!data?.monthlySales.length) return 1
    return Math.max(1, ...data.monthlySales.map((m) => m.revenue))
  }, [data])

  const insights = useMemo(() => {
    if (!data) return []
    const { stats, popularProducts } = data
    const top = popularProducts[0]
    return [
      {
        label: '이번 달 매출',
        value: formatPrice(stats.totalSales),
        note: '취소·환불을 뺀, 실제로 들어온 빛의 무게입니다.',
      },
      {
        label: '함께한 주문',
        value: `${stats.orderCount.toLocaleString('ko-KR')}건`,
        note: '한 번의 주문마다 어딘가의 방이 조금 더 따뜻해집니다.',
      },
      {
        label: '새로운 손님',
        value: `${stats.newCustomers.toLocaleString('ko-KR')}명`,
        note: '처음 스위치를 켜 본 사람들의 숫자입니다.',
      },
      {
        label: '가장 사랑받은 조명',
        value: top?.name ?? '—',
        note: top
          ? `${top.sold}개가 새 집을 찾았습니다.`
          : '아직 기록이 쌓이는 중입니다.',
      },
    ]
  }, [data])

  return (
    <div className="admin-atmosphere">
      <header className="admin-page-header">
        <h2 className="admin-page-header__title">분석</h2>
        <p className="admin-page-header__subtitle">
          숫자 너머의 온기 — LUMIJEONG이 남긴 빛의 흔적
        </p>
      </header>

      <section className="admin-atmosphere__hero" aria-label="인사이트 소개">
        <p className="admin-atmosphere__hero-eyebrow">Light Insight</p>
        <h3 className="admin-atmosphere__hero-title">
          팔린 조명만큼, 이야기도 쌓이고 있습니다
        </h3>
        <p className="admin-atmosphere__hero-copy">
          매출과 주문, 고객, 상품 데이터를 한곳에 모아 보았습니다. 차트는
          차갑지 않게 — 당신의 쇼핑몰이 밝혀 온 시간을 조용히 돌아보는
          페이지입니다.
        </p>
      </section>

      {error ? (
        <p className="admin-atmosphere__error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="admin-atmosphere__muted">빛의 기록을 불러오는 중…</p>
      ) : data ? (
        <>
          <section className="admin-atmosphere__grid" aria-label="핵심 지표">
            {insights.map((item) => (
              <article key={item.label} className="admin-atmosphere__insight">
                <p className="admin-atmosphere__insight-label">{item.label}</p>
                <p className="admin-atmosphere__insight-value">{item.value}</p>
                <p className="admin-atmosphere__insight-note">{item.note}</p>
              </article>
            ))}
          </section>

          <section className="admin-atmosphere__panel">
            <h3 className="admin-atmosphere__panel-title">월별 매출의 리듬</h3>
            <p className="admin-atmosphere__panel-sub">
              최근 12개월 — 높아진 달일수록, 더 많은 공간이 밝아졌습니다
            </p>
            <div className="admin-atmosphere__bars">
              {data.monthlySales.map((row) => (
                <div key={`${row.year}-${row.month}`} className="admin-atmosphere__bar-row">
                  <span>{formatMonthShort(row.label)}월</span>
                  <div className="admin-atmosphere__bar-track">
                    <div
                      className="admin-atmosphere__bar-fill"
                      style={{
                        width: `${Math.max(4, (row.revenue / maxMonthly) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="admin-atmosphere__bar-amount">
                    {row.revenue > 0 ? formatPrice(row.revenue) : '—'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="admin-atmosphere__panel">
            <h3 className="admin-atmosphere__panel-title">사람들이 고른 빛</h3>
            <p className="admin-atmosphere__panel-sub">누적 판매 기준 베스트</p>
            {data.popularProducts.length === 0 ? (
              <p className="admin-atmosphere__muted">아직 집계할 판매가 없습니다.</p>
            ) : (
              <ol className="admin-atmosphere__products">
                {data.popularProducts.map((p) => (
                  <li key={p.productId} className="admin-atmosphere__product-item">
                    <span className="admin-atmosphere__product-rank">{p.rank}</span>
                    <div>
                      <p className="admin-atmosphere__product-name">{p.name}</p>
                      <p className="admin-atmosphere__product-meta">
                        {p.sold.toLocaleString('ko-KR')}개 · {formatPrice(p.revenue)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <blockquote className="admin-atmosphere__quote">
            “조명은 가구가 아닙니다. 누군가의 저녁, 독서, 대화를 부드럽게
            감싸는 작은 태양이죠.”
          </blockquote>
        </>
      ) : null}
    </div>
  )
}
