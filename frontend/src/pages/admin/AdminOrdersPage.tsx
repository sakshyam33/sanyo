import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ClipboardList,
  Download,
  Search,
  X,
} from 'lucide-react'
import { adminService } from '../../services/admin'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { AdminOrderSummary, Paginated } from '../../types'
import {
  downloadCsv,
  formatDate,
  formatMoney,
  getErrorMessage,
  orderStatusTone,
  paymentLabel,
} from '../../lib/utils'
import {
  Button,
  EmptyState,
  Pagination,
  PageLoader,
} from '../../components/ui'

const PAGE_SIZE = 20

const ORDER_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

const PAYMENT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'failed', label: 'Failed' },
]

export function AdminOrdersPage() {
  usePageTitle('Orders')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Paginated<AdminOrderSummary> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status, paymentStatus, start, end])

  useEffect(() => {
    let active = true
    setLoading(true)
    adminService
      .orders({
        page,
        page_size: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status: status || undefined,
        payment_status: paymentStatus || undefined,
        start: start || undefined,
        end: end || undefined,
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
  }, [page, debouncedSearch, status, paymentStatus, start, end, reloadKey])

  const clearFilters = () => {
    setSearch('')
    setStatus('')
    setPaymentStatus('')
    setStart('')
    setEnd('')
  }

  const hasFilters = Boolean(
    search || status || paymentStatus || start || end,
  )

  const exportCsv = () => {
    if (!data?.results.length) return
    downloadCsv(
      'papernest-orders.csv',
      data.results.map((order) => ({
        order: order.order_number,
        date: formatDate(order.created_at),
        customer: order.customer_name ?? '',
        email: order.customer_email ?? '',
        items: order.item_count,
        total: order.total,
        payment: paymentLabel(order.payment_method),
        payment_status: order.payment_status,
        status: order.status_label,
      })),
    )
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
            The queue
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
            Orders
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            Confirm, pack, and ship every parcel. Stock is already reserved when
            an order is placed.
          </p>
        </div>
        <Button
          variant="outline"
          icon={<Download className="size-4" />}
          onClick={exportCsv}
          disabled={!data?.results.length}
        >
          Export page
        </Button>
      </div>

      <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order, name, email, phone…"
              aria-label="Search orders"
              className="field-input pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by order status"
            className="field-input"
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
            aria-label="Filter by payment status"
            className="field-input"
          >
            <option value="">All payments</option>
            {PAYMENT_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            aria-label="Orders from date"
            className="field-input"
          />
          <input
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            aria-label="Orders until date"
            className="field-input"
          />
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-semibold text-clay-dark hover:underline"
          >
            <X className="size-3" />
            Clear filters
          </button>
        )}
      </div>

      {loading && !data ? (
        <PageLoader label="Opening the order queue…" />
      ) : error ? (
        <EmptyState
          title="Orders could not load"
          description={error}
          action={
            <Button onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          }
        />
      ) : !data || data.results.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" />}
          title={hasFilters ? 'No orders match those filters' : 'No orders yet'}
          description={
            hasFilters
              ? 'Try a wider date range or clear the filters.'
              : 'When a customer checks out, the order will land here.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 bg-paper/50 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Placed</th>
                  <th className="px-4 py-3 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {data.results.map((order) => (
                  <tr key={order.id} className="transition hover:bg-paper/30">
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/orders/${order.order_number}`}
                        className="font-semibold text-forest hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[180px] truncate font-medium text-ink">
                        {order.customer_name ?? 'Guest'}
                      </p>
                      <p className="max-w-[180px] truncate text-[0.62rem] text-ink-soft">
                        {order.customer_email}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{order.item_count}</td>
                    <td className="px-4 py-3 font-semibold text-ink">
                      {formatMoney(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-ink-soft">{paymentLabel(order.payment_method)}</p>
                      <p className="text-[0.62rem] capitalize text-ink-soft/70">
                        {order.payment_status}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${orderStatusTone(
                          order.status,
                        )}`}
                      >
                        {order.status_label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/orders/${order.order_number}`}
                        className="inline-flex items-center gap-1 text-[0.68rem] font-semibold text-forest hover:underline"
                      >
                        Details
                        <ArrowRight className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 px-4 py-3">
            <p className="text-[0.68rem] text-ink-soft">
              {data.count} orders · page {page} of {totalPages}
            </p>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        </div>
      )}
    </div>
  )
}
