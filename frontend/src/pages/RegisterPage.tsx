import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, Phone, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../contexts/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { getErrorMessage } from '../lib/utils'
import { AuthShell } from '../components/AuthShell'
import { Button, Field, PageLoader } from '../components/ui'

export function RegisterPage() {
  usePageTitle('Create an account')
  const { user, loading: authLoading, register } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [newsletter, setNewsletter] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const rawNext = searchParams.get('next') ?? ''
  const next =
    rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : ''

  if (authLoading) return <PageLoader label="Opening the studio…" />
  if (user) return <Navigate to={next || '/'} replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('Choose a password with at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      const created = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        password_confirm: confirm,
        newsletter_opt_in: newsletter,
      })
      toast.success(`Welcome to the nest, ${created.full_name.split(' ')[0]}.`)
      navigate(next || '/', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="A fresh page"
      title="Create your account."
      subtitle="Save the pieces you love, keep your addresses close, and follow every order from studio to doorstep."
      footer={
        <p>
          Already have an account?{' '}
          <Link
            to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold text-forest hover:text-clay-dark"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Full name"
            htmlFor="register-name"
            required
            className="sm:col-span-2"
          >
            <div className="relative">
              <UserRound className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="register-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="field-input pl-10"
                autoComplete="name"
                placeholder="Your name"
                required
              />
            </div>
          </Field>
          <Field
            label="Email address"
            htmlFor="register-email"
            required
            className="sm:col-span-2"
          >
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="register-email"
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
          <Field
            label="Phone (optional)"
            htmlFor="register-phone"
            className="sm:col-span-2"
          >
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="register-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="field-input pl-10"
                autoComplete="tel"
                placeholder="+977 98…"
              />
            </div>
          </Field>
          <Field label="Password" htmlFor="register-password" required>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="field-input px-10"
                autoComplete="new-password"
                placeholder="At least 8 characters"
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
          <Field label="Confirm password" htmlFor="register-confirm" required>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="register-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="field-input pl-10"
                autoComplete="new-password"
                placeholder="Repeat password"
                required
              />
            </div>
          </Field>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ink/10 bg-paper/50 px-3.5 py-3">
          <input
            type="checkbox"
            checked={newsletter}
            onChange={(event) => setNewsletter(event.target.checked)}
            className="mt-0.5 size-4 accent-forest"
          />
          <span className="text-xs leading-relaxed text-ink-soft">
            Send me the PaperNest letter — new arrivals and studio notes, twice a
            month. No noise.
          </span>
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Create account
        </Button>

        <p className="text-center text-[0.65rem] leading-relaxed text-ink-soft">
          This is a demo storefront. Your details stay in this project&apos;s local
          database.
        </p>
      </form>
    </AuthShell>
  )
}
