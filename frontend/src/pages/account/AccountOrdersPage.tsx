import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Package, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { orderService } from '../../services/orders'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { OrderSummary } from '../../types'
import {
  formatDate,
  formatMoney,
  getErrorMessage,
  orderStatusTone,
} from '../../lib/utils'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  LinkButton,
  PageLoader,
} from '../../components/ui'

const tabs = [
  { value: 'all', label: 'All orders' },
  { value: 'active', label: 'In progress' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
] as const

type Tab = (typeof tabs)[number]['value']

export function AccountOrdersPage() {
  usePageTitle('My orders')
  const [orders, setOrders] = useState<OrderSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('all')
  const [selected, setSelected] = useState<OrderSummary | null>(null)
  const [cancelling, setCancelling] = useState(false)

  const load = () => {
    setLoading(true)
    orderService
      .list()
      .then((data) => {
        setOrders(data)
        setError(null)
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (tab === 'all') return orders
    if (tab === 'active') {
      return orders.filter((order) =>
        ['pending', 'confirmed', 'processing', 'shipped'].includes(order.status),
      )
    }
    return orders.filter((order) => order.status === tab)
  }, [orders, tab])

  const cancelOrder = async () => {
    if (!selected) return
    setCancelling(true)
    try {
      const updated = await orderService.cancel(selected.order_number)
      setOrders((current) =>
        current.map((order) =>
          order.id === updated.id
            ? {
                ...order,
                status: updated.status,
                status_label: updated.status_label,
                payment_status: updated.payment_status,
                can_cancel: updated.can_cancel,
              }
            : order,
        ),
      )
      toast.success('Order cancelled', {
        description: `${updated.order_number} has been cancelled and stock restored.`,
      })
      setSelected(null)
    } catch (err) {
      toast.error('Could not cancel the order', {
        description: getErrorMessage(err),
      })
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <PageLoader label="Gathering your orders…" />

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Your orders</h2>
          <p className="mt-1 text-xs text-ink-soft">
            Every parcel, from the studio queue to your desk.
          </p>
        </div>
        <LinkButton to="/shop" variant="outline" size="sm">
          Shop again
        </LinkButton>
      </div>

      <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((entry) => (
          <button
            key={entry.value}
            type="button"
            onClick={() => setTab(entry.value)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === entry.value
                ? 'bg-forest text-cream'
                : 'bg-white/60 text-ink-soft hover:bg-paper hover:text-ink'
            }`}
          >
            {entry.label}
            {entry.value === 'all' && orders.length > 0 && (
              <span className="ml-1.5 text-[0.62rem] opacity-70">{orders.length}</span>
            )}
          </button>
        ))}
      </div>

      {error ? (
        <EmptyState
          className="mt-6"
          title="We could not load your orders"
          description={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={orders.length === 0 ? <Package className="size-6" /> : <SearchX className="size-6" />}
          title={orders.length === 0 ? 'No orders yet' : 'Nothing in this tab'}
          description={
            orders.length === 0
              ? 'Your first notebook, pen, or small ritual is one click away.'
              : 'Try another filter, or browse the shelf for something new.'
          }
          action={<LinkButton to="/shop">Browse the collection</LinkButton>}
        />
      ) : (
        <div className="mt-5 space-y-3">
          {filtered.map((order) => (
            <article
              key={order.id}
              className="rounded-2xl border border-ink/10 bg-white/60 p-4 transition hover:border-ink/20 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.08em] ${orderStatusTone(
                      order.status,
                    )}`}
                  >
                    {order.status_label}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">{order.order_number}</p>
                    <p className="text-[0.68rem] text-ink-soft">
                      Placed {formatDate(order.created_at)} · {order.item_count}{' '}
                      {order.item_count === 1 ? 'piece' : 'pieces'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm font-bold text-ink">
                      {formatMoney(order.total)}
                    </p>
                    <p className="text-[0.65rem] capitalize text-ink-soft">
                      {order.payment_status} · {order.payment_method === 'cod' ? 'COD' : 'Card'}
                    </p>
                  </div>
                  <Link
                    to={`/account/orders/${order.order_number}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-2 text-xs font-semibold text-cream transition hover:bg-forest-dark"
                  >
                    View details
                    <ArrowRight className="size-3.5" />
                  </Link>
                  {order.can_cancel && (
                    <button
                      type="button"
                      onClick={() => setSelected(order)}
                      className="text-xs font-semibold text-ink-soft underline-offset-4 hover:text-red-700 hover:underline"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-dashed border-ink/15 bg-white/40 px-4 py-3 text-center text-[0.7rem] text-ink-soft">
        Need to change an order?{' '}
        <a
          href="mailto:hello@papernest.com"
          className="font-semibold text-forest hover:underline"
        >
          Write to the studio
        </a>{' '}
        and we will do our best.
      </div>

      <ConfirmDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Cancel this order?"
        description={
          selected
            ? `${selected.order_number} will be cancelled, reserved stock returned to the shelf, and any mock payment refunded.`
            : ''
        }
        confirmLabel="Cancel order"
        loading={cancelling}
        onConfirm={cancelOrder}
      />
    </div>
  )
}
