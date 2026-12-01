import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  Download,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { adminService } from '../../services/admin'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { SalesAnalytics } from '../../types'
import {
  cn,
  downloadCsv,
  formatDate,
  formatMoney,
  getErrorMessage,
  orderStatusTone,
} from '../../lib/utils'
import {
  Button,
  EmptyState,
  PageLoader,
} from '../../components/ui'

const CATEGORY_COLORS = [
  '#2f5548',
  '#b97a56',
  '#7c8f7a',
  '#d8b4a0',
  '#4f6b5e',
  '#a8896c',
  '#9bb3a4',
]

const PERIODS = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
] as const

type Period = (typeof PERIODS)[number]['value']

function ChartTooltip({
  active,
  payload,
  label,
  mode = 'money',
}: {
  active?: boolean
  payload?: Array<{ value?: number | string; name?: string }>
  label?: string
  mode?: 'money' | 'number'
}) {
  if (!active || !payload?.length) return null
  const value = Number(payload[0]?.value ?? 0)
  return (
    <div className="rounded-xl border border-ink/10 bg-cream px-3 py-2 shadow-soft">
      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-bold text-ink">
        {mode === 'money' ? formatMoney(value) : `${value} orders`}
      </p>
    </div>
  )
}

export function AdminSalesPage() {
  usePageTitle('Sales analytics')
  const [period, setPeriod] = useState<Period>('day')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [appliedRange, setAppliedRange] = useState({ start: '', end: '' })
  const [data, setData] = useState<SalesAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    adminService
      .sales({
        period,
        start: appliedRange.start || undefined,
        end: appliedRange.end || undefined,
      })
      .then((result) => {
        if (active) {
          setData(result)
          setError(null)
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [period, appliedRange, reloadKey])

  const series = useMemo(
    () =>
      (data?.series ?? []).map((point) => ({
        ...point,
        revenue: Number(point.revenue),
      })),
    [data],
  )

  const categoryData = useMemo(
    () =>
      (data?.by_category ?? []).map((row) => ({
        ...row,
        revenue: Number(row.revenue),
      })),
    [data],
  )

  const applyRange = () => {
    if (start && end && start > end) {
      setError('The start date must be before the end date.')
      return
    }
    setAppliedRange({ start, end })
  }

  const resetRange = () => {
    setStart('')
    setEnd('')
    setAppliedRange({ start: '', end: '' })
    setError(null)
  }

  const exportReport = () => {
    if (!data) return
    downloadCsv(
      `papernest-sales-${data.start}-to-${data.end}.csv`,
      series.map((point) => ({
        date: point.date,
        label: point.label,
        revenue: point.revenue.toFixed(2),
        orders: point.orders,
      })),
    )
  }

  if (loading && !data) return <PageLoader label="Adding up the sales…" />

  if (error && !data) {
    return (
      <EmptyState
        title="Sales could not load"
        description={error}
        action={
          <Button onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>
        }
      />
    )
  }

  if (!data) return null

  const change = data.summary.revenue_change_percent
  const positive = change !== null && change >= 0
  const totalPaymentOrders = data.payment_breakdown.reduce(
    (sum, row) => sum + row.count,
    0,
  )

  const cards = [
    {
      label: 'Revenue',
      value: formatMoney(data.summary.total_revenue),
      note:
        change === null
          ? 'No previous period to compare'
          : `${positive ? '+' : ''}${change}% vs previous period`,
      icon: Wallet,
      tone: 'bg-forest text-cream',
      trend: change,
    },
    {
      label: 'Orders',
      value: String(data.summary.total_orders),
      note: `${data.summary.cancelled_orders} cancelled`,
      icon: ShoppingBag,
      tone: 'bg-sage-light text-forest',
    },
    {
      label: 'Units sold',
      value: String(data.summary.units_sold),
      note: 'Across all paid and pending orders',
      icon: ReceiptText,
      tone: 'bg-clay-light text-clay-dark',
    },
    {
      label: 'Average order',
      value: formatMoney(data.summary.average_order_value),
      note: `Previous ${formatMoney(data.summary.previous_revenue)} revenue`,
      icon: TrendingUp,
      tone: 'bg-amber-50 text-amber-800',
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
            The numbers
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
            Sales analytics
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            {formatDate(data.start)} – {formatDate(data.end)} · cancelled orders
            excluded from revenue.
          </p>
        </div>
        <Button
          variant="outline"
          icon={<Download className="size-4" />}
          onClick={exportReport}
          disabled={!series.length}
        >
          Export series
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-ink/10 bg-white/70 p-4">
        <div className="inline-flex rounded-full border border-ink/10 bg-paper/60 p-1">
          {PERIODS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setPeriod(option.value)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                period === option.value
                  ? 'bg-forest text-cream'
                  : 'text-ink-soft hover:text-ink',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <CalendarRange className="size-4 text-ink-soft" />
          <input
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            aria-label="Start date"
            className="field-input w-auto py-2 text-xs"
          />
          <span className="text-xs text-ink-soft">to</span>
          <input
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            aria-label="End date"
            className="field-input w-auto py-2 text-xs"
          />
          <Button size="sm" onClick={applyRange}>
            Apply
          </Button>
          {(appliedRange.start || appliedRange.end) && (
            <Button size="sm" variant="ghost" onClick={resetRange}>
              Reset
            </Button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-ink/10 bg-white/70 p-4"
          >
            <div className="flex items-start justify-between">
              <span
                className={`flex size-9 items-center justify-center rounded-lg ${card.tone}`}
              >
                <card.icon className="size-4" />
              </span>
              {typeof card.trend === 'number' && (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[0.62rem] font-bold',
                    card.trend >= 0
                      ? 'bg-sage-light text-forest'
                      : 'bg-red-50 text-red-700',
                  )}
                >
                  {card.trend >= 0 ? (
                    <ArrowUpRight className="size-3" />
                  ) : (
                    <ArrowDownRight className="size-3" />
                  )}
                  {Math.abs(card.trend)}%
                </span>
              )}
            </div>
            <p className="mt-3 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              {card.label}
            </p>
            <p className="mt-0.5 font-display text-xl font-semibold text-ink">
              {card.value}
            </p>
            <p className="text-[0.65rem] text-ink-soft">{card.note}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">
              Revenue over time
            </h3>
            <p className="text-[0.68rem] text-ink-soft">
              {PERIODS.find((option) => option.value === period)?.label} buckets
              from {formatDate(data.start)} to {formatDate(data.end)}.
            </p>
          </div>
          <span className="text-[0.65rem] text-ink-soft">
            {series.length} buckets
          </span>
        </div>
        <div className="mt-5 h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={series}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="salesRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2f5548" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#2f5548" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(34,51,43,0.08)"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: '#55665d' }}
                interval="preserveStartEnd"
              />
              <YAxis
                tickFormatter={(value) => `$${value}`}
                tickLine={false}
                axisLine={false}
                width={54}
                tick={{ fontSize: 10, fill: '#55665d' }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#2f5548"
                strokeWidth={2}
                fill="url(#salesRevenue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink">
            Top products
          </h3>
          <p className="text-[0.68rem] text-ink-soft">
            Ranked by units sold in this period.
          </p>
          {data.top_products.length === 0 ? (
            <p className="mt-6 rounded-xl bg-paper/60 px-4 py-6 text-center text-xs text-ink-soft">
              No product sales in this range.
            </p>
          ) : (
            <div className="mt-4 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.top_products}
                  layout="vertical"
                  margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke="rgba(34,51,43,0.08)"
                    strokeDasharray="3 3"
                  />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 9, fill: '#55665d' }}
                    tickFormatter={(value: string) =>
                      value.length > 18 ? `${value.slice(0, 17)}…` : value
                    }
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(220,230,215,0.4)' }}
                    formatter={(value) => [`${value} units`, 'Sold']}
                  />
                  <Bar
                    dataKey="units"
                    fill="#b97a56"
                    radius={[0, 5, 5, 0]}
                    barSize={14}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink">
            Revenue by collection
          </h3>
          <p className="text-[0.68rem] text-ink-soft">
            Which shelves are earning their space.
          </p>
          {categoryData.length === 0 ? (
            <p className="mt-6 rounded-xl bg-paper/60 px-4 py-6 text-center text-xs text-ink-soft">
              No category revenue in this range.
            </p>
          ) : (
            <div className="mt-4 grid items-center gap-4 sm:grid-cols-[180px_1fr]">
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="revenue"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [formatMoney(Number(value)), 'Revenue']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2">
                {categoryData.slice(0, 7).map((row, index) => (
                  <li
                    key={row.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                        }}
                      />
                      <span className="truncate text-ink-soft">{row.name}</span>
                    </span>
                    <span className="font-semibold text-ink">
                      {formatMoney(row.revenue)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink">
            Order status mix
          </h3>
          <p className="text-[0.68rem] text-ink-soft">
            Includes cancellations in this range.
          </p>
          <ul className="mt-4 space-y-3">
            {data.status_breakdown.map((row) => {
              const total = data.status_breakdown.reduce(
                (sum, entry) => sum + entry.count,
                0,
              )
              return (
                <li key={row.status}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium capitalize text-ink">
                      {row.status}
                    </span>
                    <span className="text-ink-soft">{row.count}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper">
                    <div
                      className={`h-full rounded-full ${orderStatusTone(
                        row.status,
                      )
                        .split(' ')[0]
                        .replace('bg-', 'bg-')}`}
                      style={{
                        width: `${total ? (row.count / total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </li>
              )
            })}
            {data.status_breakdown.length === 0 && (
              <li className="text-xs text-ink-soft">No orders in this range.</li>
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink">
            How customers paid
          </h3>
          <p className="text-[0.68rem] text-ink-soft">
            {totalPaymentOrders} orders in this range.
          </p>
          <ul className="mt-4 space-y-3">
            {data.payment_breakdown.map((row) => (
              <li
                key={row.method}
                className="flex items-center justify-between rounded-xl border border-ink/10 bg-paper/40 px-3.5 py-3 text-xs"
              >
                <span className="font-medium text-ink">
                  {row.method === 'cod' ? 'Cash on delivery' : 'Card (mock)'}
                </span>
                <span className="font-semibold text-ink-soft">
                  {row.count}{' '}
                  {row.count === 1 ? 'order' : 'orders'}
                </span>
              </li>
            ))}
            {data.payment_breakdown.length === 0 && (
              <li className="text-xs text-ink-soft">No payments recorded.</li>
            )}
          </ul>
          <div className="mt-4 rounded-xl bg-sage-light/60 px-3.5 py-3 text-[0.68rem] leading-relaxed text-forest">
            Cancelled orders are excluded from revenue but included in the status
            mix. Stock restored from cancellations is visible in the inventory
            ledger.
          </div>
        </section>
      </div>
    </div>
  )
}
