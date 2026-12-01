import api from '../lib/api'
import type {
  AdminCustomer,
  AdminOrderSummary,
  AdminProduct,
  Category,
  DashboardData,
  InventoryItem,
  InventorySummary,
  InventoryTransaction,
  Order,
  Paginated,
  ProductStatus,
  SalesAnalytics,
} from '../types'

export type Query = Record<string, string | number | boolean | undefined>

export interface InventoryAdjustment {
  adjustment_type: string
  quantity_change: number
  reason: string
}

export const adminService = {
  async dashboard() {
    const { data } = await api.get<DashboardData>('/admin/dashboard/')
    return data
  },
  async products(params: Query = {}) {
    const { data } = await api.get<Paginated<AdminProduct>>('/admin/products/', {
      params,
    })
    return data
  },
  async product(id: number) {
    const { data } = await api.get<AdminProduct>(`/admin/products/${id}/`)
    return data
  },
  async createProduct(formData: FormData) {
    const { data } = await api.post<AdminProduct>('/admin/products/', formData)
    return data
  },
  async updateProduct(id: number, formData: FormData) {
    const { data } = await api.patch<AdminProduct>(`/admin/products/${id}/`, formData)
    return data
  },
  async deleteProduct(id: number) {
    await api.delete(`/admin/products/${id}/`)
  },
  async categories(params: Query = {}) {
    const { data } = await api.get<Paginated<Category>>('/admin/categories/', {
      params,
    })
    return data
  },
  async createCategory(formData: FormData) {
    const { data } = await api.post<Category>('/admin/categories/', formData)
    return data
  },
  async updateCategory(id: number, formData: FormData) {
    const { data } = await api.patch<Category>(`/admin/categories/${id}/`, formData)
    return data
  },
  async deleteCategory(id: number) {
    await api.delete(`/admin/categories/${id}/`)
  },
  async inventory(params: Query = {}) {
    const { data } = await api.get<Paginated<InventoryItem>>('/admin/inventory/', {
      params,
    })
    return data
  },
  async inventorySummary() {
    const { data } = await api.get<InventorySummary>('/admin/inventory/summary/')
    return data
  },
  async adjustStock(productId: number, payload: InventoryAdjustment) {
    const { data } = await api.post<{
      product: InventoryItem
      transaction: InventoryTransaction
    }>(`/admin/inventory/${productId}/adjust/`, payload)
    return data
  },
  async inventoryTransactions(params: Query = {}) {
    const { data } = await api.get<Paginated<InventoryTransaction>>(
      '/admin/inventory/transactions/',
      { params },
    )
    return data
  },
  async orders(params: Query = {}) {
    const { data } = await api.get<Paginated<AdminOrderSummary>>('/admin/orders/', {
      params,
    })
    return data
  },
  async order(orderNumber: string) {
    const { data } = await api.get<Order>(`/admin/orders/${orderNumber}/`)
    return data
  },
  async updateOrderStatus(orderNumber: string, status: string, note = '') {
    const { data } = await api.patch<Order>(`/admin/orders/${orderNumber}/status/`, {
      status,
      note,
    })
    return data
  },
  async sales(params: Query = {}) {
    const { data } = await api.get<SalesAnalytics>('/admin/sales/', { params })
    return data
  },
  async customers(params: Query = {}) {
    const { data } = await api.get<Paginated<AdminCustomer>>('/admin/customers/', {
      params,
    })
    return data
  },
}

export const PRODUCT_STATUSES: Array<{ value: ProductStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
]
