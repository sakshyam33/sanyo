import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Lock,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react'
import { toast } from 'sonner'
import { useCart } from '../contexts/CartContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { formatMoney, getErrorMessage } from '../lib/utils'
import { ProductImage } from '../components/ProductImage'
import {
  Button,
  EmptyState,
  LinkButton,
  PageLoader,
  QuantityStepper,
} from '../components/ui'

export function CartPage() {
  usePageTitle('Your bag')
  const { cart, loading, updateItem, removeItem } = useCart()
  const [busyId, setBusyId] = useState<number | null>(null)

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

  if (loading && !cart) return <PageLoader label="Gathering your bag…" />

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container-pn py-16">
        <EmptyState
          icon={<ShoppingBag className="size-6" />}
          title="Your bag is empty"
          description="There is a notebook, a pen, and a small ritual waiting for you."
          action={
            <LinkButton to="/shop" variant="primary" size="lg">
              Browse the collection
            </LinkButton>
          }
        />
      </div>
    )
  }

  const remaining = Number(cart.free_shipping_remaining)
  const progress = Math.min(100, (Number(cart.subtotal) / 75) * 100)
  const blocked = cart.has_unavailable_items

  return (
    <div className="container-pn py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-7">
        <div>
          <p className="eyebrow">Almost yours</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">
            Your bag
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            {cart.item_count} {cart.item_count === 1 ? 'piece' : 'pieces'}, packed
            by hand and sent with a note.
          </p>
        </div>
        <Link to="/shop" className="link-underline text-sm">
          Continue shopping
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="rounded-2xl border border-sage/80 bg-sage-light/60 px-4 py-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-forest">
              <Truck className="size-4" />
              {remaining > 0
                ? `You are ${formatMoney(remaining)} away from free shipping`
                : 'Free shipping unlocked — nicely done'}
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/80">
              <div
                className="h-full rounded-full bg-forest transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {blocked && (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
              Some pieces are no longer available. Remove them to continue to
              checkout.
            </p>
          )}

          <ul className="mt-5 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white/50 px-5">
            {cart.items.map((item) => (
              <li key={item.id} className="flex gap-4 py-5">
                <Link to={`/product/${item.product.slug}`} className="shrink-0">
                  <ProductImage
                    src={item.product.primary_image}
                    alt={item.product.name}
                    className="h-28 w-24 rounded-xl sm:h-32 sm:w-28"
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                        {item.product.category.name}
                      </p>
                      <Link
                        to={`/product/${item.product.slug}`}
                        className="mt-1 line-clamp-2 font-display text-base font-semibold text-ink hover:text-forest"
                      >
                        {item.product.name}
                      </Link>
                      <p className="mt-1 text-xs text-ink-soft">
                        {formatMoney(item.product.price)} each
                      </p>
                      {!item.is_available && (
                        <p className="mt-1.5 text-xs font-semibold text-red-700">
                          No longer available
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.id, item.product.name)}
                      disabled={busyId === item.id}
                      className="flex size-8 items-center justify-center rounded-full text-ink-soft/60 transition hover:bg-paper hover:text-red-700 disabled:opacity-40"
                      aria-label={`Remove ${item.product.name}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <QuantityStepper
                      value={item.quantity}
                      onChange={(quantity) => update(item.id, quantity)}
                      min={1}
                      max={Math.max(1, item.max_quantity)}
                      disabled={busyId === item.id || !item.is_available}
                    />
                    <div className="text-right">
                      <p className="text-base font-bold text-ink">
                        {formatMoney(item.line_total)}
                      </p>
                      {item.quantity > 1 && (
                        <p className="text-[0.68rem] text-ink-soft">
                          {item.quantity} × {formatMoney(item.product.price)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-ink/15 bg-white/40 px-5 py-4">
            <Lock className="size-4 text-forest" />
            <p className="text-xs leading-relaxed text-ink-soft">
              Secure checkout · your details are encrypted in transit · mock
              payment, no real charge.
            </p>
          </div>
        </div>

        <aside>
          <div className="sticky top-24 surface-card p-6">
            <h2 className="font-display text-xl font-semibold text-ink">
              Order summary
            </h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">
                  Subtotal ({cart.item_count} {cart.item_count === 1 ? 'item' : 'items'})
                </dt>
                <dd className="font-semibold text-ink">{formatMoney(cart.subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-soft">Shipping</dt>
                <dd className="font-semibold text-ink">
                  {Number(cart.shipping_fee) === 0 ? (
                    <span className="text-forest">Free</span>
                  ) : (
                    formatMoney(cart.shipping_fee)
                  )}
                </dd>
              </div>
              {remaining > 0 && (
                <p className="rounded-lg bg-sage-light/70 px-3 py-2 text-[0.7rem] text-forest">
                  Add {formatMoney(remaining)} more for free shipping.
                </p>
              )}
              <div className="flex items-center justify-between border-t border-ink/10 pt-3 text-base">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="font-display text-xl font-bold text-ink">
                  {formatMoney(cart.total)}
                </dd>
              </div>
            </dl>

            <LinkButton
              to="/checkout"
              size="lg"
              className={`mt-5 w-full ${
                blocked ? 'pointer-events-none opacity-50' : ''
              }`}
              icon={<ArrowRight className="size-4" />}
            >
              Continue to checkout
            </LinkButton>

            <p className="mt-3 text-center text-[0.68rem] text-ink-soft">
              Taxes calculated at checkout. No surprises.
            </p>

            <div className="mt-5 flex items-center justify-center gap-2 border-t border-ink/10 pt-4">
              <span className="rounded border border-ink/15 px-2 py-0.5 text-[0.6rem] text-ink-soft">
                Visa
              </span>
              <span className="rounded border border-ink/15 px-2 py-0.5 text-[0.6rem] text-ink-soft">
                Mastercard
              </span>
              <span className="rounded border border-ink/15 px-2 py-0.5 text-[0.6rem] text-ink-soft">
                Cash on delivery
              </span>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-clay-light/50 p-4">
            <p className="text-xs font-semibold text-clay-dark">A small note</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              Every order is packed by hand on weekdays. If you need it for a
              particular day, reply to your confirmation email and we will try.
            </p>
          </div>
        </aside>
      </div>

      {busyId && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-ink/10 bg-cream/95 px-4 py-2 text-xs font-medium text-ink-soft shadow-soft">
          Updating your bag…
        </div>
      )}

      <div className="mt-10 flex justify-center lg:hidden">
        <Button variant="ghost" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Back to top
        </Button>
      </div>
    </div>
  )
}
