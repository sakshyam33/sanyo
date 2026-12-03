import { useEffect } from 'react'

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} · Sanyo`
      : 'Sanyo — Paper goods for slower days'
  }, [title])
}
