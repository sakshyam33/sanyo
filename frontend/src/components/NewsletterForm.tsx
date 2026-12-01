import { useState, type FormEvent } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { authService } from '../services/auth'
import { cn, getErrorMessage } from '../lib/utils'

export function NewsletterForm({
  variant = 'light',
  className,
}: {
  variant?: 'light' | 'dark'
  className?: string
}) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    try {
      await authService.subscribeNewsletter(email.trim())
      setDone(true)
      setEmail('')
      toast.success('Welcome to the nest', {
        description: 'A quiet letter with new arrivals, twice a month.',
      })
    } catch (error) {
      toast.error('Subscription failed', { description: getErrorMessage(error) })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className={cn('w-full', className)}>
      <div
        className={cn(
          'flex items-center gap-2 rounded-full border p-1.5 pl-4 transition focus-within:ring-4',
          variant === 'dark'
            ? 'border-cream/20 bg-cream/10 focus-within:ring-sage/20'
            : 'border-ink/15 bg-white/80 focus-within:ring-sage/60',
        )}
      >
        <Mail
          className={cn(
            'size-4 shrink-0',
            variant === 'dark' ? 'text-cream/60' : 'text-ink-soft',
          )}
        />
        <input
          type="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setDone(false)
          }}
          placeholder="Your email address"
          aria-label="Email address"
          className={cn(
            'min-w-0 flex-1 bg-transparent py-2 text-sm outline-none',
            variant === 'dark'
              ? 'text-cream placeholder:text-cream/50'
              : 'text-ink placeholder:text-ink-soft/60',
          )}
        />
        <button
          type="submit"
          disabled={loading}
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full transition disabled:opacity-60',
            variant === 'dark'
              ? 'bg-cream text-forest-dark hover:bg-sage'
              : 'bg-forest text-cream hover:bg-forest-dark',
          )}
          aria-label="Subscribe to the newsletter"
        >
          {loading ? (
            <span className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          ) : (
            <ArrowRight className="size-4" />
          )}
        </button>
      </div>
      <p
        className={cn(
          'mt-2 pl-1 text-[0.7rem]',
          variant === 'dark' ? 'text-cream/55' : 'text-ink-soft/80',
        )}
      >
        {done
          ? 'You are on the list — thank you.'
          : 'Twice a month. No noise, only good paper.'}
      </p>
    </form>
  )
}
