import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, Leaf, Sparkles } from 'lucide-react'
import { useCategories } from '../contexts/CategoriesContext'
import { ProductImage } from './ProductImage'
import { LogoMark } from './Logo'

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}) {
  const { categories } = useCategories()
  const image = categories[0]?.image_url ?? categories[1]?.image_url ?? null

  return (
    <div className="container-pn py-8 lg:py-14">
      <div className="grid overflow-hidden rounded-[2rem] border border-ink/10 bg-white/60 shadow-soft lg:grid-cols-[1.05fr_0.95fr]">
        <div className="px-6 py-9 sm:px-10 sm:py-12 lg:px-12">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <LogoMark className="size-9" />
            <span className="font-display text-xl font-semibold text-ink">
              PaperNest
            </span>
          </Link>

          <div className="mt-8">
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{subtitle}</p>
          </div>

          <div className="mt-7">{children}</div>

          <div className="mt-7 border-t border-ink/10 pt-5 text-sm text-ink-soft">
            {footer}
          </div>
        </div>

        <div className="relative hidden min-h-[560px] lg:block">
          <ProductImage
            src={image}
            alt="PaperNest stationery"
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/95 via-forest-dark/35 to-forest-dark/10" />
          <div className="absolute inset-x-0 bottom-0 p-10 text-cream">
            <Sparkles className="size-6 text-sage" />
            <p className="mt-4 max-w-md font-display text-2xl font-medium leading-snug">
              “The things you touch every day should feel considered.”
            </p>
            <p className="mt-3 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-cream/60">
              The PaperNest studio
            </p>
            <ul className="mt-6 space-y-2.5">
              {[
                'Small-batch paper goods',
                'Plastic-free packing',
                'Free shipping over $75',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-xs text-cream/75">
                  <span className="flex size-4 items-center justify-center rounded-full bg-sage/20">
                    <Check className="size-2.5 text-sage" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-8 flex items-center gap-1.5 text-[0.68rem] text-cream/50">
              <Leaf className="size-3.5" />
              Packed by hand in Kathmandu
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
