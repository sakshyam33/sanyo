import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  ClipboardList,
  Coins,
  PackageSearch,
  Search,
  SlidersHorizontal,
  TriangleAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { adminService } from '../../services/admin'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { usePageTitle } from '../../hooks/usePageTitle'
import type {
  Category,
  InventoryItem,
  InventorySummary,
  InventoryTransaction,
  Paginated,
} from '../../types'
import {
  cn,
  formatDateTime,
  formatMoney,
  getErrorMessage,
  stockLabel,
  stockTone,
} from '../../lib/utils'
import { ProductImage } from '../../components/ProductImage'
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Modal,
  Pagination,
  PageLoader,
} from '../../components/ui'

const PAGE_SIZE = 20

const ADJUSTMENT_TYPES = [
  {
    value: 'stock_received',
    label: 'Stock received',
    hint: 'New units arriving from a supplier. Use a positive number.',
  },
  {
    value: 'damaged',
    label: 'Damaged / lost',
    hint: 'Units that cannot be sold. Use a negative number.',
  },
  {
    value: 'returned',
    label: 'Customer return',
    hint: 'Units coming back to the shelf. Use a positive number.',
  },
  {
    value: 'manual_correction',
    label: 'Manual correction',
    hint: 'A stocktake correction. Use a positive or negative number.',
  },
] as const

type Tab = 'levels' | 'ledger'

