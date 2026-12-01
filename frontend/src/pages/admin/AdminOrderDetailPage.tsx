import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  CircleAlert,
  Clock,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Truck,
} from 'lucide-react'
import { toast } from 'sonner'
import { adminService } from '../../services/admin'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { Order, OrderStatus } from '../../types'
import {
  formatDate,
  formatDateTime,
  formatMoney,
  getErrorMessage,
  orderStatusTone,
  paymentLabel,
} from '../../lib/utils'
import { ProductImage } from '../../components/ProductImage'
import {
  Badge,
  Button,
  EmptyState,
  Field,
  LinkButton,
  PageLoader,
} from '../../components/ui'

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const STATUS_HINTS: Record<OrderStatus, string> = {
  pending: 'The order is waiting for the studio to confirm it.',
  confirmed: 'Payment or availability checked. The order is accepted.',
  processing: 'The studio is packing the parcel.',
  shipped: 'Handed to the courier. Stock remains reserved.',
  delivered: 'Parcel delivered. COD orders are marked paid.',
  cancelled: 'Reserved stock is restored and paid orders refunded.',
}

export function AdminOrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nextStatus, setNextStatus] = useState<OrderStatus | ''>('')
  const [note, setNote] = useState('')
  const [updating, setUpdating] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  usePageTitle(order ? `Order ${order.order_number}` : 'Order details')

  const load = (quiet = false) => {
    if (!orderNumber) return
    if (quiet) setRefreshing(true)
    else setLoading(true)
    adminService
      .order(orderNumber)
      .then((data) => {
        setOrder(data)
        setError(null)
        setNextStatus('')
        setNote('')
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => {
        setLoading(false)
        setRefreshing(false)
      })
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNumber])

  const transitions = useMemo(
    () => (order ? TRANSITIONS[order.status] : []),
    [order],
  )

  const updateStatus = async () => {
    if (!order || !nextStatus) return
    setUpdating(true)
    try {
      const updated = await adminService.updateOrderStatus(
        order.order_number,
        nextStatus,
        note.trim(),
      )
      setOrder(updated)
      setNextStatus('')
      setNote('')
      toast.success('Order updated', {
        description: `${order.order_number} is now ${STATUS_LABELS[nextStatus]}.`,
      })
    } catch (err) {
      toast.error('Could not update the order', {
        description: getErrorMessage(err),
      })
    } finally {
      setUpdating(false)
    }
  }

  if (loading) return <PageLoader label="Opening the order…" />

  if (error || !order) {
    return (
      <EmptyState
        title="Order not found"
        description={error ?? 'This order may have been removed.'}
        action={<LinkButton to="/admin/orders">Back to orders</LinkButton>}
      />
    )
  }

  const paymentTone =
    order.payment_status === 'paid'
      ? 'sage'
      : order.payment_status === 'refunded'
        ? 'sky'
        : order.payment_status === 'failed'
          ? 'red'
          : 'amber'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-forest"
          >
            <ArrowLeft className="size-3.5" />
            All orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
              {order.order_number}
            </h2>
            <span
              className={`rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.08em] ${orderStatusTone(
                order.status,
              )}`}
            >
              {order.status_label}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            Placed {formatDateTime(order.created_at)} · {order.item_count}{' '}
            {order.item_count === 1 ? 'piece' : 'pieces'} ·{' '}
            {formatMoney(order.total)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={() => load(true)}
            disabled={refreshing}
          >
            Refresh
          </Button>
          <LinkButton
            to={`/admin/inventory?search=${encodeURIComponent(order.items[0]?.sku ?? '')}`}
            variant="outline"
            size="sm"
            icon={<Package className="size-3.5" />}
          >
            Inventory
          </LinkButton>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
            <div className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-4">
              <h3 className="font-display text-lg font-semibold text-ink">
                Parcel contents
              </h3>
              <span className="text-[0.68rem] text-ink-soft">
                {order.item_count} {order.item_count === 1 ? 'piece' : 'pieces'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-xs">
                <thead>
                  <tr className="border-b border-ink/5 bg-paper/40 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                    <th className="px-5 py-2.5">Product</th>
                    <th className="px-5 py-2.5">SKU</th>
                    <th className="px-5 py-2.5 text-right">Unit price</th>
                    <th className="px-5 py-2.5 text-right">Qty</th>
                    <th className="px-5 py-2.5 text-right">Line total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={item.image_url}
                            alt={item.product_name}
                            className="size-11 shrink-0 rounded-lg"
                          />
                          <p className="max-w-[240px] font-semibold text-ink">
                            {item.product_name}
                          </p>
                        </div>
                      </td>
                      <td className="px-5 py-3 font-mono text-[0.65rem] text-ink-soft">
                        {item.sku}
                      </td>
                      <td className="px-5 py-3 text-right text-ink-soft">
                        {formatMoney(item.unit_price)}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-ink">
                        {item.quantity}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-ink">
                        {formatMoney(item.line_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="ml-auto max-w-xs space-y-2 border-t border-ink/10 px-5 py-4 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="font-semibold text-ink">
                  {formatMoney(order.subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">Shipping</dt>
                <dd className="font-semibold text-ink">
                  {Number(order.shipping_fee) === 0 ? (
                    <span className="text-forest">Free</span>
                  ) : (
                    formatMoney(order.shipping_fee)
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-ink/10 pt-2">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="font-display text-lg font-bold text-ink">
                  {formatMoney(order.total)}
                </dd>
              </div>
            </dl>
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <section className="rounded-2xl border border-ink/10 bg-white/70 p-5">
              <p className="flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                <MapPin className="size-3.5" /> Ship to
              </p>
              <p className="mt-2 text-sm font-semibold text-ink">
                {order.shipping_address.full_name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                {order.shipping_address.line1}
                {order.shipping_address.line2 && (
                  <>
                    <br />
                    {order.shipping_address.line2}
                  </>
                )}
                <br />
                {order.shipping_address.city}
                {order.shipping_address.state &&
                  `, ${order.shipping_address.state}`}{' '}
                {order.shipping_address.postal_code}
                <br />
                {order.shipping_address.country}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-soft">
                <Phone className="size-3.5" /> {order.shipping_address.phone}
              </p>
            </section>

            <section className="rounded-2xl border border-ink/10 bg-white/70 p-5">
              <p className="flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                <Mail className="size-3.5" /> Customer
              </p>
              <p className="mt-2 text-sm font-semibold text-ink">
                {order.customer_name}
              </p>
              <p className="mt-1 text-xs text-ink-soft">{order.customer_email}</p>
              <p className="mt-1 text-xs text-ink-soft">{order.phone}</p>
              {order.user_email && (
                <p className="mt-2 rounded-lg bg-paper/60 px-2.5 py-1.5 text-[0.65rem] text-ink-soft">
                  Account: {order.user_email}
                </p>
              )}
              {!order.user_id && (
                <p className="mt-2 text-[0.65rem] text-ink-soft">
                  Guest checkout — no account linked.
                </p>
              )}
              {order.notes && (
                <div className="mt-3 rounded-lg bg-clay-light/40 px-3 py-2">
                  <p className="text-[0.6rem] font-semibold uppercase tracking-wide text-clay-dark">
                    Order note
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                    {order.notes}
                  </p>
                </div>
              )}
            </section>
          </div>

          <section className="rounded-2xl border border-ink/10 bg-white/70 p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                <Clock className="size-4 text-forest" />
                Timeline
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone={order.stock_deducted ? 'sage' : 'neutral'}>
                  {order.stock_deducted ? 'Stock deducted' : 'No stock deducted'}
                </Badge>
                {order.stock_restored && <Badge tone="sky">Stock restored</Badge>}
              </div>
            </div>
            <ol className="mt-4 space-y-4">
              {[...order.status_history].reverse().map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-sage-light text-forest">
                    <Check className="size-3" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">
                      {entry.status_label}
                      <span className="ml-2 font-normal text-ink-soft">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </p>
                    {entry.note && (
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                        {entry.note}
                      </p>
                    )}
                    <p className="mt-0.5 text-[0.62rem] text-ink-soft/70">
                      by {entry.changed_by_name}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-ink/10 bg-white/70 p-5">
            <h3 className="font-display text-lg font-semibold text-ink">
              Update status
            </h3>
            {transitions.length === 0 ? (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-paper/70 px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-ink-soft/60" />
                This order is {order.status_label.toLowerCase()} and cannot move
                to another status.
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="space-y-2">
                  {transitions.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setNextStatus(status)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                        nextStatus === status
                          ? 'border-forest bg-sage-light/60 ring-1 ring-sage'
                          : 'border-ink/10 bg-white/60 hover:border-forest/30'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex size-4 items-center justify-center rounded-full border ${
                          nextStatus === status
                            ? 'border-forest bg-forest text-cream'
                            : 'border-ink/25'
                        }`}
                      >
                        {nextStatus === status && <Check className="size-2.5" />}
                      </span>
                      <span>
                        <span className="block text-xs font-semibold text-ink">
                          Mark as {STATUS_LABELS[status]}
                        </span>
                        <span className="mt-0.5 block text-[0.65rem] leading-relaxed text-ink-soft">
                          {STATUS_HINTS[status]}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                <Field label="Note (optional)" htmlFor="status-note">
                  <textarea
                    id="status-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    className="field-input min-h-20"
                    placeholder="Tracking number, courier, or a note for the timeline…"
                  />
                </Field>

                <Button
                  className="w-full"
                  onClick={updateStatus}
                  loading={updating}
                  disabled={!nextStatus}
                  icon={
                    nextStatus === 'shipped' ? (
                      <Truck className="size-4" />
                    ) : (
                      <Check className="size-4" />
                    )
                  }
                >
                  {nextStatus
                    ? `Update to ${STATUS_LABELS[nextStatus]}`
                    : 'Choose a status'}
                </Button>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white/70 p-5">
            <h3 className="font-display text-lg font-semibold text-ink">Payment</h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone={paymentTone as 'sage' | 'sky' | 'red' | 'amber'}>
                {order.payment_status}
              </Badge>
              <Badge tone="neutral">{paymentLabel(order.payment_method)}</Badge>
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">Order total</dt>
                <dd className="font-semibold text-ink">
                  {formatMoney(order.total)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">Placed</dt>
                <dd className="font-semibold text-ink">
                  {formatDate(order.created_at)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">Last change</dt>
                <dd className="font-semibold text-ink">
                  {formatDate(order.status_changed_at)}
                </dd>
              </div>
            </dl>
            {order.payment_method === 'cod' &&
              order.payment_status === 'pending' &&
              order.status !== 'cancelled' && (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[0.65rem] leading-relaxed text-amber-800">
                  Collect {formatMoney(order.total)} on delivery. Marking the order
                  delivered records the payment as paid.
                </p>
              )}
          </section>

          <section className="rounded-2xl bg-forest-dark p-5 text-cream">
            <h3 className="font-display text-lg font-semibold">Inventory note</h3>
            <p className="mt-2 text-xs leading-relaxed text-cream/65">
              Stock is deducted once when the order is placed and restored once if
              it is cancelled. Manual stock changes belong in the Inventory ledger,
              not here.
            </p>
            <Link
              to="/admin/inventory?tab=ledger"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sage hover:text-cream"
            >
              Open the ledger
              <ArrowLeft className="size-3.5 rotate-180" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  )
}
