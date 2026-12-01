import api from '../lib/api'
import type { WishlistItem } from '../types'

export const wishlistService = {
  async list() {
    const { data } = await api.get<{ count: number; results: WishlistItem[] }>(
      '/wishlist/',
    )
    return data
  },
  async add(productId: number) {
    const { data } = await api.post<WishlistItem>('/wishlist/', {
      product_id: productId,
    })
    return data
  },
  async remove(productId: number) {
    await api.delete(`/wishlist/${productId}/`)
  },
}
