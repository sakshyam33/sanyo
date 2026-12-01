import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../contexts/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { getErrorMessage } from '../lib/utils'
import { AuthShell } from '../components/AuthShell'
import { Button, Field, PageLoader } from '../components/ui'

export function LoginPage() {
  usePageTitle('Sign in')
  const { user, loading: authLoading, login } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const rawNext = searchParams.get('next') ?? ''
  const next =
    rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : ''

  if (authLoading) return <PageLoader label="Opening the studio…" />
  if (user) {
    return <Navigate to={next || (user.is_admin ? '/admin' : '/')} replace />
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const signedIn = await login(email.trim(), password)
      toast.success(`Welcome back, ${signedIn.full_name.split(' ')[0]}.`)
      navigate(next || (signedIn.is_admin ? '/admin' : '/'), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const fill = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError(null)
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to your nest."
      subtitle="Your wishlist, orders, and saved addresses are waiting where you left them."
      footer={
        <p>
          New to PaperNest?{' '}
          <Link
            to={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold text-forest hover:text-clay-dark"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email address" htmlFor="login-email" required>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="field-input pl-10"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </div>
        </Field>

        <Field label="Password" htmlFor="login-password" required>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="field-input px-10"
              autoComplete="current-password"
              placeholder="Your password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </Field>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Sign in
        </Button>
      </form>

      <div className="mt-6 rounded-2xl border border-dashed border-ink/15 bg-paper/60 p-4">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-soft">
          Demo access
        </p>
        <p className="mt-1 text-[0.7rem] leading-relaxed text-ink-soft">
          Use a seeded account to explore the storefront or the studio dashboard.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => fill('customer@papernest.com', 'Customer@12345')}
            className="rounded-xl border border-ink/15 bg-white/80 px-3 py-2 text-left transition hover:border-forest/40 hover:bg-sage-light/50"
          >
            <span className="block text-xs font-semibold text-ink">Customer</span>
            <span className="mt-0.5 block truncate text-[0.62rem] text-ink-soft">
              customer@papernest.com
            </span>
          </button>
          <button
            type="button"
            onClick={() => fill('admin@papernest.com', 'Admin@12345')}
            className="rounded-xl border border-ink/15 bg-white/80 px-3 py-2 text-left transition hover:border-forest/40 hover:bg-sage-light/50"
          >
            <span className="block text-xs font-semibold text-ink">Studio admin</span>
            <span className="mt-0.5 block truncate text-[0.62rem] text-ink-soft">
              admin@papernest.com
            </span>
          </button>
        </div>
      </div>
    </AuthShell>
  )
}
