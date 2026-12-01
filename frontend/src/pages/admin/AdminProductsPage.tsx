import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Boxes,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { adminService, PRODUCT_STATUSES } from '../../services/admin'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { usePageTitle } from '../../hooks/usePageTitle'
import type {
  AdminProduct,
  Category,
  Paginated,
  ProductStatus,
} from '../../types'
import { formatMoney, getErrorMessage } from '../../lib/utils'
import { ProductImage } from '../../components/ProductImage'
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  Pagination,
  PageLoader,
} from '../../components/ui'

const PAGE_SIZE = 20

interface ProductFormState {
  name: string
  sku: string
  brand: string
  categoryId: string
  status: ProductStatus
  isFeatured: boolean
  price: string
  compareAt: string
  costPrice: string
  minStock: string
  initialStock: string
  shortDescription: string
  description: string
  specifications: string
  image: File | null
}

function emptyForm(): ProductFormState {
  return {
    name: '',
    sku: '',
    brand: 'PaperNest',
    categoryId: '',
    status: 'active',
    isFeatured: false,
    price: '',
    compareAt: '',
    costPrice: '',
    minStock: '5',
    initialStock: '0',
    shortDescription: '',
    description: '',
    specifications: '',
    image: null,
  }
}

function statusTone(status: ProductStatus) {
  if (status === 'active') return 'sage' as const
  if (status === 'draft') return 'amber' as const
  return 'neutral' as const
}

