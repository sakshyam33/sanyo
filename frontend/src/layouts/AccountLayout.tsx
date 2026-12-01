import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../contexts/AuthContext'
import { cn, initials } from '../lib/utils'

const accountNav = [
  { to: '/account', label: 'Profile', icon: UserRound, end: true },
  { to: '/account/orders', label: 'Orders', icon: Package, end: false },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart, end: false },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin, end: false },
]

export function AccountLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    toast.success('Signed out', { description: 'See you soon.' })
    navigate('/')
  }

  return (
    <div className="container-pn py-10 lg:py-14">
      <div className="mb-8">
        <p className="eyebrow">Your corner of the nest</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
          Hello, {user?.full_name?.split(' ')[0] || 'friend'}.
        </h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside>
          <div className="surface-card p-5">
            <div className="flex items-center gap-3 border-b border-ink/10 pb-4">
              <span className="flex size-12 items-center justify-center rounded-full bg-sage font-display text-base font-bold text-forest">
                {initials(user?.full_name || user?.email || 'PN')}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {user?.full_name || 'PaperNest friend'}
                </p>
                <p className="truncate text-xs text-ink-soft">{user?.email}</p>
              </div>
            </div>

            <nav className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
              {accountNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                      isActive
                        ? 'bg-sage-light text-forest'
                        : 'text-ink-soft hover:bg-paper hover:text-ink',
                    )
                  }
                >
                  <item.icon className="size-4" />
                  {item.label}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-paper hover:text-red-700"
              >
                <LogOut className="size-4" />
                Sign out
              </button>
            </nav>
          </div>

          <div className="mt-4 hidden rounded-2xl border border-sage/70 bg-sage-light/50 p-4 lg:block">
            <p className="text-xs font-semibold text-forest">A small note</p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
              Orders are packed on weekdays and usually leave the studio within
              24 hours. Questions? Write to hello@papernest.com.
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
