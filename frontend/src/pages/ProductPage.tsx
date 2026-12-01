import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Leaf,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { toast } from 'sonner'
import { catalogService } from '../services/catalog'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { useWishlist } from '../contexts/WishlistContext'
import { usePageTitle } from '../hooks/usePageTitle'
import type { Product } from '../types'
import {
  cn,
  formatMoney,
  getErrorMessage,
  stockLabel,
  stockTone,
} from '../lib/utils'
import { ProductImage } from '../components/ProductImage'
import { ProductGrid } from '../components/ProductGrid'
import { Reveal } from '../components/Reveal'
import {
  Badge,
  Button,
  EmptyState,
  LinkButton,
  PageLoader,
  QuantityStepper,
} from '../components/ui'

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>()
  const { user } = useAuth()
  const { addItem, openDrawer } = useCart()
  const { isWishlisted, toggle } = useWishlist()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)

  usePageTitle(product?.name ?? 'Product')

  useEffect(() => {
    if (!slug) return
    let active = true
    setLoading(true)
    setError(null)
    setQuantity(1)
    setActiveImage(0)
    catalogService
      .product(slug)
      .then((data) => {
        if (active) setProduct(data)
      })
      .catch((err) => {
        if (active) {
          setProduct(null)
          setError(getErrorMessage(err))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  const wishlisted = product ? isWishlisted(product.id) : false

  const handleAdd = async () => {
    if (!product) return
    setAdding(true)
    try {
      await addItem(product.id, quantity)
      toast.success('Added to your bag', {
        description: `${quantity} × ${product.name}`,
      })
      openDrawer()
    } catch (err) {
      toast.error('Could not add to bag', { description: getErrorMessage(err) })
    } finally {
      setAdding(false)
    }
  }

  const handleWishlist = async () => {
    if (!product) return
    if (!user) {
      toast('Save it for later', {
        description: 'Sign in to keep a wishlist across visits.',
        action: {
          label: 'Sign in',
          onClick: () => navigate(`/login?next=/product/${product.slug}`),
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
    } catch (err) {
      toast.error('Wishlist update failed', { description: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <PageLoader label="Unwrapping the details…" />

  if (error || !product) {
    return (
      <div className="container-pn py-16">
        <EmptyState
          title="We could not find that piece"
          description="It may have been moved or is no longer part of the collection."
          action={
            <LinkButton to="/shop" variant="primary">
              Back to the shop
            </LinkButton>
          }
        />
      </div>
    )
  }

  const gallery =
    product.images && product.images.length > 0
      ? product.images.map((image) => image.url)
      : product.primary_image
        ? [product.primary_image]
        : []
  const shownImage = gallery[activeImage] ?? product.primary_image

  return (
    <div className="container-pn py-8 lg:py-12">
      <nav className="flex flex-wrap items-center gap-2 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-forest">
          Home
        </Link>
        <span className="text-ink-soft/40">/</span>
        <Link to="/shop" className="hover:text-forest">
          Shop
        </Link>
        <span className="text-ink-soft/40">/</span>
        <Link
          to={`/shop?category=${product.category.slug}`}
          className="hover:text-forest"
        >
          {product.category.name}
        </Link>
        <span className="text-ink-soft/40">/</span>
        <span className="line-clamp-1 text-ink">{product.name}</span>
      </nav>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div>
          <div className="overflow-hidden rounded-[1.75rem] border border-ink/10 bg-white/50">
            <ProductImage
              key={shownImage ?? 'placeholder'}
              src={shownImage}
              alt={product.name}
              className="aspect-square sm:aspect-[5/5]"
              eager
            />
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-2.5">
              {gallery.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn(
                    'overflow-hidden rounded-xl border-2 transition',
                    activeImage === index
                      ? 'border-forest'
                      : 'border-transparent opacity-70 hover:opacity-100',
                  )}
                  aria-label={`View image ${index + 1}`}
                >
                  <ProductImage
                    src={image}
                    alt={`${product.name} view ${index + 1}`}
                    className="aspect-square"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
              {product.brand}
            </p>
            <span className="text-ink/20">·</span>
            <Link
              to={`/shop?category=${product.category.slug}`}
              className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ink-soft hover:text-forest"
            >
              {product.category.name}
            </Link>
          </div>

          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl lg:text-[2.75rem]">
            {product.name}
          </h1>

          {product.short_description && (
            <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
              {product.short_description}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="font-display text-3xl font-semibold text-ink">
              {formatMoney(product.price)}
            </span>
            {product.compare_at_price && (
              <span className="text-base text-ink-soft/60 line-through">
                {formatMoney(product.compare_at_price)}
              </span>
            )}
            {product.discount_percent > 0 && (
              <Badge tone="clay">Save {product.discount_percent}%</Badge>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span
              className={cn(
                'rounded-full border px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.1em]',
                stockTone(product.stock_status),
              )}
            >
              {stockLabel(product.stock_status)}
            </span>
            {product.stock_status === 'low_stock' && (
              <span className="text-xs font-medium text-amber-800">
                Only {product.stock_quantity} left in the studio
              </span>
            )}
            <span className="text-xs text-ink-soft/70">SKU {product.sku}</span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-ink/10 py-5">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              min={1}
              max={Math.max(1, product.stock_quantity)}
              disabled={!product.is_available}
            />
            <Button
              size="lg"
              className="min-w-[200px] flex-1 sm:flex-none"
              onClick={handleAdd}
              loading={adding}
              disabled={!product.is_available}
              icon={<ShoppingBag className="size-4" />}
            >
              {product.is_available ? 'Add to bag' : 'Sold out'}
            </Button>
            <button
              type="button"
              onClick={handleWishlist}
              disabled={saving}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={cn(
                'flex size-12 items-center justify-center rounded-full border transition',
                wishlisted
                  ? 'border-clay/30 bg-clay-light text-clay-dark'
                  : 'border-ink/15 bg-white/70 text-ink-soft hover:border-forest/40 hover:text-forest',
              )}
            >
              <Heart className={cn('size-5', wishlisted && 'fill-current')} />
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-2 text-xs text-ink-soft">
            <span className="flex items-center gap-2">
              <Truck className="size-4 text-forest" />
              Free shipping over $75 · dispatched within 24 hours
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-forest" />
              30-day returns on unused pieces
            </span>
          </div>

          <div className="mt-7 space-y-1">
            <details className="group rounded-xl border border-ink/10 bg-white/50 px-4 py-3" open>
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                About this piece
                <ArrowRight className="size-4 rotate-90 text-ink-soft transition group-open:-rotate-90" />
              </summary>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                {product.description}
              </p>
            </details>

            {product.specifications &&
              Object.keys(product.specifications).length > 0 && (
                <details className="group rounded-xl border border-ink/10 bg-white/50 px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                    Details & materials
                    <ArrowRight className="size-4 rotate-90 text-ink-soft transition group-open:-rotate-90" />
                  </summary>
                  <dl className="mt-3 space-y-2">
                    {Object.entries(product.specifications).map(([key, value]) => (
                      <div
                        key={key}
                        className="flex items-start justify-between gap-4 border-b border-ink/5 pb-2 last:border-0 last:pb-0"
                      >
                        <dt className="text-xs font-medium text-ink-soft">{key}</dt>
                        <dd className="text-right text-xs font-semibold text-ink">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}

            <details className="group rounded-xl border border-ink/10 bg-white/50 px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                Shipping & care
                <ArrowRight className="size-4 rotate-90 text-ink-soft transition group-open:-rotate-90" />
              </summary>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
                <p>
                  Orders leave the studio within 24 hours on weekdays. Standard
                  delivery takes 3–5 working days; free over $75.
                </p>
                <p>
                  Keep paper dry and out of direct sun. For brass, a soft cloth is
                  all it needs — the patina is part of the story.
                </p>
              </div>
            </details>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="flex items-start gap-2.5 rounded-xl bg-sage-light/70 p-3.5">
              <Leaf className="mt-0.5 size-4 shrink-0 text-forest" />
              <div>
                <p className="text-xs font-semibold text-forest">Plastic-free</p>
                <p className="mt-0.5 text-[0.68rem] leading-relaxed text-ink-soft">
                  Recycled mailer, paper tape, no filler.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl bg-clay-light/60 p-3.5">
              <Package className="mt-0.5 size-4 shrink-0 text-clay-dark" />
              <div>
                <p className="text-xs font-semibold text-clay-dark">Packed by hand</p>
                <p className="mt-0.5 text-[0.68rem] leading-relaxed text-ink-soft">
                  Every order checked by the studio.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {product.related_products && product.related_products.length > 0 && (
        <section className="mt-16 border-t border-ink/10 pt-12 lg:mt-24">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">From the same shelf</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-ink">
                Pairs well with
              </h2>
            </div>
            <Link
              to={`/shop?category=${product.category.slug}`}
              className="link-underline text-sm"
            >
              More {product.category.name}
              <ArrowRight className="size-4" />
            </Link>
          </Reveal>
          <div className="mt-7">
            <ProductGrid products={product.related_products.slice(0, 4)} />
          </div>
        </section>
      )}

      <div className="mt-14 flex items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-white/50 px-5 py-4">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-forest"
        >
          <ArrowLeft className="size-4" />
          Back to the shop
        </Link>
        <span className="hidden items-center gap-1.5 text-xs text-ink-soft sm:flex">
          <Check className="size-3.5 text-forest" />
          Thoughtfully chosen, packed with care
        </span>
      </div>
    </div>
  )
}
