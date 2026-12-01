import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { cartService } from '../services/cart'
import type { Cart } from '../types'
import { useAuth } from './AuthContext'

interface CartContextValue {
  cart: Cart | null
  loading: boolean
  error: string | null
  drawerOpen: boolean
  itemCount: number
  addItem: (productId: number, quantity: number) => Promise<Cart>
  updateItem: (itemId: number, quantity: number) => Promise<Cart>
  removeItem: (itemId: number) => Promise<Cart>
  clearCart: () => Promise<Cart>
  refresh: () => Promise<void>
  openDrawer: () => void
  closeDrawer: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [cart, setCart] = useState<Cart | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const fetchCart = useCallback(async () => {
    try {
      const data = await cartService.get()
      setCart(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your cart.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setLoading(true)
    void fetchCart()
  }, [fetchCart, user?.id])

  useEffect(() => {
    const onChanged = () => {
      void fetchCart()
    }
    const onOpen = () => setDrawerOpen(true)
    window.addEventListener('papernest:cart-changed', onChanged)
    window.addEventListener('papernest:cart-open', onOpen)
    return () => {
      window.removeEventListener('papernest:cart-changed', onChanged)
      window.removeEventListener('papernest:cart-open', onOpen)
    }
  }, [fetchCart])

  const addItem = useCallback(async (productId: number, quantity: number) => {
    const data = await cartService.add(productId, quantity)
    setCart(data)
    return data
  }, [])

  const updateItem = useCallback(async (itemId: number, quantity: number) => {
    const data = await cartService.update(itemId, quantity)
    setCart(data)
    return data
  }, [])

  const removeItem = useCallback(async (itemId: number) => {
    const data = await cartService.remove(itemId)
    setCart(data)
    return data
  }, [])

  const clearCart = useCallback(async () => {
    const data = await cartService.clear()
    setCart(data)
    return data
  }, [])

  const refresh = useCallback(async () => {
    await fetchCart()
  }, [fetchCart])

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      loading,
      error,
      drawerOpen,
      itemCount: cart?.item_count ?? 0,
      addItem,
      updateItem,
      removeItem,
      clearCart,
      refresh,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    }),
    [cart, loading, error, drawerOpen, addItem, updateItem, removeItem, clearCart, refresh],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
