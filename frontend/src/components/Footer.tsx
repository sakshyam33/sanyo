import { Link } from 'react-router-dom'
import { ArrowUpRight, Mail, ShieldCheck, Truck } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useCategories } from '../contexts/CategoriesContext'
import { Logo } from './Logo'
import { NewsletterForm } from './NewsletterForm'

const shopLinks = [
  { label: 'Shop all', to: '/shop' },
  { label: 'New arrivals', to: '/shop?sort=newest' },
  { label: 'Bestsellers', to: '/shop?sort=popular' },
  { label: 'Collections', to: '/categories' },
]

const helpLinks = [
  { label: 'Shipping & returns', to: '/#help' },
  { label: 'Our story', to: '/#story' },
  { label: 'Care guide', to: '/#help' },
  { label: 'Contact the studio', to: 'mailto:hello@papernest.com' },
]

export function Footer() {
  const { categories } = useCategories()
  const { user } = useAuth()

  return (
    <footer className="mt-20 bg-forest-dark text-cream">
      <div className="container-pn">
        <div className="grid gap-10 border-b border-cream/10 py-14 lg:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_0.9fr]">
          <div className="max-w-sm">
            <Logo tone="light" />
            <p className="mt-5 text-sm leading-relaxed text-cream/65">
              Paper goods for slower days. Made in small batches, chosen for the
              way they feel in your hands, and packed without plastic.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/15 px-3 py-1.5 text-[0.68rem] font-medium text-cream/70">
                <Truck className="size-3.5" /> Free over $75
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/15 px-3 py-1.5 text-[0.68rem] font-medium text-cream/70">
                <ShieldCheck className="size-3.5" /> Secure checkout
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-cream/45">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5">
              {shopLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-sm text-cream/70 transition hover:text-cream"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-cream/45">
              Collections
            </h3>
            <ul className="mt-4 space-y-2.5">
              {categories.slice(0, 5).map((category) => (
                <li key={category.id}>
                  <Link
                    to={`/shop?category=${category.slug}`}
                    className="text-sm text-cream/70 transition hover:text-cream"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-cream/45">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link
                  to={user ? '/account' : '/login'}
                  className="text-sm text-cream/70 transition hover:text-cream"
                >
                  {user ? 'My profile' : 'Sign in'}
                </Link>
              </li>
              <li>
                <Link
                  to={user ? '/account/orders' : '/login?next=/account/orders'}
                  className="text-sm text-cream/70 transition hover:text-cream"
                >
                  Order history
                </Link>
              </li>
              <li>
                <Link
                  to={user ? '/account/addresses' : '/login?next=/account/addresses'}
                  className="text-sm text-cream/70 transition hover:text-cream"
                >
                  Addresses
                </Link>
              </li>
              <li>
                <Link
                  to={user ? '/account/wishlist' : '/login?next=/account/wishlist'}
                  className="text-sm text-cream/70 transition hover:text-cream"
                >
                  Wishlist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-cream/45">
              Good to know
            </h3>
            <ul className="mt-4 space-y-2.5">
              {helpLinks.map((link) =>
                link.to.startsWith('mailto') ? (
                  <li key={link.label}>
                    <a
                      href={link.to}
                      className="inline-flex items-center gap-1 text-sm text-cream/70 transition hover:text-cream"
                    >
                      {link.label}
                      <ArrowUpRight className="size-3" />
                    </a>
                  </li>
                ) : (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-cream/70 transition hover:text-cream"
                    >
                      {link.label}
                    </Link>
                  </li>
                ),
              )}
            </ul>
            <a
              href="mailto:hello@papernest.com"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-cream/80 hover:text-cream"
            >
              <Mail className="size-4" />
              hello@papernest.com
            </a>
          </div>
        </div>

        <div className="grid gap-8 border-b border-cream/10 py-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="eyebrow text-sage">The PaperNest letter</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-cream">
              A quiet note, twice a month.
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-cream/60">
              New arrivals, studio notes, and small rituals for a slower day.
              No noise, and you can leave any time.
            </p>
          </div>
          <NewsletterForm variant="dark" className="md:justify-self-end" />
        </div>

        <div className="flex flex-col gap-4 py-7 text-[0.72rem] text-cream/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PaperNest Studio. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-cream/15 px-2 py-0.5">Visa</span>
            <span className="rounded border border-cream/15 px-2 py-0.5">Mastercard</span>
            <span className="rounded border border-cream/15 px-2 py-0.5">Cash on delivery</span>
            <span className="ml-1 text-cream/30">·</span>
            <span>Demo store — payments are simulated.</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