export function AdminProductsPage() {
  usePageTitle('Products')
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [ordering, setOrdering] = useState('-created_at')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Paginated<AdminProduct> | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1')
  const [editing, setEditing] = useState<AdminProduct | null>(null)
  const [form, setForm] = useState<ProductFormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    adminService
      .categories({ page_size: 200 })
      .then((result) => setCategories(result.results))
      .catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, statusFilter, categoryFilter, stockFilter, ordering])

  useEffect(() => {
    let active = true
    setLoading(true)
    adminService
      .products({
        page,
        page_size: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
        stock_status: stockFilter || undefined,
        ordering,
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
  }, [page, debouncedSearch, statusFilter, categoryFilter, stockFilter, ordering, reloadKey])

  const closeModal = () => {
    setModalOpen(false)
    setEditing(null)
    setFormError(null)
    if (searchParams.get('new')) {
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
  }

  const openNew = () => {
    setEditing(null)
    setForm({
      ...emptyForm(),
      categoryId: categories[0] ? String(categories[0].id) : '',
    })
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (product: AdminProduct) => {
    setEditing(product)
    setForm({
      name: product.name,
      sku: product.sku,
      brand: product.brand,
      categoryId: String(product.category.id),
      status: product.status,
      isFeatured: product.is_featured,
      price: product.price,
      compareAt: product.compare_at_price ?? '',
      costPrice: product.cost_price,
      minStock: String(product.min_stock_level),
      initialStock: '0',
      shortDescription: product.short_description ?? '',
      description: product.description ?? '',
      specifications: Object.entries(product.specifications ?? {})
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n'),
      image: null,
    })
    setFormError(null)
    setModalOpen(true)
  }

  const update = <K extends keyof ProductFormState>(
    key: K,
    value: ProductFormState[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    if (form.name.trim().length < 3) {
      setFormError('Product name must be at least 3 characters.')
      return
    }
    if (!form.sku.trim()) {
      setFormError('A SKU is required.')
      return
    }
    if (!form.categoryId) {
      setFormError('Choose a category for this product.')
      return
    }
    if (!form.description.trim()) {
      setFormError('Add a description so customers know what they are buying.')
      return
    }
    if (form.compareAt && Number(form.compareAt) <= Number(form.price)) {
      setFormError('Compare-at price must be greater than the selling price.')
      return
    }

    const specifications: Record<string, string> = {}
    form.specifications
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => {
        const separator = line.indexOf(':')
        if (separator > 0) {
          const key = line.slice(0, separator).trim()
          const value = line.slice(separator + 1).trim()
          if (key && value) specifications[key] = value
        }
      })

    const body = new FormData()
    body.append('name', form.name.trim())
    body.append('sku', form.sku.trim())
    body.append('brand', form.brand.trim() || 'PaperNest')
    body.append('category_id', form.categoryId)
    body.append('status', form.status)
    body.append('is_featured', String(form.isFeatured))
    body.append('price', form.price)
    body.append('compare_at_price', form.compareAt)
    body.append('cost_price', form.costPrice || '0')
    body.append('min_stock_level', form.minStock || '0')
    body.append('short_description', form.shortDescription.trim())
    body.append('description', form.description.trim())
    body.append('specifications', JSON.stringify(specifications))
    if (!editing) body.append('initial_stock', form.initialStock || '0')
    if (form.image) body.append('image_upload', form.image)

    setSaving(true)
    try {
      if (editing) {
        await adminService.updateProduct(editing.id, body)
        toast.success('Product updated', { description: form.name })
      } else {
        await adminService.createProduct(body)
        toast.success('Product created', {
          description: `${form.name} is now on the shelf.`,
        })
      }
      closeModal()
      setReloadKey((key) => key + 1)
    } catch (err) {
      const message = getErrorMessage(err)
      setFormError(message)
      toast.error('Could not save the product', { description: message })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await adminService.deleteProduct(deleteTarget.id)
      toast.success('Product deleted', { description: deleteTarget.name })
      setDeleteTarget(null)
      setReloadKey((key) => key + 1)
    } catch (err) {
      toast.error('Could not delete the product', {
        description: getErrorMessage(err),
      })
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
            Catalogue
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
            Products
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            Create pieces, edit details, and keep the shelf current. Stock changes
            live in Inventory.
          </p>
        </div>
        <Button icon={<Plus className="size-4" />} onClick={openNew}>
          New product
        </Button>
      </div>

      <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, SKU, brand…"
              aria-label="Search products"
              className="field-input pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
            className="field-input"
          >
            <option value="">All statuses</option>
            {PRODUCT_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
            className="field-input"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <select
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value)}
            aria-label="Filter by stock"
            className="field-input"
          >
            <option value="">All stock levels</option>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </select>
          <select
            value={ordering}
            onChange={(event) => setOrdering(event.target.value)}
            aria-label="Sort products"
            className="field-input"
          >
            <option value="-created_at">Newest first</option>
            <option value="name">Name A–Z</option>
            <option value="-price">Price high–low</option>
            <option value="price">Price low–high</option>
            <option value="-stock_quantity">Stock high–low</option>
            <option value="-sold_count">Best selling</option>
          </select>
        </div>
      </div>

      {loading && !data ? (
        <PageLoader label="Opening the catalogue…" />
      ) : error ? (
        <EmptyState
          title="The catalogue could not load"
          description={error}
          action={<Button onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>}
        />
      ) : data && data.results.length === 0 ? (
        <EmptyState
          title="No products match those filters"
          description="Adjust the search or filters, or create a new product."
          action={
            <Button onClick={openNew} icon={<Plus className="size-4" />}>
              New product
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 bg-paper/50 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Flags</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {data?.results.map((product) => (
                  <tr key={product.id} className="transition hover:bg-paper/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProductImage
                          src={product.primary_image}
                          alt={product.name}
                          className="size-11 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="max-w-[240px] truncate text-xs font-semibold text-ink">
                            {product.name}
                          </p>
                          <p className="text-[0.62rem] text-ink-soft">
                            {product.sku} · {product.brand}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{product.category.name}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{formatMoney(product.price)}</p>
                      {product.compare_at_price && (
                        <p className="text-[0.62rem] text-ink-soft line-through">
                          {formatMoney(product.compare_at_price)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p
                        className={`font-semibold ${
                          product.stock_quantity === 0
                            ? 'text-red-700'
                            : product.stock_quantity <= product.min_stock_level
                              ? 'text-amber-800'
                              : 'text-ink'
                        }`}
                      >
                        {product.stock_quantity} units
                      </p>
                      <p className="text-[0.62rem] text-ink-soft">
                        min {product.min_stock_level}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(product.status)}>{product.status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {product.is_featured && <Badge tone="clay">Featured</Badge>}
                        {product.sold_count > 0 && (
                          <Badge tone="neutral">{product.sold_count} sold</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/admin/inventory?search=${encodeURIComponent(product.sku)}`}
                          className="flex size-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-sage-light hover:text-forest"
                          title="Adjust stock in inventory"
                          aria-label={`Adjust stock for ${product.name}`}
                        >
                          <Boxes className="size-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          className="flex size-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-forest"
                          title="Edit product"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="flex size-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-red-50 hover:text-red-700"
                          title="Delete product"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 px-4 py-3">
            <p className="text-[0.68rem] text-ink-soft">
              {data?.count ?? 0} products · page {page} of {totalPages}
            </p>
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={(next) => {
                setPage(next)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit product' : 'New product'}
        description={
          editing
            ? 'Stock is managed from Inventory so every change is logged.'
            : 'Create the piece, then adjust stock from the Inventory ledger.'
        }
        size="xl"
        footer={
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="product-form" loading={saving}>
              {editing ? 'Save changes' : 'Create product'}
            </Button>
          </>
        }
      >
        <form id="product-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {formError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 sm:col-span-2">
              {formError}
            </p>
          )}

          <Field label="Product name" htmlFor="product-name" required className="sm:col-span-2">
            <input
              id="product-name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              className="field-input"
              required
            />
          </Field>

          <Field label="SKU" htmlFor="product-sku" required>
            <input
              id="product-sku"
              value={form.sku}
              onChange={(event) => update('sku', event.target.value.toUpperCase())}
              className="field-input font-mono text-xs uppercase"
              placeholder="PN-XXX-000"
              required
            />
          </Field>
          <Field label="Brand" htmlFor="product-brand">
            <input
              id="product-brand"
              value={form.brand}
              onChange={(event) => update('brand', event.target.value)}
              className="field-input"
            />
          </Field>

          <Field label="Category" htmlFor="product-category" required>
            <select
              id="product-category"
              value={form.categoryId}
              onChange={(event) => update('categoryId', event.target.value)}
              className="field-input"
              required
            >
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status" htmlFor="product-status">
            <select
              id="product-status"
              value={form.status}
              onChange={(event) =>
                update('status', event.target.value as ProductStatus)
              }
              className="field-input"
            >
              {PRODUCT_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Selling price ($)" htmlFor="product-price" required>
            <input
              id="product-price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(event) => update('price', event.target.value)}
              className="field-input"
              required
            />
          </Field>
          <Field
            label="Compare-at price ($)"
            htmlFor="product-compare"
            hint="Optional. Must be higher than the selling price."
          >
            <input
              id="product-compare"
              type="number"
              min="0"
              step="0.01"
              value={form.compareAt}
              onChange={(event) => update('compareAt', event.target.value)}
              className="field-input"
            />
          </Field>

          <Field label="Cost price ($)" htmlFor="product-cost">
            <input
              id="product-cost"
              type="number"
              min="0"
              step="0.01"
              value={form.costPrice}
              onChange={(event) => update('costPrice', event.target.value)}
              className="field-input"
            />
          </Field>
          <Field label="Minimum stock level" htmlFor="product-min-stock">
            <input
              id="product-min-stock"
              type="number"
              min="0"
              step="1"
              value={form.minStock}
              onChange={(event) => update('minStock', event.target.value)}
              className="field-input"
            />
          </Field>

          {!editing && (
            <Field
              label="Initial stock"
              htmlFor="product-initial-stock"
              hint="Recorded as a stock-received ledger entry."
            >
              <input
                id="product-initial-stock"
                type="number"
                min="0"
                step="1"
                value={form.initialStock}
                onChange={(event) => update('initialStock', event.target.value)}
                className="field-input"
              />
            </Field>
          )}

          {editing && (
            <div className="rounded-xl border border-sage/80 bg-sage-light/50 px-3.5 py-2.5 text-xs text-forest sm:col-span-1">
              <p className="font-semibold">Current stock: {editing.stock_quantity} units</p>
              <p className="mt-0.5 text-[0.68rem] text-ink-soft">
                Use the Inventory page to adjust stock with a reason.
              </p>
            </div>
          )}

          <Field
            label="Short description"
            htmlFor="product-short"
            hint="One line shown on product cards and listings."
            className="sm:col-span-2"
          >
            <input
              id="product-short"
              value={form.shortDescription}
              onChange={(event) => update('shortDescription', event.target.value)}
              className="field-input"
              maxLength={280}
            />
          </Field>

          <Field
            label="Full description"
            htmlFor="product-description"
            required
            className="sm:col-span-2"
          >
            <textarea
              id="product-description"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              className="field-input min-h-28"
              required
            />
          </Field>

          <Field
            label="Specifications"
            htmlFor="product-specs"
            hint="One per line, formatted as “Material: Brass”."
            className="sm:col-span-2"
          >
            <textarea
              id="product-specs"
              value={form.specifications}
              onChange={(event) => update('specifications', event.target.value)}
              className="field-input min-h-24 font-mono text-xs"
              placeholder={'Material: FSC-certified paper\nPages: 160\nSize: A5'}
            />
          </Field>

          <div className="sm:col-span-2">
            <span className="field-label">Product image</span>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-ink/20 bg-paper/40 p-3">
              {editing?.primary_image ? (
                <ProductImage
                  src={editing.primary_image}
                  alt={editing.name}
                  className="size-16 rounded-lg"
                />
              ) : (
                <span className="flex size-16 items-center justify-center rounded-lg bg-white/70 text-ink-soft/50">
                  <ImagePlus className="size-6" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    update('image', event.target.files?.[0] ?? null)
                  }
                  className="block w-full text-xs text-ink-soft file:mr-3 file:rounded-full file:border-0 file:bg-forest file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-cream hover:file:bg-forest-dark"
                />
                <p className="mt-1.5 text-[0.65rem] text-ink-soft">
                  {form.image
                    ? `Selected: ${form.image.name}`
                    : 'JPG, PNG or WebP. A placeholder is used if none is uploaded.'}
                </p>
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ink/10 bg-paper/40 px-3.5 py-3 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(event) => update('isFeatured', event.target.checked)}
              className="size-4 accent-forest"
            />
            <span className="text-xs text-ink-soft">
              Feature this piece on the homepage studio shelf.
            </span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this product?"
        description={
          deleteTarget
            ? `${deleteTarget.name} (${deleteTarget.sku}) will be removed from the catalogue. Existing order history keeps its own copy of the product name and price.`
            : ''
        }
        confirmLabel="Delete product"
        loading={deleting}
        onConfirm={remove}
      />
    </div>
  )
}
