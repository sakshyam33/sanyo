import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ShoppingBag, Trash2, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { useCart } from '../contexts/CartContext'
import { formatMoney, getErrorMessage } from '../lib/utils'
import { Drawer, EmptyState, LinkButton, QuantityStepper } from './ui'
import { ProductImage } from './ProductImage'

export function CartDrawer() {
  const { cart, drawerOpen, closeDrawer, updateItem, removeItem, itemCount } = useCart()
  const [busyId, setBusyId] = useState<number | null>(null)
  const navigate = useNavigate()

  const update = async (itemId: number, quantity: number) => {
    setBusyId(itemId)
    try {
      await updateItem(itemId, quantity)
    } catch (error) {
      toast.error('Could not update quantity', { description: getErrorMessage(error) })
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (itemId: number, name: string) => {
    setBusyId(itemId)
    try {
      await removeItem(itemId)
      toast.success('Removed from bag', { description: name })
    } catch (error) {
      toast.error('Could not remove item', { description: getErrorMessage(error) })
    } finally {
      setBusyId(null)
    }
  }

  const goCheckout = () => {
    closeDrawer()
    navigate('/checkout')
  }

  const subtotal = Number(cart?.subtotal ?? 0)
  const remaining = Number(cart?.free_shipping_remaining ?? 0)
  const progress = Math.min(100, (subtotal / 75) * 100)

  return (
    <Drawer
      open={drawerOpen}
      onClose={closeDrawer}
      title={`Your bag${itemCount ? ` (${itemCount})` : ''}`}
      footer={
        cart && cart.items.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-soft">Subtotal</span>
              <span className="font-bold text-ink">{formatMoney(cart.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span>Shipping</span>
              <span>{Number(cart.shipping_fee) === 0 ? 'Free' : formatMoney(cart.shipping_fee)}</span>
            </div>
            <button
              type="button"
              onClick={goCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3.5 text-sm font-semibold text-cream transition hover:bg-forest-dark"
            >
              Continue to checkout
              <ArrowRight className="size-4" />
            </button>
            <Link
              to="/cart"
              onClick={closeDrawer}
              className="block text-center text-xs font-semibold text-ink-soft underline-offset-4 hover:text-forest hover:underline"
            >
              View full bag
            </Link>
          </div>
        ) : undefined
      }
    >
      {!cart || cart.items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="size-6" />}
          title="Your bag is empty"
          description="A fresh notebook, a pen that glides — something small for the day ahead."
          action={
            <LinkButton to="/shop" onClick={closeDrawer} variant="primary">
              Browse the collection
            </LinkButton>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl border border-sage/80 bg-sage-light/70 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-forest">
              <Truck className="size-4" />
              {remaining > 0
                ? `${formatMoney(remaining)} away from free shipping`
                : 'Free shipping unlocked'}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80">
              <div
                className="h-full rounded-full bg-forest transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {cart.has_unavailable_items && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              Some items are no longer available. Please remove them before checkout.
            </p>
          )}

          <ul className="divide-y divide-ink/10">
            {cart.items.map((item) => (
              <li key={item.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                <Link
                  to={`/product/${item.product.slug}`}
                  onClick={closeDrawer}
                  className="shrink-0"
                >
                  <ProductImage
                    src={item.product.primary_image}
                    alt={item.product.name}
                    className="h-24 w-20 rounded-xl"
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/product/${item.product.slug}`}
                        onClick={closeDrawer}
                        className="line-clamp-2 text-sm font-semibold leading-snug text-ink hover:text-forest"
                      >
                        {item.product.name}
                      </Link>
                      <p className="mt-0.5 text-[0.68rem] uppercase tracking-wide text-ink-soft">
                        {item.product.category.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.id, item.product.name)}
                      disabled={busyId === item.id}
                      className="text-ink-soft/60 transition hover:text-red-700 disabled:opacity-40"
                      aria-label={`Remove ${item.product.name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  {!item.is_available && (
                    <p className="mt-1 text-[0.68rem] font-semibold text-red-700">
                      Unavailable — please remove
                    </p>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <QuantityStepper
                      value={item.quantity}
                      onChange={(quantity) => update(item.id, quantity)}
                      min={1}
                      max={Math.max(1, item.max_quantity)}
                      size="sm"
                      disabled={busyId === item.id || !item.is_available}
                    />
                    <span className="text-sm font-bold text-ink">
                      {formatMoney(item.line_total)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Drawer>
  )
}
