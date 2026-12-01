import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  clearTokens,
  getRefreshToken,
  GUEST_KEY,
  refreshAccessToken,
  setAccessToken,
  storeTokens,
} from '../lib/api'
import { cartService } from '../services/cart'
import { authService, type RegisterPayload } from '../services/auth'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  loading: boolean
  isAdmin: boolean
  login: (email: string, password: string) => Promise<User>
  register: (payload: RegisterPayload) => Promise<User>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  updateUser: (user: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function mergeGuestCart() {
  const guestToken = localStorage.getItem(GUEST_KEY)
  if (!guestToken) return
  try {
    await cartService.merge(guestToken)
    localStorage.removeItem(GUEST_KEY)
  } catch {
    // A failed merge should never block sign-in. The user's cart still loads.
  }
  window.dispatchEvent(new Event('papernest:cart-changed'))
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const boot = async () => {
      if (!getRefreshToken()) {
        setLoading(false)
        return
      }
      const token = await refreshAccessToken()
      if (!token) {
        clearTokens()
        if (active) setLoading(false)
        return
      }
      try {
        const me = await authService.me()
        if (active) setUser(me)
      } catch {
        clearTokens()
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    void boot()
    const onExpired = () => {
      setUser(null)
      setLoading(false)
      clearTokens()
    }
    window.addEventListener('papernest:auth-expired', onExpired)
    return () => {
      active = false
      window.removeEventListener('papernest:auth-expired', onExpired)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const data = await authService.login(email, password)
    storeTokens(data.access, data.refresh)
    setUser(data.user)
    await mergeGuestCart()
    return data.user
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const data = await authService.register(payload)
    storeTokens(data.access, data.refresh)
    setUser(data.user)
    await mergeGuestCart()
    return data.user
  }, [])

  const logout = useCallback(async () => {
    const refresh = getRefreshToken()
    try {
      if (refresh) await authService.logout(refresh)
    } catch {
      // Local logout must still succeed when the token is already invalid.
    }
    clearTokens()
    localStorage.removeItem(GUEST_KEY)
    setAccessToken(null)
    setUser(null)
    window.dispatchEvent(new Event('papernest:cart-changed'))
  }, [])

  const refreshUser = useCallback(async () => {
    const me = await authService.me()
    setUser(me)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin: Boolean(user?.is_admin),
      login,
      register,
      logout,
      refreshUser,
      updateUser: setUser,
    }),
    [user, loading, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
