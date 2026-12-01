import { useEffect, useState, type FormEvent } from 'react'
import { ImagePlus, Pencil, Plus, Search, Tags, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminService } from '../../services/admin'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { Category, Paginated } from '../../types'
import { getErrorMessage } from '../../lib/utils'
import { ProductImage } from '../../components/ProductImage'
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageLoader,
} from '../../components/ui'

interface CategoryFormState {
  name: string
  slug: string
  description: string
  sortOrder: string
  isActive: boolean
  image: File | null
}

function emptyForm(): CategoryFormState {
  return {
    name: '',
    slug: '',
    description: '',
    sortOrder: '0',
    isActive: true,
    image: null,
  }
}

export function AdminCategoriesPage() {
  usePageTitle('Categories')
  const [data, setData] = useState<Paginated<Category> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState<CategoryFormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    adminService
      .categories({
        page_size: 100,
        search: debouncedSearch || undefined,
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
  }, [debouncedSearch, reloadKey])

  const openNew = () => {
    setEditing(null)
    setForm(emptyForm())
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (category: Category) => {
    setEditing(category)
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description,
      sortOrder: String(category.sort_order),
      isActive: category.is_active,
      image: null,
    })
    setFormError(null)
    setModalOpen(true)
  }

  const update = <K extends keyof CategoryFormState>(
    key: K,
    value: CategoryFormState[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    if (form.name.trim().length < 2) {
      setFormError('Give the collection a name of at least 2 characters.')
      return
    }

    const body = new FormData()
    body.append('name', form.name.trim())
    if (form.slug.trim()) body.append('slug', form.slug.trim())
    body.append('description', form.description.trim())
    body.append('sort_order', form.sortOrder || '0')
    body.append('is_active', String(form.isActive))
    if (form.image) body.append('image_upload', form.image)

    setSaving(true)
    try {
      if (editing) {
        await adminService.updateCategory(editing.id, body)
        toast.success('Collection updated', { description: form.name })
      } else {
        await adminService.createCategory(body)
        toast.success('Collection created', { description: form.name })
      }
      setModalOpen(false)
      setReloadKey((key) => key + 1)
    } catch (err) {
      const message = getErrorMessage(err)
      setFormError(message)
      toast.error('Could not save the collection', { description: message })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await adminService.deleteCategory(deleteTarget.id)
      toast.success('Collection removed', { description: deleteTarget.name })
      setDeleteTarget(null)
      setReloadKey((key) => key + 1)
    } catch (err) {
      toast.error('Could not remove the collection', {
        description: getErrorMessage(err),
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
            Catalogue
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
            Collections
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            The shelves customers browse. Reorder them to change the storefront
            navigation.
          </p>
        </div>
        <Button icon={<Plus className="size-4" />} onClick={openNew}>
          New collection
        </Button>
      </div>

      <div className="rounded-2xl border border-ink/10 bg-white/70 p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search collections…"
            aria-label="Search collections"
            className="field-input pl-9"
          />
        </div>
      </div>

      {loading && !data ? (
        <PageLoader label="Opening the collections…" />
      ) : error ? (
        <EmptyState
          title="The collections could not load"
          description={error}
          action={
            <Button onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          }
        />
      ) : !data || data.results.length === 0 ? (
        <EmptyState
          icon={<Tags className="size-6" />}
          title="No collections yet"
          description="Create a collection to group the pieces on the storefront."
          action={
            <Button onClick={openNew} icon={<Plus className="size-4" />}>
              New collection
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.results.map((category) => (
            <article
              key={category.id}
              className="overflow-hidden rounded-2xl border border-ink/10 bg-white/70"
            >
              <ProductImage
                src={category.image_url}
                alt={category.name}
                className="aspect-[16/8]"
              />
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-lg font-semibold text-ink">
                      {category.name}
                    </h3>
                    <p className="text-[0.62rem] text-ink-soft">
                      /{category.slug} · sort {category.sort_order}
                    </p>
                  </div>
                  <Badge tone={category.is_active ? 'sage' : 'neutral'}>
                    {category.is_active ? 'Active' : 'Hidden'}
                  </Badge>
                </div>
                <p className="mt-2 line-clamp-2 min-h-[2.4rem] text-xs leading-relaxed text-ink-soft">
                  {category.description || 'No description yet.'}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-3">
                  <span className="text-[0.68rem] font-semibold text-ink-soft">
                    {category.product_count}{' '}
                    {category.product_count === 1 ? 'piece' : 'pieces'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(category)}
                      className="flex size-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-forest"
                      aria-label={`Edit ${category.name}`}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(category)}
                      className="flex size-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-red-50 hover:text-red-700"
                      aria-label={`Delete ${category.name}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit collection' : 'New collection'}
        description="Collections appear in the storefront navigation and homepage grid."
        size="lg"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              {editing ? 'Save changes' : 'Create collection'}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {formError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 sm:col-span-2">
              {formError}
            </p>
          )}

          <Field label="Name" htmlFor="category-name" required>
            <input
              id="category-name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              className="field-input"
              required
            />
          </Field>
          <Field
            label="Slug"
            htmlFor="category-slug"
            hint="Leave blank to generate from the name."
          >
            <input
              id="category-slug"
              value={form.slug}
              onChange={(event) => update('slug', event.target.value)}
              className="field-input font-mono text-xs"
              placeholder="notebooks"
            />
          </Field>

          <Field
            label="Description"
            htmlFor="category-description"
            className="sm:col-span-2"
          >
            <textarea
              id="category-description"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              className="field-input min-h-24"
              placeholder="A short introduction to this collection…"
            />
          </Field>

          <Field label="Sort order" htmlFor="category-sort">
            <input
              id="category-sort"
              type="number"
              value={form.sortOrder}
              onChange={(event) => update('sortOrder', event.target.value)}
              className="field-input"
            />
          </Field>
          <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-ink/10 bg-paper/40 px-3.5 py-3">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => update('isActive', event.target.checked)}
              className="size-4 accent-forest"
            />
            <span className="text-xs text-ink-soft">
              Show this collection on the storefront
            </span>
          </label>

          <div className="sm:col-span-2">
            <span className="field-label">Cover image</span>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-ink/20 bg-paper/40 p-3">
              {editing?.image_url ? (
                <ProductImage
                  src={editing.image_url}
                  alt={editing.name}
                  className="h-16 w-24 rounded-lg"
                />
              ) : (
                <span className="flex h-16 w-24 items-center justify-center rounded-lg bg-white/70 text-ink-soft/50">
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
                    : 'JPG, PNG or WebP. Used on the homepage and collection page.'}
                </p>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove this collection?"
        description={
          deleteTarget
            ? deleteTarget.product_count > 0
              ? `${deleteTarget.name} still holds ${deleteTarget.product_count} ${
                  deleteTarget.product_count === 1 ? 'product' : 'products'
                }. Move them to another collection first.`
              : `${deleteTarget.name} will be removed from the storefront.`
            : ''
        }
        confirmLabel="Remove collection"
        loading={deleting}
        onConfirm={remove}
      />
    </div>
  )
}
