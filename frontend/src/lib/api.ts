import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

export const REFRESH_KEY = 'papernest_refresh'
export const GUEST_KEY = 'papernest_guest_token'

let accessToken: string | null = null
let refreshPromise: Promise<string | null> | null = null

const api = axios.create({
  baseURL: '/api',
  timeout: 20000,
})

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY)
}

export function storeTokens(access: string, refresh?: string | null) {
  accessToken = access
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
}

export function clearTokens() {
  accessToken = null
  localStorage.removeItem(REFRESH_KEY)
}

export function getGuestToken() {
  let token = localStorage.getItem(GUEST_KEY)
  if (!token) {
    token =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(GUEST_KEY, token)
  }
  return token
}

export function resetGuestToken() {
  localStorage.removeItem(GUEST_KEY)
  return getGuestToken()
}

export async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken()
  if (!refresh) return null
  if (!refreshPromise) {
    refreshPromise = axios
      .post('/api/auth/refresh/', { refresh })
      .then((response) => {
        const access = response.data.access as string
        accessToken = access
        return access
      })
      .catch(() => {
        clearTokens()
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  }
  config.headers.set('X-Cart-Token', getGuestToken())
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined
    const url = original?.url ?? ''
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh')
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthEndpoint &&
      getRefreshToken()
    ) {
      original._retry = true
      const token = await refreshAccessToken()
      if (token) {
        original.headers.set('Authorization', `Bearer ${token}`)
        return api(original)
      }
      window.dispatchEvent(new Event('papernest:auth-expired'))
    }
    return Promise.reject(error)
  },
)

export default api
