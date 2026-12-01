import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { cn } from '../lib/utils'

export function ProductImage({
  src,
  alt,
  className,
  imageClassName,
  eager = false,
}: {
  src: string | null | undefined
  alt: string
  className?: string
  imageClassName?: string
  eager?: boolean
}) {
  const [failed, setFailed] = useState(false)
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-paper-deep',
        className,
      )}
    >
      {!src || failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_30%_20%,rgba(220,230,215,0.9),transparent_55%),linear-gradient(135deg,#f5efe4,#e6d9c4)] text-forest/40">
          <ImageOff className="size-7" />
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.18em]">
            PaperNest
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className={cn(
            'h-full w-full object-cover transition-transform duration-700 ease-out',
            imageClassName,
          )}
        />
      )}
    </div>
  )
}
