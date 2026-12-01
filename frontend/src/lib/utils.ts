import axios from 'axios'

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export function formatMoney(value: string | number | null | undefined) {
  const number = Number(value ?? 0)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(Number.isFinite(number) ? number : 0)
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return '—'
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '—'
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return '—'
  const date = typeof value === 'string' ? new Date(value) : value
  const diff = Date.now() - date.getTime()
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return formatDate(date)
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    if (typeof data === 'string' && data.trim()) return data
    if (data && typeof data === 'object') {
      const messages: string[] = []
      const walk = (value: unknown, key = '') => {
        if (value == null) return
        if (typeof value === 'string') {
          messages.push(key && key !== 'detail' ? `${humanize(key)}: ${value}` : value)
          return
        }
        if (Array.isArray(value)) {
          value.forEach((entry) => walk(entry, key))
          return
        }
        if (typeof value === 'object') {
          Object.entries(value as Record<string, unknown>).forEach(([childKey, child]) =>
            walk(child, childKey),
          )
        }
      }
      walk(data)
      if (messages.length) return [...new Set(messages)].join(' ')
    }
    if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
    if (!error.response) {
      return 'Cannot reach the PaperNest server. Is the backend running?'
    }
    return `Request failed (${error.response.status}).`
  }
  if (error instanceof Error) return error.message
  return 'Something went wrong. Please try again.'
}

function humanize(value: string) {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function stockLabel(status: string) {
  if (status === 'out_of_stock') return 'Out of stock'
  if (status === 'low_stock') return 'Low stock'
  return 'In stock'
}

export function stockTone(status: string) {
  if (status === 'out_of_stock') return 'bg-red-50 text-red-700 border-red-200'
  if (status === 'low_stock') return 'bg-amber-50 text-amber-800 border-amber-200'
  return 'bg-sage-light text-forest border-forest/15'
}

export function orderStatusTone(status: string) {
  switch (status) {
    case 'pending':
      return 'bg-amber-50 text-amber-800 border-amber-200'
    case 'confirmed':
      return 'bg-sky-50 text-sky-800 border-sky-200'
    case 'processing':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200'
    case 'shipped':
      return 'bg-violet-50 text-violet-800 border-violet-200'
    case 'delivered':
      return 'bg-sage-light text-forest border-forest/20'
    case 'cancelled':
      return 'bg-red-50 text-red-700 border-red-200'
    default:
      return 'bg-paper text-ink-soft border-ink/10'
  }
}

export function paymentLabel(method: string) {
  return method === 'cod' ? 'Cash on delivery' : 'Card (mock)'
}

export function downloadCsv(
  filename: string,
  rows: Array<Record<string, string | number | null | undefined>>,
) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const escape = (value: unknown) => {
    const text = String(value ?? '')
    return `"${text.replace(/"/g, '""')}"`
  }
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((header) => escape(row[header])).join(',')),
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function truncate(value: string, length = 100) {
  if (value.length <= length) return value
  return `${value.slice(0, length).trimEnd()}…`
}

export function isFutureExpiry(value: string) {
  const match = value.trim().match(/^(\d{2})\s*\/\s*(\d{2})$/)
  if (!match) return false
  const month = Number(match[1])
  const year = 2000 + Number(match[2])
  if (month < 1 || month > 12) return false
  const expiry = new Date(year, month, 0, 23, 59, 59)
  return expiry >= new Date()
}
