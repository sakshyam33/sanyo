import api from '../lib/api'
import type { Order, OrderSummary, PaymentMethod } from '../types'

export interface CheckoutPayload {
  shipping_name: string
  email: string
  phone: string
  shipping_line1: string
  shipping_line2: string
  shipping_city: string
  shipping_state: string
  shipping_postal_code: string
  shipping_country: string
  payment_method: PaymentMethod
  notes: string
  save_address: boolean
}

export const orderService = {
  async list() {
    const { data } = await api.get<OrderSummary[]>('/orders/')
    return data
  },
  async create(payload: CheckoutPayload) {
    const { data } = await api.post<Order>('/orders/', payload)
    return data
  },
  async get(orderNumber: string) {
    const { data } = await api.get<Order>(`/orders/${orderNumber}/`)
    return data
  },
  async cancel(orderNumber: string) {
    const { data } = await api.post<Order>(`/orders/${orderNumber}/cancel/`)
    return data
  },
}
