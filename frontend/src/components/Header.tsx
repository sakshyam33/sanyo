import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { useCategories } from '../contexts/CategoriesContext'
import { useWishlist } from '../contexts/WishlistContext'
import { cn, initials } from '../lib/utils'
import { Drawer } from './ui'
import { Logo } from './Logo'

const navItems = [
  { label: 'Shop all', to: '/shop' },
  { label: 'New arrivals', to: '/shop?sort=newest' },
  { label: 'Collections', to: '/categories' },
]

export function Header() {
  const { user, isAdmin, logout } = useAuth()
  const { itemCount, openDrawer } = useCart()
  const { items: wishlistItems } = useWishlist()
  const { categories } = useCategories()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [search, setSearch] = useState('')
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.search])

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    const term = search.trim()
    navigate(term ? `/shop?search=${encodeURIComponent(term)}` : '/shop')
    setSearch('')
    setMobileOpen(false)
  }

  const handleLogout = async () => {
    await logout()
    setMobileOpen(false)
    toast.success('Signed out', { description: 'See you soon.' })
    navigate('/')
  }

  return (
    <>
      <div className="bg-forest-dark text-cream">
        <div className="container-pn flex items-center justify-center gap-2 py-2 text-center text-[0.68rem] font-medium tracking-wide sm:text-[0.72rem]">
          <Sparkles className="size-3.5 shrink-0 text-sage" />
          <span className="sm:hidden">Free shipping over $75</span>
          <span className="hidden sm:inline">
            Complimentary shipping over $75
          </span>
          <span className="hidden text-cream/40 sm:inline">·</span>
          <span className="hidden sm:inline">Plastic-free packaging</span>
          <span className="hidden text-cream/40 md:inline">·</span>
          <span className="hidden md:inline">Small-batch, always</span>
        </div>
      </div>

      <header
        className={cn(
          'sticky top-0 z-50 border-b bg-cream/85 backdrop-blur-xl transition-shadow duration-300',
          scrolled ? 'border-ink/10 shadow-[0_12px_30px_-24px_rgba(34,51,43,0.5)]' : 'border-transparent',
        )}
      >
        <div className="container-pn flex h-[72px] items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="-ml-1 flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-paper lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </button>
            <Logo />
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/shop'}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3.5 py-2 text-sm font-medium transition hover:bg-paper hover:text-ink',
                    isActive && item.to === location.pathname + location.search
                      ? 'text-forest'
                      : 'text-ink-soft',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="group relative">
              <Link
                to="/categories"
                className="flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium text-ink-soft transition hover:bg-paper hover:text-ink"
              >
                Browse
                <ChevronDown className="size-3.5 transition-transform group-hover:rotate-180" />
              </Link>
              <div className="invisible absolute left-1/2 top-full z-50 w-[460px] -translate-x-1/2 pt-3 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div className="surface-card grid grid-cols-2 gap-1 p-3">
                  {categories.map((category) => (
                    <Link
                      key={category.id}
                      to={`/shop?category=${category.slug}`}
                      className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-ink-soft transition hover:bg-sage-light hover:text-forest"
                    >
                      <span className="font-medium">{category.name}</span>
                      <span className="text-[0.68rem] text-ink-soft/60">
                        {category.product_count}
                      </span>
                    </Link>
                  ))}
                  <Link
                    to="/categories"
                    className="col-span-2 mt-1 rounded-xl bg-paper px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.14em] text-forest transition hover:bg-sage-light"
                  >
                    View all collections
                  </Link>
                </div>
              </div>
            </div>
            <Link
              to="/#story"
              className="rounded-full px-3.5 py-2 text-sm font-medium text-ink-soft transition hover:bg-paper hover:text-ink"
            >
              Our story
            </Link>
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-1">
            <form
              onSubmit={submitSearch}
              className="mr-2 hidden items-center rounded-full border border-ink/10 bg-white/60 pl-3.5 transition focus-within:border-forest/40 focus-within:ring-4 focus-within:ring-sage/50 xl:flex"
            >
              <Search className="size-4 text-ink-soft" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search paper goods"
                aria-label="Search products"
                className="w-40 bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-ink-soft/60"
              />
            </form>

            {isAdmin && (
              <Link
                to="/admin"
                className="mr-1 hidden items-center gap-1.5 rounded-full border border-forest/20 bg-sage-light px-3 py-1.5 text-xs font-semibold text-forest transition hover:bg-sage sm:flex"
              >
                <LayoutDashboard className="size-3.5" />
                Studio
              </Link>
            )}

            <Link
              to={user ? '/account/wishlist' : '/login?next=/account/wishlist'}
              className="relative flex size-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink"
              aria-label="Wishlist"
            >
              <Heart className="size-[19px]" />
              {wishlistItems.length > 0 && (
                <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-clay text-[0.58rem] font-bold text-white">
                  {wishlistItems.length > 9 ? '9+' : wishlistItems.length}
                </span>
              )}
            </Link>

            <Link
              to={user ? '/account' : '/login'}
              className="flex size-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink"
              aria-label={user ? 'My account' : 'Sign in'}
            >
              {user ? (
                <span className="flex size-7 items-center justify-center rounded-full bg-sage text-[0.65rem] font-bold text-forest">
                  {initials(user.full_name || user.email)}
                </span>
              ) : (
                <UserRound className="size-[19px]" />
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="relative ml-0.5 flex h-10 items-center gap-2 rounded-full bg-forest px-3.5 text-cream transition hover:bg-forest-dark"
              aria-label={`Open bag with ${itemCount} items`}
            >
              <ShoppingBag className="size-[18px]" />
              <span className="hidden text-xs font-semibold sm:inline">Bag</span>
              <span className="flex size-5 items-center justify-center rounded-full bg-cream/20 text-[0.62rem] font-bold">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="Menu"
        side="left"
        width="max-w-sm"
      >
        <form onSubmit={submitSearch} className="mb-6 flex items-center rounded-full border border-ink/15 bg-white px-3.5">
          <Search className="size-4 text-ink-soft" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search paper goods"
            aria-label="Search products"
            className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none placeholder:text-ink-soft/60"
          />
        </form>

        <nav className="space-y-1" aria-label="Mobile navigation">
          {[
            { label: 'Shop all', to: '/shop' },
            { label: 'New arrivals', to: '/shop?sort=newest' },
            { label: 'Collections', to: '/categories' },
            { label: 'Our story', to: '/#story' },
            { label: 'Wishlist', to: user ? '/account/wishlist' : '/login?next=/account/wishlist' },
            { label: 'My account', to: user ? '/account' : '/login' },
          ].map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-[0.95rem] font-medium text-ink transition hover:bg-paper"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-6 border-t border-ink/10 pt-5">
          <p className="mb-2 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-ink-soft">
            Collections
          </p>
          <div className="grid grid-cols-2 gap-1">
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/shop?category=${category.slug}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-ink-soft transition hover:bg-sage-light hover:text-forest"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-2 border-t border-ink/10 pt-5">
          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl bg-sage-light px-3 py-2.5 text-sm font-semibold text-forest"
            >
              <LayoutDashboard className="size-4" />
              Studio dashboard
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-paper hover:text-ink"
            >
              <LogOut className="size-4" />
              Sign out
            </button>
          ) : (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-forest"
            >
              <UserRound className="size-4" />
              Sign in to your account
            </Link>
          )}
        </div>
      </Drawer>
    </>
  )
}
