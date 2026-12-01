import { useState } from 'react'
import {
  Boxes,
  ChartLine,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Tags,
  Users,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '../contexts/AuthContext'
import { cn, initials } from '../lib/utils'
import { Drawer } from '../components/ui'
import { LogoMark } from '../components/Logo'

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/sales', label: 'Sales', icon: ChartLine },
  { to: '/admin/customers', label: 'Customers', icon: Users },
]

const pageTitles: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/products': 'Products',
  '/admin/categories': 'Categories',
  '/admin/orders': 'Orders',
  '/admin/inventory': 'Inventory',
  '/admin/sales': 'Sales analytics',
  '/admin/customers': 'Customers',
}

function AdminNav({
  dark,
  onNavigate,
}: {
  dark: boolean
  onNavigate?: () => void
}) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    toast.success('Signed out of the studio')
    navigate('/')
  }

  return (
    <div className="flex h-full flex-col">
      <div className={cn('px-5 pb-5 pt-6', dark ? 'text-cream' : 'text-ink')}>
        <Link
          to="/admin"
          onClick={onNavigate}
          className="flex items-center gap-2.5"
          aria-label="PaperNest studio dashboard"
        >
          <LogoMark className="size-9" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-semibold">PaperNest</span>
            <span
              className={cn(
                'mt-1 text-[0.52rem] font-bold uppercase tracking-[0.24em]',
                dark ? 'text-cream/45' : 'text-ink-soft/70',
              )}
            >
              Studio dashboard
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive
                  ? dark
                    ? 'bg-cream/10 text-cream shadow-inner'
                    : 'bg-sage-light text-forest'
                  : dark
                    ? 'text-cream/60 hover:bg-cream/5 hover:text-cream'
                    : 'text-ink-soft hover:bg-paper hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    'size-[18px]',
                    isActive && dark ? 'text-sage' : undefined,
                  )}
                />
                {item.label}
                {isActive && (
                  <span
                    className={cn(
                      'ml-auto size-1.5 rounded-full',
                      dark ? 'bg-sage' : 'bg-forest',
                    )}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className={cn('mx-3 mb-3 rounded-xl border p-3', dark ? 'border-cream/10 bg-cream/5' : 'border-ink/10 bg-paper/60')}>
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              'flex size-9 items-center justify-center rounded-full text-[0.65rem] font-bold',
              dark ? 'bg-sage text-forest' : 'bg-forest text-cream',
            )}
          >
            {initials(user?.full_name || user?.email || 'PN')}
          </span>
          <div className="min-w-0">
            <p
              className={cn(
                'truncate text-xs font-semibold',
                dark ? 'text-cream' : 'text-ink',
              )}
            >
              {user?.full_name || 'Studio admin'}
            </p>
            <p
              className={cn(
                'truncate text-[0.62rem]',
                dark ? 'text-cream/50' : 'text-ink-soft',
              )}
            >
              {user?.email}
            </p>
          </div>
        </div>
      </div>

      <div className={cn('space-y-1 border-t px-3 py-3', dark ? 'border-cream/10' : 'border-ink/10')}>
        <Link
          to="/"
          onClick={onNavigate}
          className={cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
            dark
              ? 'text-cream/60 hover:bg-cream/5 hover:text-cream'
              : 'text-ink-soft hover:bg-paper hover:text-ink',
          )}
        >
          <ShoppingBag className="size-[18px]" />
          View storefront
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
            dark
              ? 'text-cream/60 hover:bg-cream/5 hover:text-cream'
              : 'text-ink-soft hover:bg-paper hover:text-red-700',
          )}
        >
          <LogOut className="size-[18px]" />
          Sign out
        </button>
      </div>
    </div>
  )
}

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()

  const title =
    pageTitles[location.pathname] ??
    (location.pathname.startsWith('/admin/orders/')
      ? 'Order details'
      : 'Studio')

  return (
    <div className="min-h-screen bg-[#f7f3ea]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col bg-forest-dark lg:flex">
        <AdminNav dark />
      </aside>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="Studio menu"
        side="left"
        width="max-w-[280px]"
      >
        <div className="-mx-5 -my-5">
          <AdminNav dark={false} onNavigate={() => setMobileOpen(false)} />
        </div>
      </Drawer>

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 border-b border-ink/10 bg-[#f7f3ea]/90 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="flex size-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink lg:hidden"
                aria-label="Open studio menu"
              >
                <Menu className="size-5" />
              </button>
              <div>
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-ink-soft/70">
                  PaperNest studio
                </p>
                <h1 className="font-display text-lg font-semibold leading-tight text-ink">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden text-xs text-ink-soft md:block">
                {new Intl.DateTimeFormat('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                }).format(new Date())}
              </span>
              <Link
                to="/"
                className="hidden items-center gap-1.5 rounded-full border border-ink/15 bg-white/70 px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-forest/40 hover:text-forest sm:flex"
              >
                <ShoppingBag className="size-3.5" />
                Storefront
              </Link>
              <span className="flex size-9 items-center justify-center rounded-full bg-sage text-[0.65rem] font-bold text-forest">
                {initials(user?.full_name || user?.email || 'PN')}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>

        <footer className="px-4 pb-6 text-center text-[0.65rem] text-ink-soft/60 sm:px-6 lg:px-8">
          PaperNest Studio · custom inventory & order dashboard · demo data
        </footer>
      </div>
    </div>
  )
}
