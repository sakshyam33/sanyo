import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CircleCheck, Mail, Package, Sparkles } from 'lucide-react'
import { orderService } from '../services/orders'
import { usePageTitle } from '../hooks/usePageTitle'
import type { Order } from '../types'
import { formatDate, formatMoney, getErrorMessage, paymentLabel } from '../lib/utils'
import { OrderDetailPanel } from '../components/OrderDetailPanel'
import {
  EmptyState,
  LinkButton,
  PageLoader,
} from '../components/ui'

export function OrderConfirmationPage() {
  usePageTitle('Order confirmed')
  const { orderNumber } = useParams<{ orderNumber: string }>()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!orderNumber) return
    let active = true
    setLoading(true)
    orderService
      .get(orderNumber)
      .then((data) => {
        if (active) setOrder(data)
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
  }, [orderNumber])

  if (loading) return <PageLoader label="Confirming your order…" />

  if (error || !order) {
    return (
      <div className="container-pn py-16">
        <EmptyState
          title="We could not find that order"
          description={error ?? 'Check your order history for the latest details.'}
          action={<LinkButton to="/account/orders">View my orders</LinkButton>}
        />
      </div>
    )
  }

  const firstName = order.customer_name.split(' ')[0] || 'friend'

  return (
    <div className="container-pn py-10 lg:py-14">
      <div className="relative overflow-hidden rounded-[2rem] border border-sage/80 bg-gradient-to-br from-sage-light via-cream to-clay-light/50 px-6 py-10 text-center sm:px-10">
        <div className="pointer-events-none absolute -left-16 -top-16 size-56 rounded-full border border-forest/10" />
        <div className="pointer-events-none absolute -bottom-20 -right-16 size-64 rounded-full border border-clay/15" />
        <span className="relative mx-auto flex size-16 items-center justify-center rounded-full bg-forest text-cream shadow-lift">
          <CircleCheck className="size-8" />
        </span>
        <p className="eyebrow relative mt-5">Order confirmed</p>
        <h1 className="relative mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
          Thank you, {firstName}. It&apos;s in the studio queue.
        </h1>
        <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
          Your order <strong className="text-ink">{order.order_number}</strong> was
          placed on {formatDate(order.created_at)}. We pack on weekdays and will
          update the tracking timeline as it moves.
        </p>

        <div className="relative mx-auto mt-6 grid max-w-2xl gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-ink/10 bg-white/70 px-4 py-3">
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              Order
            </p>
            <p className="mt-1 text-sm font-bold text-ink">{order.order_number}</p>
          </div>
          <div className="rounded-xl border border-ink/10 bg-white/70 px-4 py-3">
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              Total
            </p>
            <p className="mt-1 text-sm font-bold text-ink">{formatMoney(order.total)}</p>
          </div>
          <div className="rounded-xl border border-ink/10 bg-white/70 px-4 py-3">
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              Payment
            </p>
            <p className="mt-1 text-sm font-bold text-ink">
              {paymentLabel(order.payment_method)}
            </p>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-3">
          <LinkButton to="/account/orders" variant="primary">
            View my orders
          </LinkButton>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-ink hover:text-forest"
          >
            Keep browsing
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: Mail,
            title: 'Your details are saved',
            text: 'This demo storefront does not send real emails, but your order is recorded in your account.',
          },
          {
            icon: Package,
            title: 'Packed by hand',
            text: 'The studio checks every piece and packs it without plastic, usually within 24 hours.',
          },
          {
            icon: Sparkles,
            title: 'No real charge',
            text: 'This is a demo checkout. Card payments are simulated and never processed.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-ink/10 bg-white/50 p-4"
          >
            <item.icon className="size-4 text-forest" />
            <p className="mt-2 text-xs font-semibold text-ink">{item.title}</p>
            <p className="mt-1 text-[0.7rem] leading-relaxed text-ink-soft">
              {item.text}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <OrderDetailPanel order={order} />
      </div>
    </div>
  )
}
