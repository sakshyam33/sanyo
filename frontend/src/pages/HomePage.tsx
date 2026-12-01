import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Leaf,
  Package,
  PenLine,
  Quote,
  Sparkles,
  Star,
  Truck,
  Undo2,
} from 'lucide-react'
import { catalogService } from '../services/catalog'
import { useCategories } from '../contexts/CategoriesContext'
import { usePageTitle } from '../hooks/usePageTitle'
import type { Product } from '../types'
import { ProductGrid, ProductGridSkeleton } from '../components/ProductGrid'
import { ProductCard } from '../components/ProductCard'
import { ProductImage } from '../components/ProductImage'
import { NewsletterForm } from '../components/NewsletterForm'
import { Reveal } from '../components/Reveal'
import { LinkButton } from '../components/ui'

const testimonials = [
  {
    quote:
      'The notebook has the kind of paper that makes you want to slow down. My morning pages finally feel like a ritual, not a task.',
    name: 'Maya R.',
    place: 'Kathmandu',
    detail: 'A5 linen notebook',
  },
  {
    quote:
      'Everything arrived wrapped in paper and twine, with a handwritten note. It felt like a gift I had sent to myself.',
    name: 'Jonah P.',
    place: 'Pokhara',
    detail: 'Studio desk set',
  },
  {
    quote:
      'I have tried a lot of pens. The brass one is the first that makes my handwriting look better than it is.',
    name: 'Elena S.',
    place: 'Lalitpur',
    detail: 'Brass fountain pen',
  },
]

const values = [
  {
    icon: BookOpen,
    title: 'Paper worth keeping',
    text: 'FSC-certified stocks, fountain-pen friendly, and bound to open flat.',
  },
  {
    icon: PenLine,
    title: 'Tools that last',
    text: 'Refillable pens and solid brass clips, chosen to be used for years.',
  },
  {
    icon: Leaf,
    title: 'Lighter on the earth',
    text: 'Plastic-free packing, recycled mailers, and no excess in the box.',
  },
]

