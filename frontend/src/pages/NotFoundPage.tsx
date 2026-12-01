import { Link } from 'react-router-dom'
import { Compass, Home } from 'lucide-react'
import { usePageTitle } from '../hooks/usePageTitle'
import { LinkButton } from '../components/ui'
import { LogoMark } from '../components/Logo'

export function NotFoundPage() {
  usePageTitle('Page not found')

  return (
    <div className="container-pn flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
      <LogoMark className="size-14" />
      <p className="mt-6 font-display text-[5rem] font-semibold leading-none text-forest/20">
        404
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
        This page slipped out of the nest.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
        The link may be old, or the page may have been moved. The shelf is still
        full of good paper, though.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <LinkButton to="/" icon={<Home className="size-4" />}>
          Back home
        </LinkButton>
        <LinkButton
          to="/shop"
          variant="outline"
          icon={<Compass className="size-4" />}
        >
          Browse the shop
        </LinkButton>
      </div>
      <p className="mt-8 text-xs text-ink-soft">
        Need a hand?{' '}
        <Link
          to="/#help"
          className="font-semibold text-forest underline-offset-4 hover:underline"
        >
          Visit the help section
        </Link>
        .
      </p>
    </div>
  )
}
