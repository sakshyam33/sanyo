import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ChevronDown,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { catalogService } from '../services/catalog'
import { useCategories } from '../contexts/CategoriesContext'
import { usePageTitle } from '../hooks/usePageTitle'
import type { Paginated, Product } from '../types'
import { cn, getErrorMessage } from '../lib/utils'
import { ProductGrid, ProductGridSkeleton } from '../components/ProductGrid'
import {
  Button,
  Drawer,
  EmptyState,
  Pagination,
  Spinner,
} from '../components/ui'

const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most loved' },
  { value: 'price', label: 'Price: low to high' },
  { value: '-price', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A–Z' },
]

const stockOptions = [
  { value: '', label: 'All pieces' },
  { value: 'in_stock', label: 'In stock' },
  { value: 'low_stock', label: 'Low stock' },
  { value: 'out_of_stock', label: 'Out of stock' },
]

const PAGE_SIZE = 12

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { categories } = useCategories()
  const [data, setData] = useState<Paginated<Product> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') ?? '')
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') ?? '')

  const query = searchParams.toString()
  const categorySlug = searchParams.get('category') ?? ''
  const activeCategory = categories.find((category) => category.slug === categorySlug)
  const sort = searchParams.get('sort') ?? 'newest'
  const stockStatus = searchParams.get('stock_status') ?? ''
  const featured = searchParams.get('featured') === '1'
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  usePageTitle(
    activeCategory?.name ??
      (searchParams.get('search') ? `Search: ${searchParams.get('search')}` : 'Shop all'),
  )

  useEffect(() => {
    setSearch(searchParams.get('search') ?? '')
    setMinPrice(searchParams.get('min_price') ?? '')
    setMaxPrice(searchParams.get('max_price') ?? '')
  }, [searchParams])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    const params: Record<string, string | number> = {
      page,
      page_size: PAGE_SIZE,
      sort,
    }
    for (const key of ['search', 'category', 'min_price', 'max_price', 'stock_status']) {
      const value = searchParams.get(key)
      if (value) params[key] = value
    }
    if (featured) params.featured = 1

    catalogService
      .products(params)
      .then((result) => {
        if (active) setData(result)
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err))
          setData(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [query, reloadKey])

  const setParam = (key: string, value: string | null, resetPage = true) => {
    const next = new URLSearchParams(searchParams)
    if (value === null || value === '') next.delete(key)
    else next.set(key, value)
    if (resetPage) next.delete('page')
    setSearchParams(next, { replace: true })
  }

  const clearAll = () => {
    setSearch('')
    setMinPrice('')
    setMaxPrice('')
    setSearchParams({}, { replace: true })
  }

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    setParam('search', search.trim() || null)
  }

  const applyPrice = () => {
    const next = new URLSearchParams(searchParams)
    if (minPrice.trim()) next.set('min_price', minPrice.trim())
    else next.delete('min_price')
    if (maxPrice.trim()) next.set('max_price', maxPrice.trim())
    else next.delete('max_price')
    if (Number(minPrice) > Number(maxPrice) && minPrice && maxPrice) {
      toast.error('Price range looks backwards', {
        description: 'The minimum price should be lower than the maximum.',
      })
      return
    }
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  const activeFilters = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = []
    const currentSearch = searchParams.get('search')
    if (currentSearch) {
      chips.push({
        key: 'search',
        label: `“${currentSearch}”`,
        clear: () => setParam('search', null),
      })
    }
    if (activeCategory) {
      chips.push({
        key: 'category',
        label: activeCategory.name,
        clear: () => setParam('category', null),
      })
    }
    const min = searchParams.get('min_price')
    const max = searchParams.get('max_price')
    if (min || max) {
      chips.push({
        key: 'price',
        label: `${min ? `$${min}` : '$0'} – ${max ? `$${max}` : 'any'}`,
        clear: () => {
          setMinPrice('')
          setMaxPrice('')
          const next = new URLSearchParams(searchParams)
          next.delete('min_price')
          next.delete('max_price')
          next.delete('page')
          setSearchParams(next, { replace: true })
        },
      })
    }
    if (stockStatus) {
      const option = stockOptions.find((entry) => entry.value === stockStatus)
      chips.push({
        key: 'stock_status',
        label: option?.label ?? stockStatus,
        clear: () => setParam('stock_status', null),
      })
    }
    if (featured) {
      chips.push({
        key: 'featured',
        label: 'Studio picks',
        clear: () => setParam('featured', null),
      })
    }
    return chips
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, activeCategory])

  const heading = activeCategory
    ? activeCategory.name
    : searchParams.get('search')
      ? 'Search results'
      : 'The whole shelf'
  const description = activeCategory?.description
    ? activeCategory.description
    : searchParams.get('search')
      ? `Pieces matching “${searchParams.get('search')}”.`
      : 'Every piece in the studio, from everyday notebooks to desk tools made to last.'

  const filters = (
    <div className="space-y-7">
      <form onSubmit={submitSearch}>
        <span className="field-label">Search</span>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            aria-label="Search products"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Notebooks, pens…"
            className="field-input pl-9 pr-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setParam('search', null)
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </form>

      <div>
        <h3 className="field-label">Collections</h3>
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setParam('category', null)}
            className={cn(
              'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition',
              !categorySlug
                ? 'bg-sage-light font-semibold text-forest'
                : 'text-ink-soft hover:bg-paper hover:text-ink',
            )}
          >
            All pieces
            <span className="text-[0.68rem] text-ink-soft/70">
              {categories.reduce((sum, category) => sum + category.product_count, 0)}
            </span>
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setParam('category', category.slug)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition',
                categorySlug === category.slug
                  ? 'bg-sage-light font-semibold text-forest'
                  : 'text-ink-soft hover:bg-paper hover:text-ink',
              )}
            >
              <span>{category.name}</span>
              <span className="text-[0.68rem] text-ink-soft/70">
                {category.product_count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="field-label">Price</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            inputMode="decimal"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
            placeholder="Min"
            aria-label="Minimum price"
            className="field-input"
          />
          <span className="text-ink-soft/50">–</span>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            placeholder="Max"
            aria-label="Maximum price"
            className="field-input"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="mt-2 w-full"
          type="button"
          onClick={applyPrice}
        >
          Apply price
        </Button>
      </div>

      <div>
        <h3 className="field-label">Availability</h3>
        <div className="space-y-0.5">
          {stockOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setParam('stock_status', option.value || null)}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition',
                stockStatus === option.value
                  ? 'bg-sage-light font-semibold text-forest'
                  : 'text-ink-soft hover:bg-paper hover:text-ink',
              )}
              aria-pressed={stockStatus === option.value}
            >
              <span
                className={cn(
                  'flex size-3.5 items-center justify-center rounded-full border',
                  stockStatus === option.value
                    ? 'border-forest bg-forest'
                    : 'border-ink/25',
                )}
              >
                {stockStatus === option.value && (
                  <span className="size-1.5 rounded-full bg-cream" />
                )}
              </span>
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-ink/10 bg-white/60 px-3 py-2.5">
        <span className="flex items-center gap-2 text-sm font-medium text-ink">
          <Sparkles className="size-4 text-clay" />
          Studio picks only
        </span>
        <input
          type="checkbox"
          checked={featured}
          onChange={(event) => setParam('featured', event.target.checked ? '1' : null)}
          className="size-4 accent-forest"
        />
      </label>

      <button
        type="button"
        onClick={clearAll}
        className="text-xs font-semibold text-clay-dark underline-offset-4 hover:underline"
      >
        Clear all filters
      </button>
    </div>
  )

  return (
    <div className="container-pn py-8 lg:py-12">
      <nav className="flex items-center gap-2 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-forest">
          Home
        </Link>
        <span className="text-ink-soft/40">/</span>
        <Link to="/shop" className="hover:text-forest">
          Shop
        </Link>
        {activeCategory && (
          <>
            <span className="text-ink-soft/40">/</span>
            <span className="text-ink">{activeCategory.name}</span>
          </>
        )}
      </nav>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-7">
        <div>
          <p className="eyebrow">The collection</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">
            {heading}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            {description}
          </p>
        </div>
        {data && (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
            {data.count} {data.count === 1 ? 'piece' : 'pieces'}
          </p>
        )}
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-ink/10 bg-white/45 p-5">
            {filters}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="lg:hidden"
                icon={<SlidersHorizontal className="size-3.5" />}
                onClick={() => setFiltersOpen(true)}
              >
                Filters
                {activeFilters.length > 0 && (
                  <span className="flex size-5 items-center justify-center rounded-full bg-forest text-[0.6rem] text-cream">
                    {activeFilters.length}
                  </span>
                )}
              </Button>
              {activeFilters.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white/70 px-3 py-1.5 text-xs font-medium text-ink-soft transition hover:border-forest/40 hover:text-forest"
                >
                  {chip.label}
                  <X className="size-3" />
                </button>
              ))}
              {activeFilters.length > 1 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="px-1 text-xs font-semibold text-clay-dark hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="relative ml-auto">
              <select
                value={sort}
                onChange={(event) => setParam('sort', event.target.value)}
                aria-label="Sort products"
                className="field-input appearance-none py-2 pl-3.5 pr-9 text-xs font-medium"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-soft" />
            </div>
          </div>

          {loading ? (
            <ProductGridSkeleton count={9} />
          ) : error ? (
            <EmptyState
              title="We could not load the shelf"
              description={error}
              action={
                <Button onClick={() => setReloadKey((key) => key + 1)}>
                  Try again
                </Button>
              }
            />
          ) : data && data.results.length > 0 ? (
            <>
              <ProductGrid products={data.results} />
              <Pagination
                page={page}
                totalPages={Math.max(1, Math.ceil(data.count / PAGE_SIZE))}
                onChange={(next) => {
                  const params = new URLSearchParams(searchParams)
                  if (next <= 1) params.delete('page')
                  else params.set('page', String(next))
                  setSearchParams(params)
                }}
              />
            </>
          ) : (
            <EmptyState
              title="No pieces match those filters"
              description="Try widening the price range, clearing a collection, or searching for something else."
              action={
                <Button variant="secondary" onClick={clearAll}>
                  Clear all filters
                </Button>
              }
            />
          )}
        </div>
      </div>

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        side="left"
        footer={
          <div className="flex items-center gap-2">
            <Button variant="outline" className="flex-1" onClick={clearAll}>
              Clear all
            </Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
              Show results
              {data ? ` (${data.count})` : ''}
            </Button>
          </div>
        }
      >
        {filters}
      </Drawer>

      {loading && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-ink/10 bg-cream/95 px-4 py-2 text-xs font-medium text-ink-soft shadow-soft backdrop-blur">
          <span className="flex items-center gap-2">
            <Spinner className="scale-75" /> Updating the shelf…
          </span>
        </div>
      )}
    </div>
  )
}
