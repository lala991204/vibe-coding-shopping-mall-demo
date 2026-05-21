import type { AdminMonthlySales } from '@/lib/api'

const CHART_W = 640
const CHART_H = 220
const PAD = { top: 16, right: 12, bottom: 28, left: 48 }

type SalesChartProps = {
  data: AdminMonthlySales[]
  loading?: boolean
}

function toChartValue(revenueWon: number): number {
  return revenueWon / 1_000_000
}

function formatAxisLabel(millions: number): string {
  if (millions >= 1) return `${millions % 1 === 0 ? millions : millions.toFixed(1)}M`
  if (millions <= 0) return '0'
  return `${Math.round(millions * 1000)}K`
}

function buildYScale(maxValue: number) {
  const yMax = Math.max(1, Math.ceil(maxValue * 1.15 * 10) / 10)
  const steps = 4
  const labels: number[] = []
  for (let i = 0; i <= steps; i += 1) {
    labels.push((yMax / steps) * i)
  }
  return { yMax, labels }
}

function scaleY(value: number, yMax: number) {
  const innerH = CHART_H - PAD.top - PAD.bottom
  return PAD.top + innerH - (value / yMax) * innerH
}

function scaleX(index: number, count: number) {
  const innerW = CHART_W - PAD.left - PAD.right
  if (count <= 1) return PAD.left + innerW / 2
  return PAD.left + (index / (count - 1)) * innerW
}

export function SalesChart({ data, loading = false }: SalesChartProps) {
  const chartPoints = data.map((d) => ({
    label: d.label,
    value: toChartValue(d.revenue),
  }))

  const maxValue = Math.max(0, ...chartPoints.map((p) => p.value))
  const { yMax, labels: yLabels } = buildYScale(maxValue)

  const yearLabel =
    data.length > 0
      ? data[0].year === data[data.length - 1].year
        ? `${data[0].year}년`
        : `${data[0].year}–${data[data.length - 1].year}년`
      : `${new Date().getFullYear()}년`

  const points = chartPoints.map((d, i) => ({
    x: scaleX(i, chartPoints.length),
    y: scaleY(d.value, yMax),
  }))

  const linePath =
    points.length > 0
      ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
      : ''
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${CHART_H - PAD.bottom} L ${points[0].x} ${CHART_H - PAD.bottom} Z`
      : ''

  return (
    <section className="admin-card admin-chart">
      <header className="admin-card__header">
        <h2 className="admin-card__title">월별 매출</h2>
        <p className="admin-card__subtitle">{yearLabel} 매출 추이 (취소·환불 제외)</p>
      </header>
      <div className="admin-chart__body">
        {loading ? (
          <p className="admin-products-page__muted">불러오는 중…</p>
        ) : chartPoints.length === 0 ? (
          <p className="admin-products-page__muted">표시할 매출 데이터가 없습니다.</p>
        ) : (
          <svg
            className="admin-chart__svg"
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label={`${yearLabel} 월별 매출 차트`}
          >
            {yLabels.map((label) => {
              const y = scaleY(label, yMax)
              return (
                <g key={label}>
                  <line
                    x1={PAD.left}
                    y1={y}
                    x2={CHART_W - PAD.right}
                    y2={y}
                    className="admin-chart__grid"
                  />
                  <text
                    x={PAD.left - 8}
                    y={y + 4}
                    className="admin-chart__ylabel"
                    textAnchor="end"
                  >
                    {formatAxisLabel(label)}
                  </text>
                </g>
              )
            })}
            {areaPath ? <path d={areaPath} className="admin-chart__area" /> : null}
            {linePath ? (
              <path d={linePath} className="admin-chart__line" fill="none" />
            ) : null}
            {chartPoints.map((d, i) => (
              <text
                key={`${d.label}-${i}`}
                x={scaleX(i, chartPoints.length)}
                y={CHART_H - 8}
                className="admin-chart__xlabel"
                textAnchor="middle"
              >
                {d.label}
              </text>
            ))}
          </svg>
        )}
      </div>
    </section>
  )
}
