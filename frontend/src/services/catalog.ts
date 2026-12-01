import api from '../lib/api'
import type { Category, Paginated, Product } from '../types'

export type ProductQuery = Record<string, string | number | boolean | undefined>

export const catalogService = {
  async products(params: ProductQuery = {}) {
    const { data } = await api.get<Paginated<Product>>('/products/', { params })
    return data
  },
  async product(slug: string) {
    const { data } = await api.get<Product>(`/products/${slug}/`)
    return data
  },
  async categories() {
    const { data } = await api.get<Category[]>('/categories/')
    return data
  },
  async category(slug: string) {
    const { data } = await api.get<Category>(`/categories/${slug}/`)
    return data
  },
}
