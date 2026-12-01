import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react'
import { useCategories } from '../contexts/CategoriesContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { ProductImage } from '../components/ProductImage'
import { Reveal } from '../components/Reveal'
import { LinkButton } from '../components/ui'

export function CategoriesPage() {
  usePageTitle('Collections')
  const { categories, loading } = useCategories()

  return (
    <div className="container-pn py-10 lg:py-14">
      <nav className="flex items-center gap-2 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-forest">
          Home
        </Link>
        <span className="text-ink-soft/40">/</span>
        <span className="text-ink">Collections</span>
      </nav>

      <div className="mt-6 max-w-2xl">
        <p className="eyebrow">Seven ways to begin</p>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
          The collections
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
          From the notebook you reach for every morning to the small brass tool
          that keeps your desk in order. Each collection is edited slowly and
          kept intentionally small.
        </p>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton aspect-[16/11] rounded-[1.75rem]" />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {categories.map((category, index) => {
            const wide = index === 0
            return (
              <Reveal
                key={category.id}
                delay={index * 40}
                className={wide ? 'md:col-span-2' : undefined}
              >
                <Link
                  to={`/shop?category=${category.slug}`}
                  className={
                    wide
                      ? 'group grid overflow-hidden rounded-[1.75rem] border border-ink/10 bg-white/60 md:grid-cols-2'
                      : 'group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-ink/10 bg-white/60 transition hover:-translate-y-1 hover:shadow-lift'
                  }
                >
                  <ProductImage
                    src={category.image_url}
                    alt={category.name}
                    className={wide ? 'aspect-[16/10] md:aspect-auto md:h-full' : 'aspect-[16/10]'}
                    imageClassName="group-hover:scale-[1.035]"
                  />
                  <div
                    className={
                      wide
                        ? 'flex flex-col justify-center p-7 lg:p-10'
                        : 'flex flex-1 flex-col p-6'
                    }
                  >
                    <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
                      {category.product_count} pieces
                    </p>
                    <h2
                      className={
                        wide
                          ? 'mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl'
                          : 'mt-2 font-display text-2xl font-semibold text-ink'
                      }
                    >
                      {category.name}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">
                      {category.description ||
                        'A considered edit of everyday paper goods, chosen for how they feel and how they wear.'}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest">
                      Explore the collection
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            )
          })}

          <Reveal delay={categories.length * 40}>
            <Link
              to="/shop"
              className="group flex h-full min-h-[240px] flex-col items-center justify-center gap-3 rounded-[1.75rem] border border-dashed border-forest/25 bg-sage-light/50 p-8 text-center transition hover:bg-sage-light"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-forest text-cream transition group-hover:scale-105">
                <Sparkles className="size-5" />
              </span>
              <h2 className="font-display text-2xl font-semibold text-forest">
                Not sure where to start?
              </h2>
              <p className="max-w-xs text-sm text-ink-soft">
                Browse the whole shelf, or sort by what everyone else is loving.
              </p>
              <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-forest">
                Shop everything <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </Reveal>
        </div>
      )}

      <Reveal className="mt-14 flex flex-col items-center justify-between gap-4 rounded-[1.75rem] bg-forest px-7 py-9 text-cream sm:flex-row sm:px-10">
        <div>
          <p className="eyebrow text-sage">A little guidance</p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold">
            Build a desk that makes you want to sit down.
          </h2>
          <p className="mt-1.5 text-sm text-cream/65">
            Start with the everyday three: a notebook, a pen, and something small
            that makes you smile.
          </p>
        </div>
        <LinkButton to="/shop?sort=popular" variant="secondary" className="shrink-0">
          Shop bestsellers
        </LinkButton>
      </Reveal>
    </div>
  )
}
