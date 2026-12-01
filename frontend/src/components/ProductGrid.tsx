import type { Product } from '../types'
import { ProductCard } from './ProductCard'

export function ProductGrid({
  products,
  className,
  columns = 4,
}: {
  products: Product[]
  className?: string
  columns?: 3 | 4
}) {
  return (
    <div
      className={
        className ??
        `grid grid-cols-2 gap-4 sm:gap-5 ${
          columns === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        } md:grid-cols-3`
      }
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-[1.75rem] border border-ink/10 bg-white/60"
        >
          <div className="skeleton aspect-[4/5]" />
          <div className="space-y-2 p-4">
            <div className="skeleton h-2.5 w-1/3 rounded-full" />
            <div className="skeleton h-4 w-4/5 rounded-full" />
            <div className="skeleton h-3 w-1/4 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
