import { useEffect, useState, type FormEvent } from 'react'
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { usePageTitle } from '../../hooks/usePageTitle'
import { authService, type AddressPayload } from '../../services/auth'
import type { Address } from '../../types'
import { getErrorMessage } from '../../lib/utils'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageLoader,
} from '../../components/ui'

const emptyForm: AddressPayload = {
  label: 'Home',
  full_name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postal_code: '',
  country: 'Nepal',
  is_default: false,
}

export function AccountAddressesPage() {
  usePageTitle('My addresses')
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Address | null>(null)
  const [form, setForm] = useState<AddressPayload>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Address | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [defaultingId, setDefaultingId] = useState<number | null>(null)

  const load = () => {
    setLoading(true)
    authService
      .addresses()
      .then((data) => {
        setAddresses(data)
        setError(null)
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const openNew = () => {
    setEditing(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEdit = (address: Address) => {
    setEditing(address)
    setForm({
      label: address.label,
      full_name: address.full_name,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      postal_code: address.postal_code,
      country: address.country,
      is_default: address.is_default,
    })
    setModalOpen(true)
  }

  const update = (key: keyof AddressPayload, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!form.label.trim() || !form.full_name.trim() || !form.line1.trim()) {
      toast.error('Please complete the required address fields.')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await authService.updateAddress(editing.id, form)
        toast.success('Address updated')
      } else {
        await authService.createAddress(form)
        toast.success('Address added')
      }
      setModalOpen(false)
      load()
    } catch (err) {
      toast.error('Could not save the address', {
        description: getErrorMessage(err),
      })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await authService.deleteAddress(deleteTarget.id)
      toast.success('Address removed')
      setDeleteTarget(null)
      load()
    } catch (err) {
      toast.error('Could not remove the address', {
        description: getErrorMessage(err),
      })
    } finally {
      setDeleting(false)
    }
  }

  const makeDefault = async (address: Address) => {
    setDefaultingId(address.id)
    try {
      await authService.updateAddress(address.id, { is_default: true })
      setAddresses((current) =>
        current.map((entry) => ({
          ...entry,
          is_default: entry.id === address.id,
        })),
      )
      toast.success('Default address updated')
    } catch (err) {
      toast.error('Could not update the default address', {
        description: getErrorMessage(err),
      })
    } finally {
      setDefaultingId(null)
    }
  }

  if (loading) return <PageLoader label="Fetching your addresses…" />

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/10 pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            Saved addresses
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            The studio uses these to prefill checkout. Your default is selected
            first.
          </p>
        </div>
        <Button size="sm" icon={<Plus className="size-4" />} onClick={openNew}>
          Add address
        </Button>
      </div>

      {error ? (
        <EmptyState
          className="mt-6"
          title="We could not load your addresses"
          description={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      ) : addresses.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<MapPin className="size-6" />}
          title="No saved addresses yet"
          description="Add one now and checkout will be quicker next time."
          action={
            <Button onClick={openNew} icon={<Plus className="size-4" />}>
              Add your first address
            </Button>
          }
        />
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <article
              key={address.id}
              className={`relative rounded-2xl border bg-white/60 p-5 transition ${
                address.is_default
                  ? 'border-forest/30 ring-1 ring-sage'
                  : 'border-ink/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                    {address.label}
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold text-ink">
                    {address.full_name}
                  </p>
                </div>
                {address.is_default && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-light px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-wide text-forest">
                    <Star className="size-3 fill-current" />
                    Default
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                {address.line1}
                {address.line2 && (
                  <>
                    <br />
                    {address.line2}
                  </>
                )}
                <br />
                {address.city}
                {address.state && `, ${address.state}`} {address.postal_code}
                <br />
                {address.country}
              </p>
              <p className="mt-1.5 text-xs text-ink-soft">{address.phone}</p>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(address)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-[0.68rem] font-semibold text-ink-soft transition hover:border-forest/40 hover:text-forest"
                >
                  <Pencil className="size-3" />
                  Edit
                </button>
                {!address.is_default && (
                  <button
                    type="button"
                    onClick={() => makeDefault(address)}
                    disabled={defaultingId === address.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-[0.68rem] font-semibold text-ink-soft transition hover:border-forest/40 hover:text-forest disabled:opacity-50"
                  >
                    <Star className="size-3" />
                    Make default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(address)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[0.68rem] font-semibold text-ink-soft/70 transition hover:text-red-700"
                >
                  <Trash2 className="size-3" />
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit address' : 'Add an address'}
        description="We only use this for shipping and order updates."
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
            <Button type="submit" form="address-form" loading={saving}>
              {editing ? 'Save address' : 'Add address'}
            </Button>
          </>
        }
      >
        <form id="address-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Label" htmlFor="address-label" required>
            <input
              id="address-label"
              value={form.label}
              onChange={(event) => update('label', event.target.value)}
              className="field-input"
              placeholder="Home, studio, parents…"
              required
            />
          </Field>
          <Field label="Full name" htmlFor="address-name" required>
            <input
              id="address-name"
              value={form.full_name}
              onChange={(event) => update('full_name', event.target.value)}
              className="field-input"
              autoComplete="name"
              required
            />
          </Field>
          <Field label="Phone" htmlFor="address-phone" required>
            <input
              id="address-phone"
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
              className="field-input"
              autoComplete="tel"
              required
            />
          </Field>
          <Field label="Country" htmlFor="address-country" required>
            <input
              id="address-country"
              value={form.country}
              onChange={(event) => update('country', event.target.value)}
              className="field-input"
              autoComplete="country-name"
              required
            />
          </Field>
          <Field
            label="Address line 1"
            htmlFor="address-line1"
            required
            className="sm:col-span-2"
          >
            <input
              id="address-line1"
              value={form.line1}
              onChange={(event) => update('line1', event.target.value)}
              className="field-input"
              autoComplete="address-line1"
              required
            />
          </Field>
          <Field
            label="Address line 2"
            htmlFor="address-line2"
            className="sm:col-span-2"
          >
            <input
              id="address-line2"
              value={form.line2}
              onChange={(event) => update('line2', event.target.value)}
              className="field-input"
              autoComplete="address-line2"
            />
          </Field>
          <Field label="City" htmlFor="address-city" required>
            <input
              id="address-city"
              value={form.city}
              onChange={(event) => update('city', event.target.value)}
              className="field-input"
              autoComplete="address-level2"
              required
            />
          </Field>
          <Field label="State / province" htmlFor="address-state">
            <input
              id="address-state"
              value={form.state}
              onChange={(event) => update('state', event.target.value)}
              className="field-input"
              autoComplete="address-level1"
            />
          </Field>
          <Field label="Postal code" htmlFor="address-postal" required>
            <input
              id="address-postal"
              value={form.postal_code}
              onChange={(event) => update('postal_code', event.target.value)}
              className="field-input"
              autoComplete="postal-code"
              required
            />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border border-ink/10 bg-paper/50 px-3.5 py-3 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(event) => update('is_default', event.target.checked)}
              className="size-4 accent-forest"
            />
            <span className="text-xs text-ink-soft">
              Make this my default shipping address
            </span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove this address?"
        description={
          deleteTarget
            ? `${deleteTarget.label} — ${deleteTarget.line1}, ${deleteTarget.city} will be removed from your account.`
            : ''
        }
        confirmLabel="Remove address"
        loading={deleting}
        onConfirm={remove}
      />
    </div>
  )
}
