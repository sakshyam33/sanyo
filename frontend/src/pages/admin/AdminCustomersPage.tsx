import { useEffect, useState } from 'react'
import { Download, Mail, Search, Users } from 'lucide-react'
import { adminService } from '../../services/admin'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { AdminCustomer, Paginated } from '../../types'
import {
  downloadCsv,
  formatDate,
  formatMoney,
  getErrorMessage,
  initials,
} from '../../lib/utils'
import {
  Badge,
  Button,
  EmptyState,
  Pagination,
  PageLoader,
} from '../../components/ui'

const PAGE_SIZE = 20

export function AdminCustomersPage() {
  usePageTitle('Customers')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Paginated<AdminCustomer> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  useEffect(() => {
    let active = true
    setLoading(true)
    adminService
      .customers({
        page,
        page_size: PAGE_SIZE,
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
  }, [page, debouncedSearch, reloadKey])

  const totalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1
  const topSpender = data?.results.reduce<AdminCustomer | null>(
    (best, customer) =>
      !best || Number(customer.total_spent) > Number(best.total_spent)
        ? customer
        : best,
    null,
  )

  const exportCsv = () => {
    if (!data?.results.length) return
    downloadCsv(
      'papernest-customers.csv',
      data.results.map((customer) => ({
        name: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        orders: customer.order_count,
        total_spent: customer.total_spent,
        joined: formatDate(customer.date_joined),
        active: customer.is_active ? 'yes' : 'no',
      })),
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-clay-dark">
            The people
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
            Customers
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            Everyone who has joined the nest, with lifetime order value.
          </p>
        </div>
        <Button
          variant="outline"
          icon={<Download className="size-4" />}
          onClick={exportCsv}
          disabled={!data?.results.length}
        >
          Export page
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink/10 bg-white/70 p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, phone…"
            aria-label="Search customers"
            className="field-input pl-9"
          />
        </div>
        {topSpender && (
          <div className="flex items-center gap-2 rounded-xl bg-clay-light/40 px-3 py-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-clay text-[0.62rem] font-bold text-cream">
              {initials(topSpender.full_name || topSpender.email)}
            </span>
            <div>
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-clay-dark">
                Top spender on this page
              </p>
              <p className="text-xs font-semibold text-ink">
                {topSpender.full_name} · {formatMoney(topSpender.total_spent)}
              </p>
            </div>
          </div>
        )}
      </div>

      {loading && !data ? (
        <PageLoader label="Meeting the customers…" />
      ) : error ? (
        <EmptyState
          title="Customers could not load"
          description={error}
          action={
            <Button onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          }
        />
      ) : !data || data.results.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title={search ? 'No customers match that search' : 'No customers yet'}
          description={
            search
              ? 'Try a different name, email, or phone number.'
              : 'New accounts will appear here as soon as they register.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white/70">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 bg-paper/50 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Lifetime spend</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {data.results.map((customer) => (
                  <tr
                    key={customer.id}
                    className="transition hover:bg-paper/30"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sage-light text-[0.62rem] font-bold text-forest">
                          {initials(customer.full_name || customer.email)}
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate font-semibold text-ink">
                            {customer.full_name || 'PaperNest friend'}
                          </p>
                          <p className="flex items-center gap-1 text-[0.62rem] text-ink-soft">
                            <Mail className="size-2.5" />
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {customer.phone || '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink">
                      {customer.order_count}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink">
                      {formatMoney(customer.total_spent)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                      {formatDate(customer.date_joined)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={customer.is_active ? 'sage' : 'red'}>
                        {customer.is_active ? 'Active' : 'Disabled'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 px-4 py-3">
            <p className="text-[0.68rem] text-ink-soft">
              {data.count} customers · page {page} of {totalPages}
            </p>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        </div>
      )}
    </div>
  )
}
