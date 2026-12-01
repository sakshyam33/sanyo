import { useEffect } from 'react'
import { Heart, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { useWishlist } from '../../contexts/WishlistContext'
import { usePageTitle } from '../../hooks/usePageTitle'
import { getErrorMessage } from '../../lib/utils'
import { ProductCard } from '../../components/ProductCard'
import {
  EmptyState,
  LinkButton,
  PageLoader,
} from '../../components/ui'

export function AccountWishlistPage() {
  usePageTitle('My wishlist')
  const { items, loading, refresh, remove } = useWishlist()

  useEffect(() => {
    void refresh()
  }, [refresh])

  const handleRemove = async (productId: number, name: string) => {
    try {
      await remove(productId)
      toast.success('Removed from wishlist', { description: name })
    } catch (error) {
      toast.error('Could not update your wishlist', {
        description: getErrorMessage(error),
      })
    }
  }

  if (loading && items.length === 0) {
    return <PageLoader label="Opening your wishlist…" />
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            Your wishlist
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            {items.length > 0
              ? `${items.length} ${items.length === 1 ? 'piece' : 'pieces'} saved for later.`
              : 'Pieces you save will wait here.'}
          </p>
        </div>
        {items.length > 0 && (
          <LinkButton to="/shop" variant="outline" size="sm">
            Keep browsing
          </LinkButton>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<Heart className="size-6" />}
          title="Nothing saved yet"
          description="Tap the heart on any piece to keep it here for later. Your wishlist follows your account."
          action={
            <LinkButton
              to="/shop"
              icon={<ShoppingBag className="size-4" />}
            >
              Find something lovely
            </LinkButton>
          }
        />
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
          {items.map((item) => (
            <ProductCard
              key={item.id}
              product={item.product}
              onRemove={() =>
                void handleRemove(item.product.id, item.product.name)
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}