export function AdminInventoryPage() {
  usePageTitle('Inventory')
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<Tab>(
    searchParams.get('tab') === 'ledger' ? 'ledger' : 'levels',
  )
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const debouncedSearch = useDebouncedValue(search)
  const [stockFilter, setStockFilter] = useState(
    searchParams.get('stock_status') ?? '',
  )
  const [categoryFilter, setCategoryFilter] = useState('')
  const [page, setPage] = useState(1)
  const [ledgerPage, setLedgerPage] = useState(1)
  const [ledgerType, setLedgerType] = useState('')
  const [summary, setSummary] = useState<InventorySummary | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [data, setData] = useState<Paginated<InventoryItem> | null>(null)
  const [ledger, setLedger] = useState<Paginated<InventoryTransaction> | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [ledgerLoading, setLedgerLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null)
  const [adjustType, setAdjustType] = useState<string>('stock_received')
  const [quantityChange, setQuantityChange] = useState('')
  const [reason, setReason] = useState('')
  const [adjusting, setAdjusting] = useState(false)
  const [adjustError, setAdjustError] = useState<string | null>(null)

  const loadSummary = () => {
    adminService
      .inventorySummary()
      .then(setSummary)
      .catch(() => setSummary(null))
  }

  useEffect(() => {
    loadSummary()
    adminService
      .categories({ page_size: 200 })
      .then((result) => setCategories(result.results))
      .catch(() => setCategories([]))
  }, [reloadKey])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, stockFilter, categoryFilter])

  useEffect(() => {
    let active = true
    setLoading(true)
    adminService
      .inventory({
        page,
        page_size: PAGE_SIZE,
        search: debouncedSearch || undefined,
        stock_status: stockFilter || undefined,
        category: categoryFilter || undefined,
        ordering: 'stock_quantity',
      })
      .then((result) => {
        if (active) {
          setData(result)
          setError(null)
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, debouncedSearch, stockFilter, categoryFilter, reloadKey])

  useEffect(() => {
    let active = true
    setLedgerLoading(true)
    adminService
      .inventoryTransactions({
        page: ledgerPage,
        page_size: PAGE_SIZE,
        search: debouncedSearch || undefined,
        adjustment_type: ledgerType || undefined,
      })
      .then((result) => {
        if (active) setLedger(result)
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (active) setLedgerLoading(false)
      })
    return () => {
      active = false
    }
  }, [ledgerPage, debouncedSearch, ledgerType, reloadKey])

  useEffect(() => {
    setLedgerPage(1)
  }, [debouncedSearch, ledgerType])

  const changeTab = (next: Tab) => {
    setTab(next)
    const params = new URLSearchParams(searchParams)
    if (next === 'ledger') params.set('tab', 'ledger')
    else params.delete('tab')
    setSearchParams(params, { replace: true })
  }

  const openAdjust = (item: InventoryItem) => {
    setAdjustTarget(item)
    setAdjustType('stock_received')
    setQuantityChange('')
    setReason('')
    setAdjustError(null)
  }

  const previewNew = useMemo(() => {
    if (!adjustTarget) return null
    const delta = Number.parseInt(quantityChange || '0', 10)
    if (Number.isNaN(delta)) return null
    return adjustTarget.stock_quantity + delta
  }, [adjustTarget, quantityChange])

  const submitAdjustment = async (event: FormEvent) => {
    event.preventDefault()
    if (!adjustTarget) return
    setAdjustError(null)
    const delta = Number.parseInt(quantityChange, 10)
    if (!Number.isInteger(delta) || delta === 0) {
      setAdjustError('Enter a non-zero whole number of units.')
      return
    }
    if (reason.trim().length < 3) {
      setAdjustError('Add a short reason so the ledger is clear.')
      return
    }
    if (adjustTarget.stock_quantity + delta < 0) {
      setAdjustError(
        `That would take stock below zero. Only ${adjustTarget.stock_quantity} units are available.`,
      )
      return
    }

    setAdjusting(true)
    try {
      const result = await adminService.adjustStock(adjustTarget.id, {
        adjustment_type: adjustType,
        quantity_change: delta,
        reason: reason.trim(),
      })
      toast.success('Stock adjusted', {
        description: `${result.transaction.product_name}: ${result.transaction.previous_quantity} → ${result.transaction.new_quantity} units.`,
      })
      setAdjustTarget(null)
      setReloadKey((key) => key + 1)
    } catch (err) {
      const message = getErrorMessage(err)
      setAdjustError(message)
      toast.error('Could not adjust stock', { description: message })
    } finally {
      setAdjusting(false)
    }
  }

  const levelTotalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1
  const ledgerTotalPages = ledger
    ? Math.max(1, Math.ceil(ledger.count / PAGE_SIZE))
    : 1

  const cards = summary
    ? [
        {
          label: 'Units on the shelf',
          value: String(summary.total_units),
          note: `${summary.total_products} products`,
          icon: Boxes,
          tone: 'bg-sage-light text-forest',
        },
        {
          label: 'Low stock',
          value: String(summary.low_stock),
          note: 'At or below minimum',
          icon: TriangleAlert,
          tone: 'bg-amber-50 text-amber-800',
        },
        {
          label: 'Out of stock',
          value: String(summary.out_of_stock),
          note: 'Needs restocking',
          icon: PackageSearch,
          tone: 'bg-red-50 text-red-700',
        },
        {
          label: 'Inventory value',
          value: formatMoney(summary.inventory_value),
          note: 'At cost price',
          icon: Coins,
          tone: 'bg-clay-light text-clay-dark',
        },
      ]
    : []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
            The stockroom
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
            Inventory
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
            Every change is written to the ledger with the previous quantity,
            delta, reason, admin, and timestamp. Orders deduct and restore stock
            automatically inside database transactions.
          </p>
        </div>
        <div className="inline-flex rounded-full border border-ink/10 bg-white/70 p-1">
          <button
            type="button"
            onClick={() => changeTab('levels')}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
              tab === 'levels'
                ? 'bg-forest text-cream'
                : 'text-ink-soft hover:text-ink',
            )}
          >
            Stock levels
          </button>
          <button
            type="button"
            onClick={() => changeTab('ledger')}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
              tab === 'ledger'
                ? 'bg-forest text-cream'
                : 'text-ink-soft hover:text-ink',
            )}
          >
            Transaction ledger
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-ink/10 bg-white/70 p-4"
            >
              <span
                className={`flex size-9 items-center justify-center rounded-lg ${card.tone}`}
              >
                <card.icon className="size-4" />
              </span>
              <p className="mt-3 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                {card.label}
              </p>
              <p className="mt-0.5 font-display text-xl font-semibold text-ink">
                {card.value}
              </p>
              <p className="text-[0.65rem] text-ink-soft">{card.note}</p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                tab === 'levels'
                  ? 'Search name, SKU, brand…'
                  : 'Search product, SKU, reason, order…'
              }
              aria-label="Search inventory"
              className="field-input pl-9"
            />
          </div>
          {tab === 'levels' ? (
            <>
              <select
                value={stockFilter}
                onChange={(event) => setStockFilter(event.target.value)}
                aria-label="Filter by stock status"
                className="field-input"
              >
                <option value="">All stock levels</option>
                <option value="in_stock">In stock</option>
                <option value="low_stock">Low stock</option>
                <option value="out_of_stock">Out of stock</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label="Filter by collection"
                className="field-input"
              >
                <option value="">All collections</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <div className="flex items-center justify-end">
                <Link
                  to="/admin/inventory?tab=ledger"
                  onClick={() => setTab('ledger')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
                >
                  <ClipboardList className="size-3.5" />
                  View full ledger
                </Link>
              </div>
            </>
          ) : (
            <>
              <select
                value={ledgerType}
                onChange={(event) => setLedgerType(event.target.value)}
                aria-label="Filter by adjustment type"
                className="field-input"
              >
                <option value="">All movement types</option>
                {ADJUSTMENT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
                <option value="stock_sold">Stock sold</option>
              </select>
              <div className="sm:col-span-2 xl:col-span-2 flex items-center justify-end">
                <span className="inline-flex items-center gap-1.5 text-[0.68rem] text-ink-soft">
                  <SlidersHorizontal className="size-3.5" />
                  Newest movements first
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {tab === 'levels' ? (
        loading && !data ? (
          <PageLoader label="Counting the stock…" />
        ) : error ? (
          <EmptyState
            title="Inventory could not load"
            description={error}
            action={
              <Button onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
            }
          />
        ) : !data || data.results.length === 0 ? (
          <EmptyState
            title="No products match those filters"
            description="Adjust the search or filters to see the shelf."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-xs">
                <thead>
                  <tr className="border-b border-ink/10 bg-paper/50 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Collection</th>
                    <th className="px-4 py-3">On hand</th>
                    <th className="px-4 py-3">Minimum</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Value</th>
                    <th className="px-4 py-3 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {data.results.map((item) => (
                    <tr key={item.id} className="transition hover:bg-paper/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={item.primary_image}
                            alt={item.name}
                            className="size-10 shrink-0 rounded-lg"
                          />
                          <div className="min-w-0">
                            <p className="max-w-[240px] truncate font-semibold text-ink">
                              {item.name}
                            </p>
                            <p className="text-[0.62rem] text-ink-soft">
                              {item.sku}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        {item.category.name}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'font-display text-base font-semibold',
                            item.stock_quantity === 0
                              ? 'text-red-700'
                              : item.stock_quantity <= item.min_stock_level
                                ? 'text-amber-800'
                                : 'text-ink',
                          )}
                        >
                          {item.stock_quantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        {item.min_stock_level}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[0.6rem] font-semibold ${stockTone(
                            item.stock_status,
                          )}`}
                        >
                          {stockLabel(item.stock_status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {formatMoney(item.inventory_value)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openAdjust(item)}
                        >
                          Adjust stock
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 px-4 py-3">
              <p className="text-[0.68rem] text-ink-soft">
                {data.count} products · page {page} of {levelTotalPages}
              </p>
              <Pagination
                page={page}
                totalPages={levelTotalPages}
                onChange={setPage}
              />
            </div>
          </div>
        )
      ) : ledgerLoading && !ledger ? (
        <PageLoader label="Opening the ledger…" />
      ) : !ledger || ledger.results.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" />}
          title="No stock movements yet"
          description="Adjustments, sales, and returns will appear here with a full audit trail."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 bg-paper/50 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3 text-right">Previous</th>
                  <th className="px-4 py-3 text-right">Change</th>
                  <th className="px-4 py-3 text-right">New</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {ledger.results.map((entry) => {
                  const positive = entry.adjustment_quantity > 0
                  return (
                    <tr key={entry.id} className="transition hover:bg-paper/30">
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {formatDateTime(entry.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[200px] truncate font-semibold text-ink">
                          {entry.product_name}
                        </p>
                        <p className="text-[0.62rem] text-ink-soft">
                          {entry.sku}
                          {entry.order_number && ` · ${entry.order_number}`}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            entry.adjustment_type === 'stock_sold'
                              ? 'neutral'
                              : entry.adjustment_type === 'damaged'
                                ? 'red'
                                : entry.adjustment_type === 'returned'
                                  ? 'sky'
                                  : 'sage'
                          }
                        >
                          {entry.adjustment_type_label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right text-ink-soft">
                        {entry.previous_quantity}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={cn(
                            'inline-flex items-center gap-0.5 font-bold',
                            positive ? 'text-forest' : 'text-red-700',
                          )}
                        >
                          {positive ? (
                            <ArrowUpRight className="size-3.5" />
                          ) : (
                            <ArrowDownRight className="size-3.5" />
                          )}
                          {positive ? '+' : ''}
                          {entry.adjustment_quantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink">
                        {entry.new_quantity}
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[240px] text-ink-soft">
                          {entry.reason}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        {entry.performed_by_name}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 px-4 py-3">
            <p className="text-[0.68rem] text-ink-soft">
              {ledger.count} movements · page {ledgerPage} of {ledgerTotalPages}
            </p>
            <Pagination
              page={ledgerPage}
              totalPages={ledgerTotalPages}
              onChange={setLedgerPage}
            />
          </div>
        </div>
      )}

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title="Adjust stock"
        description="This writes an immutable ledger entry. Stock can never go below zero."
        size="lg"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setAdjustTarget(null)}
              disabled={adjusting}
            >
              Cancel
            </Button>
            <Button type="submit" form="stock-form" loading={adjusting}>
              Record adjustment
            </Button>
          </>
        }
      >
        {adjustTarget && (
          <form id="stock-form" onSubmit={submitAdjustment} className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-ink/10 bg-paper/50 p-3">
              <ProductImage
                src={adjustTarget.primary_image}
                alt={adjustTarget.name}
                className="size-14 shrink-0 rounded-lg"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {adjustTarget.name}
                </p>
                <p className="text-[0.68rem] text-ink-soft">
                  {adjustTarget.sku} · currently{' '}
                  <strong className="text-ink">
                    {adjustTarget.stock_quantity} units
                  </strong>{' '}
                  · minimum {adjustTarget.min_stock_level}
                </p>
              </div>
            </div>

            {adjustError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {adjustError}
              </p>
            )}

            <Field label="Movement type" htmlFor="adjust-type" required>
              <select
                id="adjust-type"
                value={adjustType}
                onChange={(event) => setAdjustType(event.target.value)}
                className="field-input"
              >
                {ADJUSTMENT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </Field>
            <p className="-mt-2 text-[0.68rem] leading-relaxed text-ink-soft">
              {ADJUSTMENT_TYPES.find((type) => type.value === adjustType)?.hint}
            </p>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Quantity change"
                htmlFor="adjust-quantity"
                required
                hint="Use a minus sign to remove stock."
              >
                <input
                  id="adjust-quantity"
                  type="number"
                  step="1"
                  value={quantityChange}
                  onChange={(event) => setQuantityChange(event.target.value)}
                  className="field-input"
                  placeholder="e.g. 12 or -3"
                  required
                />
              </Field>
              <div className="rounded-xl border border-ink/10 bg-paper/50 px-3.5 py-2.5">
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  Before
                </p>
                <p className="mt-1 font-display text-xl font-semibold text-ink">
                  {adjustTarget.stock_quantity}
                </p>
              </div>
              <div
                className={cn(
                  'rounded-xl border px-3.5 py-2.5',
                  previewNew !== null && previewNew < 0
                    ? 'border-red-200 bg-red-50'
                    : 'border-sage/80 bg-sage-light/60',
                )}
              >
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  After
                </p>
                <p
                  className={cn(
                    'mt-1 font-display text-xl font-semibold',
                    previewNew !== null && previewNew < 0
                      ? 'text-red-700'
                      : 'text-forest',
                  )}
                >
                  {previewNew === null ? '—' : previewNew}
                </p>
              </div>
            </div>

            <Field
              label="Reason"
              htmlFor="adjust-reason"
              required
              hint="Required. This is visible in the transaction history."
            >
              <textarea
                id="adjust-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="field-input min-h-20"
                placeholder="e.g. Restock from Kathmandu Paper Co. invoice #1042"
                required
              />
            </Field>

            <div className="rounded-xl border border-dashed border-ink/15 bg-white/50 px-3.5 py-3 text-[0.68rem] leading-relaxed text-ink-soft">
              Recorded as: <strong className="text-ink">you</strong> ·{' '}
              {formatDateTime(new Date())} · movement type, previous quantity,
              delta, new quantity, and reason are stored permanently.
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
