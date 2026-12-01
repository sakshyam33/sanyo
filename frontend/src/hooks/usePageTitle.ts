import { useEffect } from 'react'

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} · PaperNest`
      : 'PaperNest — Paper goods for slower days'
  }, [title])
}
