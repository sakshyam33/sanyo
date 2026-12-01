import { Link } from 'react-router-dom'
import { cn } from '../lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-label="PaperNest mark"
      className={cn('size-10', className)}
    >
      <rect width="40" height="40" rx="13" fill="#2f5548" />
      <path
        d="M10.5 24.5c0 4.6 4.2 7.5 9.5 7.5s9.5-2.9 9.5-7.5"
        fill="none"
        stroke="#fbf8f1"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M14 23.6c1.9-3.5 10.1-3.5 12 0"
        fill="none"
        stroke="#b97a56"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M20.2 13.2c.2 3.6-2.1 6.2-5.8 6.6-.3-3.6 2.1-6.2 5.8-6.6Z"
        fill="#dce6d7"
      />
      <path
        d="M21 16.8c2.9-.2 5.1 1.6 5.4 4.5-2.9.2-5.1-1.6-5.4-4.5Z"
        fill="#e8c9c3"
      />
    </svg>
  )
}

export function Logo({
  className,
  compact = false,
  tone = 'dark',
}: {
  className?: string
  compact?: boolean
  tone?: 'dark' | 'light'
}) {
  return (
    <Link
      to="/"
      className={cn('group flex items-center gap-2.5', className)}
      aria-label="PaperNest home"
    >
      <LogoMark className="transition-transform duration-500 group-hover:-rotate-3" />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display text-[1.3rem] font-semibold tracking-tight',
            tone === 'light' ? 'text-cream' : 'text-ink',
          )}
        >
          PaperNest
        </span>
        {!compact && (
          <span
            className={cn(
              'mt-1 hidden text-[0.55rem] font-semibold uppercase tracking-[0.24em] sm:block',
              tone === 'light' ? 'text-cream/55' : 'text-ink-soft/80',
            )}
          >
            Paper goods for slower days
          </span>
        )}
      </span>
    </Link>
  )
}