export function HomePage() {
  usePageTitle()
  const { categories } = useCategories()
  const [featured, setFeatured] = useState<Product[]>([])
  const [bestsellers, setBestsellers] = useState<Product[]>([])
  const [newArrivals, setNewArrivals] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      catalogService.products({ featured: 1, page_size: 8 }),
      catalogService.products({ sort: 'popular', page_size: 4 }),
      catalogService.products({ sort: 'newest', page_size: 4 }),
    ])
      .then(([featuredData, bestsellerData, newData]) => {
        if (!active) return
        setFeatured(featuredData.results)
        setBestsellers(bestsellerData.results)
        setNewArrivals(newData.results)
      })
      .catch(() => {
        // The page still renders its editorial sections if the API is unavailable.
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const shelf = featured.length > 0 ? featured : newArrivals
  const heroImages = categories.slice(0, 3).map((category) => category.image_url)

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 top-20 size-72 rounded-full bg-sage/50 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 size-80 rounded-full bg-clay-light/60 blur-3xl" />
        <div className="container-pn relative grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-24 lg:pt-16">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-sage-light/80 px-3.5 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-forest">
              <Sparkles className="size-3.5" />
              Small-batch stationery
            </span>
            <h1 className="mt-5 max-w-xl font-display text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.02em] text-ink sm:text-6xl lg:text-[4.2rem]">
              Small rituals,
              <br />
              <span className="italic text-forest">beautifully</span> kept.
            </h1>
            <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-ink-soft sm:text-base">
              Notebooks that open flat, pens that glide, and desk pieces with a
              little weight to them. Made for the quiet minutes of your day.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <LinkButton to="/shop" size="lg" icon={<ArrowRight className="size-4" />}>
                Shop the collection
              </LinkButton>
              <Link
                to="/#story"
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-3.5 text-sm font-semibold text-ink transition hover:text-forest"
              >
                Our story
                <ArrowUpRight className="size-4" />
              </Link>
            </div>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-ink/10 pt-6">
              <div>
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-soft/80">
                  Curated goods
                </dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-ink">30+</dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-soft/80">
                  Collections
                </dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-ink">07</dd>
              </div>
              <div>
                <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-soft/80">
                  Dispatch
                </dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-ink">24h</dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto h-[430px] w-full max-w-[520px] sm:h-[520px] lg:h-[560px]">
            <div className="absolute right-0 top-0 w-[58%] rotate-[2deg] overflow-hidden rounded-[2rem] border-4 border-cream shadow-soft">
              <ProductImage
                src={heroImages[1]}
                alt="Notebooks and journals from the PaperNest collection"
                className="aspect-[4/5]"
                eager
              />
            </div>
            <div className="animate-float absolute bottom-0 left-0 w-[56%] -rotate-[3deg] overflow-hidden rounded-[1.75rem] border-4 border-cream shadow-soft">
              <ProductImage
                src={heroImages[0]}
                alt="Writing instruments from the PaperNest collection"
                className="aspect-square"
                eager
              />
            </div>
            <div className="absolute bottom-[16%] right-[2%] w-[38%] rotate-[5deg] overflow-hidden rounded-[1.5rem] border-4 border-cream shadow-lift">
              <ProductImage
                src={heroImages[2]}
                alt="Art and craft supplies from PaperNest"
                className="aspect-[3/4]"
                eager
              />
            </div>

            <div className="absolute left-[4%] top-[8%] flex items-center gap-2 rounded-full border border-ink/10 bg-cream/95 px-3.5 py-2 shadow-sm backdrop-blur">
              <Leaf className="size-3.5 text-forest" />
              <span className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-ink">
                Plastic-free packing
              </span>
            </div>

            <div className="absolute right-[30%] top-[44%] hidden rounded-2xl border border-ink/10 bg-cream/95 px-4 py-3 shadow-soft backdrop-blur sm:block">
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-ink-soft">
                This month&apos;s shelf
              </p>
              <p className="mt-1 font-display text-sm font-semibold text-ink">
                The slow morning edit
              </p>
              <Link
                to="/shop?sort=newest"
                className="mt-1.5 inline-flex items-center gap-1 text-[0.68rem] font-semibold text-forest hover:text-clay-dark"
              >
                Explore <ArrowRight className="size-3" />
              </Link>
            </div>

            <div className="absolute -bottom-2 right-[12%] flex size-24 rotate-[-8deg] flex-col items-center justify-center rounded-full border border-forest/20 bg-sage-light text-center shadow-sm sm:size-28">
              <span className="font-display text-[1.55rem] font-semibold leading-none text-forest">
                PN
              </span>
              <span className="mt-1 max-w-[72px] text-[0.5rem] font-bold uppercase leading-tight tracking-[0.14em] text-forest/70">
                Made slowly, kept long
              </span>
            </div>
          </div>
        </div>

        <div className="border-y border-ink/10 bg-white/40">
          <div className="container-pn grid grid-cols-2 gap-4 py-5 text-[0.7rem] font-medium text-ink-soft sm:grid-cols-4">
            {[
              { icon: Truck, text: 'Free shipping over $75' },
              { icon: Package, text: 'Packed without plastic' },
              { icon: Undo2, text: '30-day easy returns' },
              { icon: Leaf, text: 'FSC-certified paper' },
            ].map((item) => (
              <div key={item.text} className="flex items-center justify-center gap-2">
                <item.icon className="size-4 text-forest" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-pn pt-16 lg:pt-20">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Find your ritual</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Browse the collections
            </h2>
          </div>
          <Link to="/categories" className="link-underline text-sm">
            All collections
            <ArrowRight className="size-4" />
          </Link>
        </Reveal>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {categories.map((category, index) => (
            <Reveal key={category.id} delay={index * 50}>
              <Link
                to={`/shop?category=${category.slug}`}
                className="group relative block overflow-hidden rounded-2xl bg-paper-deep"
              >
                <ProductImage
                  src={category.image_url}
                  alt={category.name}
                  className="aspect-[4/5]"
                  imageClassName="group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3.5">
                  <h3 className="font-display text-[0.98rem] font-semibold leading-tight text-cream">
                    {category.name}
                  </h3>
                  <p className="mt-0.5 text-[0.65rem] font-medium uppercase tracking-[0.1em] text-cream/65">
                    {category.product_count} pieces
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
          <Reveal delay={categories.length * 50}>
            <Link
              to="/shop"
              className="group flex aspect-[4/5] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-forest/25 bg-sage-light/50 p-4 text-center transition hover:bg-sage-light"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-forest text-cream transition group-hover:scale-105">
                <ArrowRight className="size-5" />
              </span>
              <span className="font-display text-[0.98rem] font-semibold text-forest">
                Shop everything
              </span>
              <span className="text-[0.65rem] font-medium uppercase tracking-[0.1em] text-ink-soft">
                The whole shelf
              </span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Featured shelf */}
      <section className="container-pn pt-16 lg:pt-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Handpicked this month</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              The studio shelf
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-soft">
              The pieces we reach for most — chosen for how they feel, how they
              wear, and how they make an ordinary desk feel considered.
            </p>
          </div>
          <Link to="/shop" className="link-underline text-sm">
            Shop all
            <ArrowRight className="size-4" />
          </Link>
        </Reveal>

        <div className="mt-8">
          {loading ? (
            <ProductGridSkeleton count={8} />
          ) : shelf.length ? (
            <ProductGrid products={shelf.slice(0, 8)} />
          ) : (
            <p className="rounded-2xl border border-dashed border-ink/15 bg-white/50 px-6 py-10 text-center text-sm text-ink-soft">
              The shelf is being restocked. Please check back in a moment.
            </p>
          )}
        </div>
      </section>

      {/* Story */}
      <section id="story" className="container-pn scroll-mt-28 pt-16 lg:pt-24">
        <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-ink/10 bg-white/55 p-4 sm:p-6 lg:grid-cols-2 lg:gap-12 lg:p-8">
          <Reveal className="relative">
            <ProductImage
              src={categories[1]?.image_url ?? categories[0]?.image_url}
              alt="A quiet desk arranged with PaperNest notebooks"
              className="aspect-[5/4] rounded-[1.5rem]"
            />
            <div className="absolute -bottom-4 -right-3 hidden w-56 rotate-2 rounded-2xl border border-ink/10 bg-cream p-4 shadow-soft sm:block lg:-right-5">
              <Quote className="size-5 text-clay" />
              <p className="mt-1 font-display text-sm font-medium leading-snug text-ink">
                “The things you touch every day should feel considered.”
              </p>
              <p className="mt-2 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                The PaperNest studio
              </p>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <p className="eyebrow">Our story</p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              A quieter kind of
              <br />
              <span className="italic text-forest">everyday luxury.</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-soft">
              PaperNest began with a simple frustration: beautiful stationery was
              hard to find and harder to keep. So we built a small collection of
              everyday paper goods — the kind you actually use, not save for a
              special occasion.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Every piece is chosen in the studio, tested at our own desks, and
              packed by hand. No plastic, no filler, no rush.
            </p>
            <ul className="mt-6 space-y-4">
              {values.map((value) => (
                <li key={value.title} className="flex gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sage-light text-forest">
                    <value.icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{value.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                      {value.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <Link to="/shop" className="link-underline mt-6 text-sm">
              Explore the collection
              <ArrowRight className="size-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Bestsellers */}
      <section className="container-pn pt-16 lg:pt-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Most loved</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              The ones that keep selling out
            </h2>
          </div>
          <Link to="/shop?sort=popular" className="link-underline text-sm">
            Shop bestsellers
            <ArrowRight className="size-4" />
          </Link>
        </Reveal>
        <div className="mt-8">
          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
              {bestsellers.map((product, index) => (
                <div key={product.id} className="relative">
                  <span className="absolute -left-1.5 -top-1.5 z-10 flex size-8 items-center justify-center rounded-full border border-ink/10 bg-cream font-display text-sm font-semibold text-forest shadow-sm">
                    {index + 1}
                  </span>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Quote banner */}
      <section className="container-pn pt-16 lg:pt-24">
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-forest px-6 py-14 text-center text-cream sm:px-12 lg:py-20">
          <div className="pointer-events-none absolute -left-16 -top-16 size-56 rounded-full border border-cream/10" />
          <div className="pointer-events-none absolute -bottom-24 -right-10 size-72 rounded-full border border-cream/10" />
          <Quote className="mx-auto size-8 text-sage/70" />
          <p className="mx-auto mt-5 max-w-3xl font-display text-2xl font-medium leading-snug sm:text-3xl lg:text-[2.35rem]">
            “We make paper goods for the in-between moments — the first page, the
            last list, the five quiet minutes before the day begins.”
          </p>
          <p className="mt-6 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-sage/80">
            The PaperNest studio · Kathmandu
          </p>
          <div className="mt-7">
            <LinkButton to="/shop" variant="secondary" size="md">
              Find your next ritual
            </LinkButton>
          </div>
        </Reveal>
      </section>

      {/* Testimonials */}
      <section className="container-pn pt-16 lg:pt-24">
        <Reveal className="text-center">
          <p className="eyebrow">Kind words</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
            From desks like yours
          </h2>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <Reveal key={testimonial.name} delay={index * 80}>
              <figure className="surface-card flex h-full flex-col p-6">
                <div className="flex gap-0.5 text-clay">
                  {Array.from({ length: 5 }).map((_, starIndex) => (
                    <Star key={starIndex} className="size-3.5 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink-soft">
                  “{testimonial.quote}”
                </blockquote>
                <figcaption className="mt-5 border-t border-ink/10 pt-4">
                  <p className="text-sm font-semibold text-ink">{testimonial.name}</p>
                  <p className="text-xs text-ink-soft">
                    {testimonial.place} · {testimonial.detail}
                  </p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Help */}
      <section id="help" className="container-pn scroll-mt-28 pt-16 lg:pt-24">
        <Reveal className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Truck,
              title: 'Shipping, simply',
              text: 'Free over $75. Orders leave the studio within 24 hours on weekdays, and arrive in 3–5 working days.',
            },
            {
              icon: Undo2,
              title: '30-day returns',
              text: 'If a piece is not right for your desk, send it back unused within 30 days. We will make it right.',
            },
            {
              icon: Package,
              title: 'Packed with care',
              text: 'Recycled mailers, paper tape, and a hand-written note. No plastic, no excess, no filler.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-ink/10 bg-white/55 p-6"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-sage-light text-forest">
                <item.icon className="size-4" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-ink">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                {item.text}
              </p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* Newsletter / closing */}
      <section className="container-pn pt-16 lg:pt-24">
        <Reveal className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-sage/80 bg-sage-light/70 p-8 sm:p-10 lg:grid-cols-2 lg:p-14">
          <div>
            <p className="eyebrow">Stay a while</p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              The PaperNest letter
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
              New arrivals, studio notes, and small rituals for a slower day.
              Twice a month, never more.
            </p>
          </div>
          <div className="lg:pl-6">
            <NewsletterForm />
            <p className="mt-4 flex items-center gap-1.5 text-[0.68rem] text-ink-soft">
              <Sparkles className="size-3.5 text-clay" />
              Join 2,400+ readers who like their inbox quiet.
            </p>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
