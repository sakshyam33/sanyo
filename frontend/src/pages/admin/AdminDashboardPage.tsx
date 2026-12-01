import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  ClipboardList,
  DollarSign,
  Package,
  Plus,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { adminService } from '../../services/admin'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { DashboardData } from '../../types'
import {
  formatDate,
  formatMoney,
  getErrorMessage,
  orderStatusTone,
} from '../../lib/utils'
import { ProductImage } from '../../components/ProductImage'
import {
  Badge,
  EmptyState,
  LinkButton,
  PageLoader,
} from '../../components/ui'

const statusColors: Record<string, string> = {
  pending: '#d97706',
  confirmed: '#0284c7',
  processing: '#4f46e5',
  shipped: '#7c3aed',
  delivered: '#2f5548',
  cancelled: '#dc2626',
}

function RevenueTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ value?: number | string }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-ink/10 bg-cream px-3 py-2 shadow-soft">
      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-bold text-ink">
        {formatMoney(Number(payload[0]?.value ?? 0))}
      </p>
    </div>
  )
}

export function AdminDashboardPage() {
  usePageTitle('Studio dashboard')
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    adminService
      .dashboard()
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
  }, [reloadKey])

  if (loading && !data) return <PageLoader label="Counting the stock…" />

  if (error || !data) {
    return (
      <EmptyState
        title="The dashboard is out of reach"
        description={error ?? 'Please try again in a moment.'}
        action={<button onClick={() => setReloadKey((key) => key + 1)}>Try again</button>}
      />
    )
  }

  const { stats } = data
  const chartData = data.sales_series.map((point) => ({
    ...point,
    revenue: Number(point.revenue),
  }))
  const inventoryData = data.inventory_by_category.filter(
    (row) => row.product_count > 0,
  )
  const totalStatus = data.status_breakdown.reduce((sum, row) => sum + row.count, 0)

  const cards = [
    {
      label: 'Total sales',
      value: formatMoney(stats.total_sales),
      note: `Avg. order ${formatMoney(stats.average_order_value)}`,
      icon: DollarSign,
      to: '/admin/sales',
      tone: 'bg-forest text-cream',
    },
    {
      label: 'Orders',
      value: String(stats.total_orders),
      note: `${stats.pending_orders} awaiting confirmation`,
      icon: ClipboardList,
      to: '/admin/orders',
      tone: 'bg-clay-light text-clay-dark',
    },
    {
      label: 'Products',
      value: String(stats.total_products),
      note: `${stats.inventory_quantity} units in stock`,
      icon: Package,
      to: '/admin/products',
      tone: 'bg-sage-light text-forest',
    },
    {
      label: 'Low stock',
      value: String(stats.low_stock_count),
      note: `${stats.out_of_stock_count} out of stock`,
      icon: AlertTriangle,
      to: '/admin/inventory?stock_status=low_stock',
      tone: 'bg-amber-50 text-amber-800',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
            Studio overview
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">
            A clear view of the nest.
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            {stats.new_customers} new customers joined in the last 30 days.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton to="/admin/products?new=1" icon={<Plus className="size-4" />}>
            New product
          </LinkButton>
          <LinkButton to="/admin/sales" variant="outline">
            Sales report
          </LinkButton>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="group rounded-2xl border border-ink/10 bg-white/70 p-5 transition hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-lift"
          >
            <div className="flex items-start justify-between">
              <span className={`flex size-10 items-center justify-center rounded-xl ${card.tone}`}>
                <card.icon className="size-[18px]" />
              </span>
              <ArrowRight className="size-4 text-ink-soft/30 transition group-hover:translate-x-0.5 group-hover:text-forest" />
            </div>
            <p className="mt-4 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              {card.label}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-ink">
              {card.value}
            </p>
            <p className="mt-1 text-[0.7rem] text-ink-soft">{card.note}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">
                Sales, last 14 days
              </h3>
              <p className="text-[0.68rem] text-ink-soft">
                Paid and pending orders, excluding cancellations.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-light px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-wide text-forest">
              <TrendingUp className="size-3" />
              Live
            </span>
          </div>
          <div className="mt-5 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashboardRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2f5548" stopOpacity={0.28} />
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
                  width={50}
                  tick={{ fontSize: 10, fill: '#55665d' }}
                />
                <Tooltip content={<RevenueTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2f5548"
                  strokeWidth={2}
                  fill="url(#dashboardRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">
                Needs attention
              </h3>
              <p className="text-[0.68rem] text-ink-soft">
                At or below the minimum stock level.
              </p>
            </div>
            <Link
              to="/admin/inventory?stock_status=low_stock"
              className="text-[0.65rem] font-semibold text-forest hover:underline"
            >
              Manage
            </Link>
          </div>

          {data.low_stock_items.length === 0 ? (
            <div className="mt-6 rounded-xl bg-sage-light/60 px-4 py-6 text-center">
              <Boxes className="mx-auto size-6 text-forest" />
              <p className="mt-2 text-xs font-semibold text-forest">
                Everything is comfortably stocked.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.low_stock_items.map((item) => (
                <li key={item.id} className="flex items-center gap-3">
                  <ProductImage
                    src={item.primary_image}
                    alt={item.name}
                    className="size-10 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink">
                      {item.name}
                    </p>
                    <p className="text-[0.62rem] text-ink-soft">
                      {item.sku} · min {item.min_stock_level}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2 py-1 text-[0.65rem] font-bold text-amber-800">
                    {item.stock_quantity} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink">
            Inventory by collection
          </h3>
          <p className="text-[0.68rem] text-ink-soft">Units currently on the shelf.</p>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={inventoryData}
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
                  width={104}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: '#55665d' }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(220,230,215,0.4)' }}
                  formatter={(value) => [`${value} units`, 'Stock']}
                />
                <Bar dataKey="units" fill="#b97a56" radius={[0, 5, 5, 0]} barSize={13} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">
                Recent orders
              </h3>
              <p className="text-[0.68rem] text-ink-soft">
                The latest six from the studio queue.
              </p>
            </div>
            <Link
              to="/admin/orders"
              className="text-[0.65rem] font-semibold text-forest hover:underline"
            >
              All orders
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  <th className="pb-2 pr-3">Order</th>
                  <th className="pb-2 pr-3">Customer</th>
                  <th className="pb-2 pr-3">Status</th>
                  <th className="pb-2 pr-3 text-right">Total</th>
                  <th className="pb-2 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {data.recent_orders.map((order) => (
                  <tr key={order.id} className="group">
                    <td className="py-2.5 pr-3">
                      <Link
                        to={`/admin/orders/${order.order_number}`}
                        className="font-semibold text-forest hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="max-w-[130px] truncate font-medium text-ink">
                        {order.customer_name}
                      </p>
                      <p className="max-w-[130px] truncate text-[0.6rem] text-ink-soft">
                        {order.customer_email}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wide ${orderStatusTone(
                          order.status,
                        )}`}
                      >
                        {order.status_label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold text-ink">
                      {formatMoney(order.total)}
                    </td>
                    <td className="py-2.5 text-right text-[0.65rem] text-ink-soft">
                      {formatDate(order.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6 xl:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">
                Best sellers
              </h3>
              <p className="text-[0.68rem] text-ink-soft">
                Ranked by lifetime units sold.
              </p>
            </div>
            <Link
              to="/admin/products"
              className="text-[0.65rem] font-semibold text-forest hover:underline"
            >
              All products
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {data.best_sellers.map((product, index) => (
              <div
                key={product.id}
                className="flex items-center gap-3 rounded-xl border border-ink/5 bg-paper/40 p-2.5"
              >
                <span className="w-4 text-center font-display text-sm font-semibold text-ink-soft/60">
                  {index + 1}
                </span>
                <ProductImage
                  src={product.primary_image}
                  alt={product.name}
                  className="size-11 shrink-0 rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink">
                    {product.name}
                  </p>
                  <p className="text-[0.62rem] text-ink-soft">
                    {product.sold_count} sold · {formatMoney(product.price)}
                  </p>
                </div>
              </div>
            ))}
            {data.best_sellers.length === 0 && (
              <p className="text-xs text-ink-soft">No sales recorded yet.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white/70 p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink">
            Order status
          </h3>
          <p className="text-[0.68rem] text-ink-soft">
            {totalStatus} orders across every stage.
          </p>
          <ul className="mt-4 space-y-3">
            {data.status_breakdown.map((row) => (
              <li key={row.status}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium capitalize text-ink">
                    {row.status}
                  </span>
                  <span className="text-ink-soft">{row.count}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${totalStatus ? (row.count / totalStatus) * 100 : 0}%`,
                      backgroundColor: statusColors[row.status] ?? '#55665d',
                    }}
                  />
                </div>
              </li>
            ))}
            {data.status_breakdown.length === 0 && (
              <li className="text-xs text-ink-soft">No orders yet.</li>
            )}
          </ul>
          <div className="mt-4 border-t border-ink/10 pt-3">
            <Badge tone="sage" dot>
              Inventory ledger active
            </Badge>
          </div>
        </section>
      </div>
    </div>
  )
}
