import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { orderService } from '../../services/orders'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { Order } from '../../types'
import { formatDate, getErrorMessage, orderStatusTone } from '../../lib/utils'
import { OrderDetailPanel } from '../../components/OrderDetailPanel'
import {
  ConfirmDialog,
  EmptyState,
  LinkButton,
  PageLoader,
} from '../../components/ui'

export function AccountOrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  usePageTitle(order ? `Order ${order.order_number}` : 'Order details')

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

  const cancelOrder = async () => {
    if (!order) return
    setCancelling(true)
    try {
      const updated = await orderService.cancel(order.order_number)
      setOrder(updated)
      setConfirmOpen(false)
      toast.success('Order cancelled', {
        description: 'Reserved stock has been returned to the studio.',
      })
    } catch (err) {
      toast.error('Could not cancel the order', {
        description: getErrorMessage(err),
      })
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <PageLoader label="Finding your order…" />

  if (error || !order) {
    return (
      <EmptyState
        title="Order not found"
        description={error ?? 'This order may belong to another account.'}
        action={<LinkButton to="/account/orders">Back to orders</LinkButton>}
      />
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 pb-5">
        <div>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-forest"
          >
            <ArrowLeft className="size-3.5" />
            All orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
              {order.order_number}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.08em] ${orderStatusTone(
                order.status,
              )}`}
            >
              {order.status_label}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            Placed {formatDate(order.created_at)} · {order.item_count}{' '}
            {order.item_count === 1 ? 'piece' : 'pieces'}
          </p>
        </div>
        <LinkButton to="/shop" variant="outline" size="sm">
          Shop again
        </LinkButton>
      </div>

      <div className="mt-6">
        <OrderDetailPanel
          order={order}
          onCancel={() => setConfirmOpen(true)}
          cancelling={cancelling}
        />
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Cancel this order?"
        description="The pieces will return to the studio shelf and any mock payment will be marked as refunded. This cannot be undone."
        confirmLabel="Cancel order"
        loading={cancelling}
        onConfirm={cancelOrder}
      />
    </div>
  )
}
