import { Link } from 'react-router-dom'
import {
  Check,
  Clock,
  Mail,
  MapPin,
  Package,
  Phone,
  XCircle,
} from 'lucide-react'
import type { Order, OrderStatus } from '../types'
import {
  formatDate,
  formatDateTime,
  formatMoney,
  orderStatusTone,
  paymentLabel,
} from '../lib/utils'
import { Badge, Button } from './ui'
import { ProductImage } from './ProductImage'

const steps: Array<{ value: OrderStatus; label: string }> = [
  { value: 'pending', label: 'Placed' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Packing' },
  { value: 'shipped', label: 'On its way' },
  { value: 'delivered', label: 'Delivered' },
]

export function OrderDetailPanel({
  order,
  onCancel,
  cancelling = false,
}: {
  order: Order
  onCancel?: () => void
  cancelling?: boolean
}) {
  const completed = new Set(order.status_history.map((entry) => entry.status))
  const cancelled = order.status === 'cancelled'
  const paymentTone =
    order.payment_status === 'paid'
      ? 'sage'
      : order.payment_status === 'refunded'
        ? 'sky'
        : order.payment_status === 'failed'
          ? 'red'
          : 'amber'

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <section className="surface-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-ink">
              Track your order
            </h2>
            <span
              className={`rounded-full border px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.08em] ${orderStatusTone(
                order.status,
              )}`}
            >
              {order.status_label}
            </span>
          </div>

          {cancelled ? (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5">
              <XCircle className="mt-0.5 size-5 shrink-0 text-red-700" />
              <div>
                <p className="text-sm font-semibold text-red-800">
                  This order was cancelled
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-red-700/80">
                  Any reserved stock has been returned to the studio. If you were
                  charged, a mock refund has been recorded.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <div className="relative">
                <div className="absolute left-[10%] right-[10%] top-4 h-0.5 bg-ink/10" />
                <ol className="relative grid grid-cols-5">
                  {steps.map((step) => {
                    const done = completed.has(step.value)
                    const current = order.status === step.value
                    const history = order.status_history.find(
                      (entry) => entry.status === step.value,
                    )
                    return (
                      <li
                        key={step.value}
                        className="flex flex-col items-center text-center"
                      >
                        <span
                          className={`flex size-8 items-center justify-center rounded-full border-2 transition ${
                            done
                              ? 'border-forest bg-forest text-cream'
                              : 'border-ink/15 bg-cream text-ink-soft/40'
                          } ${current ? 'ring-4 ring-sage/70' : ''}`}
                        >
                          {done ? (
                            <Check className="size-3.5" />
                          ) : (
                            <span className="size-1.5 rounded-full bg-current" />
                          )}
                        </span>
                        <span
                          className={`mt-2 text-[0.65rem] font-semibold uppercase tracking-[0.08em] ${
                            done ? 'text-forest' : 'text-ink-soft/60'
                          }`}
                        >
                          {step.label}
                        </span>
                        {history && (
                          <span className="mt-0.5 hidden text-[0.6rem] text-ink-soft sm:block">
                            {formatDate(history.created_at)}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ol>
              </div>
            </div>
          )}

          <div className="mt-6 border-t border-ink/10 pt-4">
            <p className="mb-3 flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              <Clock className="size-3.5" /> Order notes
            </p>
            <ul className="space-y-3">
              {[...order.status_history].reverse().map((entry) => (
                <li key={entry.id} className="flex gap-3 text-xs">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-forest/60" />
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {entry.status_label}
                      <span className="ml-2 font-normal text-ink-soft">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </p>
                    {entry.note && (
                      <p className="mt-0.5 leading-relaxed text-ink-soft">
                        {entry.note}
                      </p>
                    )}
                    <p className="mt-0.5 text-[0.65rem] text-ink-soft/70">
                      by {entry.changed_by_name}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="surface-card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-ink">
              In your parcel
            </h2>
            <span className="text-xs text-ink-soft">
              {order.item_count} {order.item_count === 1 ? 'piece' : 'pieces'}
            </span>
          </div>
          <ul className="mt-4 divide-y divide-ink/10">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                <ProductImage
                  src={item.image_url}
                  alt={item.product_name}
                  className="size-16 rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  {item.product_slug ? (
                    <Link
                      to={`/product/${item.product_slug}`}
                      className="line-clamp-2 text-sm font-semibold text-ink hover:text-forest"
                    >
                      {item.product_name}
                    </Link>
                  ) : (
                    <p className="line-clamp-2 text-sm font-semibold text-ink">
                      {item.product_name}
                    </p>
                  )}
                  <p className="mt-0.5 text-[0.68rem] text-ink-soft">
                    SKU {item.sku} · {formatMoney(item.unit_price)} each
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-ink">
                    {formatMoney(item.line_total)}
                  </p>
                  <p className="text-[0.68rem] text-ink-soft">Qty {item.quantity}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="surface-card p-5">
            <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              <MapPin className="size-3.5" /> Shipping to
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
              {order.shipping_address.state && `, ${order.shipping_address.state}`}{' '}
              {order.shipping_address.postal_code}
              <br />
              {order.shipping_address.country}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-soft">
              <Phone className="size-3.5" /> {order.shipping_address.phone}
            </p>
          </div>

          <div className="surface-card p-5">
            <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              <Mail className="size-3.5" /> Contact
            </p>
            <p className="mt-2 text-sm font-semibold text-ink">
              {order.customer_name}
            </p>
            <p className="mt-1 text-xs text-ink-soft">{order.customer_email}</p>
            <p className="mt-1 text-xs text-ink-soft">{order.phone}</p>
            {order.notes && (
              <div className="mt-3 rounded-lg bg-paper/70 px-3 py-2">
                <p className="text-[0.62rem] font-semibold uppercase tracking-wide text-ink-soft">
                  Your note
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                  {order.notes}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-4">
        <div className="surface-card p-6">
          <h2 className="font-display text-xl font-semibold text-ink">
            Payment summary
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone={paymentTone as 'sage' | 'sky' | 'red' | 'amber'}>
              {order.payment_status}
            </Badge>
            <Badge tone="neutral">{paymentLabel(order.payment_method)}</Badge>
          </div>
          <dl className="mt-5 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd className="font-semibold text-ink">{formatMoney(order.subtotal)}</dd>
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
            <div className="flex items-center justify-between">
              <dt className="text-ink-soft">Tax</dt>
              <dd className="font-semibold text-ink">{formatMoney(order.tax)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-ink/10 pt-3">
              <dt className="font-semibold text-ink">Total</dt>
              <dd className="font-display text-xl font-bold text-ink">
                {formatMoney(order.total)}
              </dd>
            </div>
          </dl>

          {order.payment_method === 'cod' &&
            order.payment_status === 'pending' &&
            order.status !== 'cancelled' && (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[0.68rem] leading-relaxed text-amber-800">
                Payment is due on delivery. Please have{' '}
                {formatMoney(order.total)} ready for the courier.
              </p>
            )}

          {onCancel && order.can_cancel && (
            <Button
              variant="outline"
              className="mt-5 w-full text-red-700 hover:border-red-300 hover:text-red-800"
              onClick={onCancel}
              loading={cancelling}
            >
              Cancel this order
            </Button>
          )}

          <p className="mt-4 flex items-start gap-1.5 text-[0.68rem] leading-relaxed text-ink-soft">
            <Package className="mt-0.5 size-3.5 shrink-0 text-forest" />
            Orders are packed on weekdays. If you need to change something, write
            to us as soon as you can.
          </p>
        </div>

        <div className="rounded-2xl bg-clay-light/50 p-5">
          <p className="text-xs font-semibold text-clay-dark">Need a hand?</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            We are a small studio and answer every note ourselves.
          </p>
          <a
            href="mailto:hello@papernest.com"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-clay-dark"
          >
            <Mail className="size-3.5" />
            hello@papernest.com
          </a>
        </div>
      </aside>
    </div>
  )
}
