import {
  useEffect,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  Minus,
  Plus,
  X,
} from 'lucide-react'
import { cn } from '../lib/utils'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'clay'
export type ButtonSize = 'sm' | 'md' | 'lg'

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sage/70 disabled:pointer-events-none disabled:opacity-55'
  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-forest text-cream shadow-[0_10px_24px_-14px_rgba(29,58,48,0.9)] hover:bg-forest-dark active:scale-[0.99]',
    secondary: 'bg-sage text-forest-dark hover:bg-sage/75',
    outline:
      'border border-ink/20 bg-white/70 text-ink hover:border-forest hover:text-forest',
    ghost: 'text-ink-soft hover:bg-paper hover:text-ink',
    danger: 'bg-red-700 text-white hover:bg-red-800',
    clay: 'bg-clay text-white hover:bg-clay-dark',
  }
  const sizes: Record<ButtonSize, string> = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-7 py-3.5 text-sm',
  }
  return cn(base, variants[variant], sizes[size], className)
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}

interface LinkButtonProps {
  to: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
  icon?: ReactNode
  state?: unknown
  onClick?: () => void
}

export function LinkButton({
  to,
  variant = 'primary',
  size = 'md',
  className,
  children,
  icon,
  state,
  onClick,
}: LinkButtonProps) {
  return (
    <Link
      to={to}
      state={state}
      onClick={onClick}
      className={buttonClasses(variant, size, className)}
    >
      {icon}
      {children}
    </Link>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center justify-center', className)}>
      <Loader2 className="size-5 animate-spin text-forest" />
      <span className="sr-only">Loading</span>
    </span>
  )
}

export function PageLoader({ label = 'Preparing your page…' }: { label?: string }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-ink-soft">
      <Spinner />
      <p className="text-sm">{label}</p>
    </div>
  )
}

export type BadgeTone =
  | 'sage'
  | 'amber'
  | 'red'
  | 'sky'
  | 'violet'
  | 'clay'
  | 'neutral'

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  className,
}: {
  children: ReactNode
  tone?: BadgeTone
  dot?: boolean
  className?: string
}) {
  const tones: Record<BadgeTone, string> = {
    sage: 'border-forest/20 bg-sage-light text-forest',
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
    red: 'border-red-200 bg-red-50 text-red-700',
    sky: 'border-sky-200 bg-sky-50 text-sky-800',
    violet: 'border-violet-200 bg-violet-50 text-violet-800',
    clay: 'border-clay/25 bg-clay-light text-clay-dark',
    neutral: 'border-ink/10 bg-paper text-ink-soft',
  }
  const dots: Record<BadgeTone, string> = {
    sage: 'bg-forest',
    amber: 'bg-amber-500',
    red: 'bg-red-500',
    sky: 'bg-sky-500',
    violet: 'bg-violet-500',
    clay: 'bg-clay',
    neutral: 'bg-ink-soft',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.08em]',
        tones[tone],
        className,
      )}
    >
      {dot && <span className={cn('size-1.5 rounded-full', dots[tone])} />}
      {children}
    </span>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink/15 bg-white/50 px-6 py-16 text-center',
        className,
      )}
    >
      <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-sage-light text-forest">
        {icon ?? <Inbox className="size-6" />}
      </span>
      <h3 className="text-xl font-semibold text-ink">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-0.5 text-clay-dark">*</span>}
      </label>
      {children}
      {error ? (
        <p className="field-error">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-soft">{hint}</p>
      ) : null}
    </div>
  )
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  size = 'md',
  disabled = false,
  label = 'Quantity',
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  size?: 'sm' | 'md'
  disabled?: boolean
  label?: string
}) {
  const button =
    'flex items-center justify-center text-ink-soft transition hover:bg-paper hover:text-forest disabled:cursor-not-allowed disabled:opacity-40'
  const dimension = size === 'sm' ? 'size-8' : 'size-10'
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border border-ink/15 bg-white',
        disabled && 'opacity-60',
      )}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={cn(button, dimension, 'rounded-l-full')}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="size-3.5" />
      </button>
      <span
        className={cn(
          'min-w-8 text-center font-semibold tabular-nums text-ink',
          size === 'sm' ? 'text-xs' : 'text-sm',
        )}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        className={cn(button, dimension, 'rounded-r-full')}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
}) {
  if (totalPages <= 1) return null
  const pages: Array<number | '…'> = []
  const push = (value: number | '…') => {
    if (pages[pages.length - 1] !== value) pages.push(value)
  }
  for (let current = 1; current <= totalPages; current += 1) {
    if (
      current === 1 ||
      current === totalPages ||
      Math.abs(current - page) <= 1
    ) {
      push(current)
    } else if (Math.abs(current - page) === 2) {
      push('…')
    }
  }
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        type="button"
        className="flex size-9 items-center justify-center rounded-full border border-ink/15 text-ink-soft transition hover:border-forest hover:text-forest disabled:opacity-40"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="size-4" />
      </button>
      {pages.map((entry, index) =>
        entry === '…' ? (
          <span key={`gap-${index}`} className="px-1 text-sm text-ink-soft">
            …
          </span>
        ) : (
          <button
            key={entry}
            type="button"
            onClick={() => onChange(entry)}
            aria-current={entry === page ? 'page' : undefined}
            className={cn(
              'size-9 rounded-full text-sm font-semibold transition',
              entry === page
                ? 'bg-forest text-cream shadow-sm'
                : 'text-ink-soft hover:bg-paper hover:text-ink',
            )}
          >
            {entry}
          </button>
        ),
      )}
      <button
        type="button"
        className="flex size-9 items-center justify-center rounded-full border border-ink/15 text-ink-soft transition hover:border-forest hover:text-forest disabled:opacity-40"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  )
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null
  const widths = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'animate-rise relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-ink/10 bg-cream shadow-soft sm:rounded-3xl',
          widths[size],
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-ink/10 bg-white/60 px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-ink">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-ink-soft">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="admin-scrollbar flex-1 overflow-y-auto px-6 py-5">
          {children}
        </div>
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-ink/10 bg-white/60 px-6 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = 'right',
  width = 'max-w-md',
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  side?: 'left' | 'right'
  width?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <button
        type="button"
        aria-label="Close panel"
        className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside
        className={cn(
          'absolute inset-y-0 flex w-full flex-col bg-cream shadow-soft',
          width,
          side === 'right' ? 'right-0' : 'left-0',
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          animation: `slide-${side} 0.35s cubic-bezier(0.22, 1, 0.36, 1) both`,
        }}
      >
        <header className="flex items-center justify-between border-b border-ink/10 bg-white/60 px-5 py-4">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-ink"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="admin-scrollbar flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <footer className="border-t border-ink/10 bg-white/70 px-5 py-4">
            {footer}
          </footer>
        )}
      </aside>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  loading = false,
  destructive = true,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  loading?: boolean
  destructive?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Keep it
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-clay-light text-clay-dark">
          <AlertTriangle className="size-5" />
        </span>
        <p className="pt-1 text-sm leading-relaxed text-ink-soft">{description}</p>
      </div>
    </Modal>
  )
}

export function CheckLine({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm text-ink-soft">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-sage text-forest">
        <Check className="size-3" />
      </span>
      {children}
    </li>
  )
}
