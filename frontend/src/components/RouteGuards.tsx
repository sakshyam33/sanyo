import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { PageLoader, LinkButton } from './ui'

export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <PageLoader label="Opening your account…" />
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }
  return <Outlet />
}

export function RequireAdmin() {
  const { user, loading, isAdmin } = useAuth()
  const location = useLocation()
  if (loading) return <PageLoader label="Opening the studio…" />
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <div className="surface-card w-full max-w-md p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-clay-light text-clay-dark">
            <LockKeyhole className="size-6" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold text-ink">
            This area is for the studio team
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Your account does not have administrator access. If you believe this
            is a mistake, contact the PaperNest team.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <LinkButton to="/" variant="primary">
              Back to the shop
            </LinkButton>
            <Link
              to="/account"
              className="inline-flex items-center rounded-full px-4 py-2.5 text-sm font-semibold text-ink-soft hover:text-ink"
            >
              My account
            </Link>
          </div>
        </div>
      </div>
    )
  }
  return <Outlet />
}
