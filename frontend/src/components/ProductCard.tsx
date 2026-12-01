import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, Plus, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { useWishlist } from '../contexts/WishlistContext'
import { cn, formatMoney, getErrorMessage, stockLabel, stockTone } from '../lib/utils'
import type { Product } from '../types'
import { ProductImage } from './ProductImage'

export function ProductCard({
  product,
  className,
  onRemove,
  eager = false,
}: {
  product: Product
  className?: string
  onRemove?: () => void
  eager?: boolean
}) {
  const { user } = useAuth()
  const { addItem, openDrawer } = useCart()
  const { isWishlisted, toggle } = useWishlist()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const wishlisted = onRemove ? true : isWishlisted(product.id)
  const soldOut = !product.is_available

  const handleAdd = async () => {
    setAdding(true)
    try {
      await addItem(product.id, 1)
      toast.success('Added to your bag', { description: product.name })
      openDrawer()
    } catch (error) {
      toast.error('Could not add to bag', { description: getErrorMessage(error) })
    } finally {
      setAdding(false)
    }
  }

  const handleWishlist = async () => {
    if (onRemove) {
      onRemove()
      return
    }
    if (!user) {
      toast('Save your favourites', {
        description: 'Sign in to keep a wishlist across visits.',
        action: {
          label: 'Sign in',
          onClick: () => navigate('/login?next=/shop'),
        },
      })
      return
    }
    setSaving(true)
    try {
      const saved = await toggle(product.id)
      toast.success(saved ? 'Saved to wishlist' : 'Removed from wishlist', {
        description: product.name,
      })
    } catch (error) {
      toast.error('Wishlist update failed', { description: getErrorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-ink/10 bg-white/70 transition duration-300 hover:-translate-y-1 hover:border-ink/20 hover:shadow-lift',
        className,
      )}
    >
      <div className="relative">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <ProductImage
            src={product.primary_image}
            alt={product.name}
            eager={eager}
            className="aspect-[4/5]"
            imageClassName="group-hover:scale-[1.045]"
          />
        </Link>

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-col items-start gap-1.5">
            {product.discount_percent > 0 && (
              <span className="rounded-full bg-clay px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-white shadow-sm">
                {product.discount_percent}% off
              </span>
            )}
            {product.is_featured && product.discount_percent === 0 && (
              <span className="rounded-full border border-forest/15 bg-cream/95 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-forest shadow-sm">
                Studio pick
              </span>
            )}
            {soldOut && (
              <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-cream shadow-sm">
                Sold out
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleWishlist}
            disabled={saving}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className={cn(
              'pointer-events-auto flex size-9 items-center justify-center rounded-full border border-white/70 bg-cream/90 text-ink-soft shadow-sm backdrop-blur transition hover:text-clay-dark disabled:opacity-60',
              wishlisted && 'text-clay-dark',
            )}
          >
            <Heart className={cn('size-4', wishlisted && 'fill-current')} />
          </button>
        </div>

        {!soldOut && (
          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            aria-label={`Add ${product.name} to bag`}
            className="absolute bottom-3 right-3 flex size-11 items-center justify-center rounded-full bg-forest text-cream shadow-[0_12px_26px_-12px_rgba(29,58,48,0.8)] transition hover:bg-forest-dark disabled:opacity-70 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-visible:translate-y-0 sm:focus-visible:opacity-100"
          >
            {adding ? (
              <span className="size-4 animate-spin rounded-full border-2 border-cream/40 border-t-cream" />
            ) : (
              <Plus className="size-5" />
            )}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-soft/80">
          {product.category.name}
        </p>
        <h3 className="mt-1 line-clamp-2 font-display text-[1.02rem] font-semibold leading-snug text-ink">
          <Link to={`/product/${product.slug}`} className="hover:text-forest">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-bold text-ink">{formatMoney(product.price)}</span>
            {product.compare_at_price && (
              <span className="text-xs text-ink-soft/60 line-through">
                {formatMoney(product.compare_at_price)}
              </span>
            )}
          </div>
          <span
            className={cn(
              'rounded-full border px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide',
              stockTone(product.stock_status),
            )}
          >
            {stockLabel(product.stock_status)}
          </span>
        </div>
        {product.stock_status === 'low_stock' && (
          <p className="mt-2 flex items-center gap-1 text-[0.68rem] font-medium text-amber-800">
            <ShoppingBag className="size-3" />
            Only {product.stock_quantity} left
          </p>
        )}
      </div>
    </article>
  )
}
