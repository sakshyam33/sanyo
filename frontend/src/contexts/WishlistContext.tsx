import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { wishlistService } from '../services/wishlist'
import type { WishlistItem } from '../types'
import { useAuth } from './AuthContext'

interface WishlistContextValue {
  items: WishlistItem[]
  loading: boolean
  isWishlisted: (productId: number) => boolean
  toggle: (productId: number) => Promise<boolean>
  remove: (productId: number) => Promise<void>
  refresh: () => Promise<void>
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [items, setItems] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([])
      return
    }
    setLoading(true)
    try {
      const data = await wishlistService.list()
      setItems(data.results)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const isWishlisted = useCallback(
    (productId: number) => items.some((item) => item.product.id === productId),
    [items],
  )

  const toggle = useCallback(
    async (productId: number) => {
      if (!user) {
        throw new Error('Sign in to save favourites to your wishlist.')
      }
      const existing = items.find((item) => item.product.id === productId)
      if (existing) {
        await wishlistService.remove(productId)
        setItems((current) => current.filter((item) => item.product.id !== productId))
        return false
      }
      const created = await wishlistService.add(productId)
      setItems((current) => [created, ...current])
      return true
    },
    [items, user],
  )

  const remove = useCallback(async (productId: number) => {
    await wishlistService.remove(productId)
    setItems((current) => current.filter((item) => item.product.id !== productId))
  }, [])

  const value = useMemo(
    () => ({ items, loading, isWishlisted, toggle, remove, refresh }),
    [items, loading, isWishlisted, toggle, remove, refresh],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) throw new Error('useWishlist must be used inside WishlistProvider')
  return context
}
