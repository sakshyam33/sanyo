import api from '../lib/api'
import type { Cart } from '../types'

export const cartService = {
  async get() {
    const { data } = await api.get<Cart>('/cart/')
    return data
  },
  async add(productId: number, quantity: number) {
    const { data } = await api.post<Cart>('/cart/items/', {
      product_id: productId,
      quantity,
    })
    return data
  },
  async update(itemId: number, quantity: number) {
    const { data } = await api.patch<Cart>(`/cart/items/${itemId}/`, { quantity })
    return data
  },
  async remove(itemId: number) {
    const { data } = await api.delete<Cart>(`/cart/items/${itemId}/`)
    return data
  },
  async clear() {
    const { data } = await api.delete<Cart>('/cart/')
    return data
  },
  async merge(guestToken: string) {
    const { data } = await api.post<Cart>('/cart/merge/', { guest_token: guestToken })
    return data
  },
}
