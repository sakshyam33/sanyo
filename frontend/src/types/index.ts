export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'
export type ProductStatus = 'active' | 'draft' | 'archived'
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
export type PaymentMethod = 'card' | 'cod'
export type PaymentStatus = 'pending' | 'paid' | 'refunded' | 'failed'

export interface Profile {
  date_of_birth: string | null
  newsletter_opt_in: boolean
  avatar: string | null
}

export interface User {
  id: number
  email: string
  full_name: string
  phone: string
  role: 'customer' | 'admin'
  is_admin: boolean
  display_name: string
  profile: Profile
  date_joined: string
}

export interface Address {
  id: number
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
  created_at: string
  updated_at: string
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string
  image_url: string | null
  is_active: boolean
  sort_order: number
  product_count: number
}

export interface ProductImage {
  id: number
  url: string
  alt_text: string
  is_primary: boolean
  sort_order: number
}

export interface Product {
  id: number
  name: string
  slug: string
  sku: string
  brand: string
  category: Pick<Category, 'id' | 'name' | 'slug'>
  short_description: string
  description?: string
  price: string
  compare_at_price: string | null
  discount_percent: number
  primary_image: string | null
  stock_quantity: number
  min_stock_level: number
  stock_status: StockStatus
  stock_status_label: string
  is_available: boolean
  is_featured: boolean
  sold_count: number
  is_wishlisted: boolean
  created_at: string
  updated_at?: string
  specifications?: Record<string, string>
  images?: ProductImage[]
  related_products?: Product[]
}

export interface AdminProduct extends Product {
  cost_price: string
  status: ProductStatus
  description: string
  specifications: Record<string, string>
  images?: ProductImage[]
}

export interface OrderSummary {
  id: number
  order_number: string
  status: OrderStatus
  status_label: string
  payment_status: PaymentStatus
  payment_method: PaymentMethod
  total: string
  item_count: number
  can_cancel: boolean
  created_at: string
}

export interface CartItem {
  id: number
  product: Product
  quantity: number
  line_total: string
  is_available: boolean
  max_quantity: number
  created_at: string
}

export interface Cart {
  id: number
  items: CartItem[]
  item_count: number
  subtotal: string
  shipping_fee: string
  total: string
  free_shipping_remaining: string
  has_unavailable_items: boolean
  updated_at: string
}

export interface WishlistItem {
  id: number
  product: Product
  created_at: string
}

export interface OrderItem {
  id: number
  product: number | null
  product_slug: string | null
  product_name: string
  sku: string
  image_url: string | null
  unit_price: string
  quantity: number
  line_total: string
}

export interface OrderStatusHistory {
  id: number
  status: OrderStatus
  status_label: string
  note: string
  changed_by_name: string
  created_at: string
}

export interface Order {
  id: number
  order_number: string
  status: OrderStatus
  status_label: string
  payment_status: PaymentStatus
  payment_method: PaymentMethod
  subtotal: string
  shipping_fee: string
  tax: string
  total: string
  item_count: number
  items: OrderItem[]
  shipping_address: {
    full_name: string
    line1: string
    line2: string
    city: string
    state: string
    postal_code: string
    country: string
    phone: string
  }
  customer_name: string
  customer_email: string
  phone: string
  notes: string
  can_cancel: boolean
  status_history: OrderStatusHistory[]
  created_at: string
  updated_at: string
  status_changed_at: string
  user_id?: number | null
  user_email?: string | null
  stock_deducted?: boolean
  stock_restored?: boolean
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface InventoryTransaction {
  id: number
  product: number | null
  product_name: string
  sku: string
  previous_quantity: number
  adjustment_quantity: number
  new_quantity: number
  adjustment_type:
    | 'stock_received'
    | 'stock_sold'
    | 'damaged'
    | 'returned'
    | 'manual_correction'
  adjustment_type_label: string
  reason: string
  performed_by: number | null
  performed_by_name: string
  order: number | null
  order_number: string | null
  created_at: string
}

export interface InventoryItem {
  id: number
  name: string
  sku: string
  category: Pick<Category, 'id' | 'name' | 'slug'>
  price: string
  cost_price: string
  stock_quantity: number
  min_stock_level: number
  stock_status: StockStatus
  stock_status_label: string
  primary_image: string | null
  inventory_value: string
  status: ProductStatus
  updated_at: string
}

export interface DashboardStats {
  total_products: number
  inventory_quantity: number
  low_stock_count: number
  out_of_stock_count: number
  total_orders: number
  pending_orders: number
  total_sales: string
  average_order_value: string
  new_customers: number
}

export interface DashboardData {
  stats: DashboardStats
  recent_orders: AdminOrderSummary[]
  best_sellers: Product[]
  low_stock_items: InventoryItem[]
  inventory_by_category: {
    name: string
    units: number
    product_count: number
  }[]
  sales_series: { date: string; label: string; revenue: string; orders: number }[]
  status_breakdown: { status: OrderStatus; count: number }[]
}

export interface AdminOrderSummary {
  id: number
  order_number: string
  status: OrderStatus
  status_label: string
  payment_status: PaymentStatus
  payment_method: PaymentMethod
  total: string
  item_count: number
  can_cancel: boolean
  created_at: string
  customer_name?: string
  customer_email?: string
}

export interface SalesAnalytics {
  period: 'day' | 'week' | 'month'
  start: string
  end: string
  summary: {
    total_revenue: string
    total_orders: number
    cancelled_orders: number
    units_sold: number
    average_order_value: string
    previous_revenue: string
    revenue_change_percent: number | null
  }
  series: { date: string; label: string; revenue: string; orders: number }[]
  top_products: {
    product_id: number | null
    name: string
    sku: string
    units: number
    revenue: string
  }[]
  by_category: { name: string; revenue: string }[]
  status_breakdown: { status: OrderStatus; count: number }[]
  payment_breakdown: { method: PaymentMethod; count: number }[]
}

export interface AdminCustomer {
  id: number
  email: string
  full_name: string
  phone: string
  is_active: boolean
  date_joined: string
  order_count: number
  total_spent: string
}

export interface InventorySummary {
  total_products: number
  total_units: number
  low_stock: number
  out_of_stock: number
  inventory_value: string
}
