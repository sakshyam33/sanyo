import api from '../lib/api'
import type { Address, User } from '../types'

export interface AuthResponse {
  access: string
  refresh: string
  user: User
}

export interface RegisterPayload {
  full_name: string
  email: string
  phone?: string
  password: string
  password_confirm: string
  newsletter_opt_in?: boolean
}

export interface AddressPayload {
  label: string
  full_name: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  postal_code: string
  country: string
  is_default: boolean
}

export const authService = {
  async login(email: string, password: string) {
    const { data } = await api.post<AuthResponse>('/auth/login/', { email, password })
    return data
  },
  async register(payload: RegisterPayload) {
    const { data } = await api.post<AuthResponse>('/auth/register/', payload)
    return data
  },
  async logout(refresh: string | null) {
    await api.post('/auth/logout/', refresh ? { refresh } : {})
  },
  async me() {
    const { data } = await api.get<User>('/auth/me/')
    return data
  },
  async updateMe(payload: {
    full_name?: string
    phone?: string
    date_of_birth?: string | null
    newsletter_opt_in?: boolean
  }) {
    const { data } = await api.patch<User>('/auth/me/', payload)
    return data
  },
  async changePassword(payload: {
    current_password: string
    new_password: string
    confirm_password: string
  }) {
    const { data } = await api.post<{ detail: string }>('/auth/change-password/', payload)
    return data
  },
  async addresses() {
    const { data } = await api.get<Address[]>('/auth/addresses/')
    return data
  },
  async createAddress(payload: AddressPayload) {
    const { data } = await api.post<Address>('/auth/addresses/', payload)
    return data
  },
  async updateAddress(id: number, payload: Partial<AddressPayload>) {
    const { data } = await api.patch<Address>(`/auth/addresses/${id}/`, payload)
    return data
  },
  async deleteAddress(id: number) {
    await api.delete(`/auth/addresses/${id}/`)
  },
  async subscribeNewsletter(email: string) {
    const { data } = await api.post<{ detail: string }>('/newsletter/', { email })
    return data
  },
}
