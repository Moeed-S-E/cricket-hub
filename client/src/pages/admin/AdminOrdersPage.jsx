import { useCallback, useEffect, useState } from 'react'
import { Search, X, ChevronLeft, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/api'
import Button from '../../components/ui/Button'
import Card, { CardContent } from '../../components/ui/Card'

// Values must match the server enums exactly (Prisma: OrderStatus, PaymentMethod, PaymentStatus)
const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
const PAYMENT_METHODS = ['COD', 'CARD']
const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded']

// Mirrors ALLOWED_ORDER_TRANSITIONS in server/src/modules/admin/admin.service.js
const STATUS_TRANSITIONS = {
  Pending: ['Processing', 'Shipped', 'Delivered', 'Cancelled'],
  Processing: ['Shipped', 'Delivered', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
}

const STATUS_COLORS = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Processing: 'bg-blue-100 text-blue-800',
  Shipped: 'bg-purple-100 text-purple-800',
  Delivered: 'bg-green-100 text-green-800',
  Cancelled: 'bg-red-100 text-red-800',
}

const PAY_STATUS_COLORS = {
  Paid: 'bg-green-100 text-green-800',
  Pending: 'bg-yellow-100 text-yellow-800',
  Failed: 'bg-red-100 text-red-800',
  Refunded: 'bg-gray-100 text-gray-700',
}

const errorMessage = (err, fallback) =>
  err.response?.data?.error?.message ?? err.response?.data?.message ?? fallback

function StatusBadge({ status, colorMap }) {
  const cls = (colorMap ?? STATUS_COLORS)[status] ?? 'bg-storefront-subtle text-storefront-ink'
  return (
    <span className={`inline-flex w-fit items-center rounded-sm px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  )
}

function StatusModal({ order, onClose, onUpdated }) {
  const transitions = STATUS_TRANSITIONS[order.status] ?? []
  const [newStatus, setNewStatus] = useState(transitions[0] ?? '')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!newStatus) return
    setSaving(true)
    try {
      await api.patch(`/admin/orders/${order.id}/status`, { status: newStatus, note })
      toast.success('Order status updated')
      onUpdated()
      onClose()
    } catch (err) {
      toast.error(errorMessage(err, 'Update failed'))
    } finally {
      setSaving(false)
    }
  }

  const selectClass =
    'min-h-11 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2.5 text-sm text-storefront-ink focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-sm rounded-md border border-storefront-border bg-storefront-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-storefront-border px-5 py-4">
          <h2 className="font-heading text-base font-bold text-storefront-ink">
            Update Status — {order.orderNumber}
          </h2>
          <button onClick={onClose} className="rounded-sm p-1 text-storefront-muted hover:text-storefront-ink">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <div className="grid gap-1.5">
            <label className="text-sm font-semibold text-storefront-ink">Current Status</label>
            <StatusBadge status={order.status} />
          </div>

          {transitions.length === 0 ? (
            <>
              <p className="text-sm text-storefront-muted">No valid transitions from this status.</p>
              <div className="flex justify-end">
                <Button variant="secondary" onClick={onClose} type="button">Close</Button>
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-1.5">
                <label className="text-sm font-semibold text-storefront-ink" htmlFor="new-status">
                  New Status
                </label>
                <select
                  id="new-status"
                  className={selectClass}
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  required
                >
                  {transitions.map((s) => (
                    <option key={s} value={s} className="capitalize">{s}</option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-semibold text-storefront-ink" htmlFor="modal-note">
                  Note (optional)
                </label>
                <textarea
                  id="modal-note"
                  rows={3}
                  className="rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2.5 text-sm text-storefront-ink placeholder:text-storefront-placeholder focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink resize-none"
                  placeholder="Add a note…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <div className="flex gap-3 justify-end">
                <Button variant="secondary" onClick={onClose} type="button">Cancel</Button>
                <Button variant="sale" type="submit" disabled={saving}>
                  {saving ? 'Saving…' : 'Update'}
                </Button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  )
}

function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

const filterSelectClass =
  'min-h-10 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 text-sm text-storefront-ink focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink'

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, pages: 1 })
  const [loading, setLoading] = useState(false)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [modalOrder, setModalOrder] = useState(null)

  const debouncedSearch = useDebounce(search)

  const fetchOrders = useCallback(() => {
    setLoading(true)
    const params = { page, limit: 20 }
    if (debouncedSearch) params.search = debouncedSearch
    if (status) params.status = status
    if (paymentMethod) params.paymentMethod = paymentMethod
    if (paymentStatus) params.paymentStatus = paymentStatus
    if (dateFrom) params.startDate = dateFrom
    if (dateTo) params.endDate = `${dateTo}T23:59:59.999`

    api
      .get('/admin/orders', { params })
      .then(({ data }) => {
        setOrders(data.data?.orders ?? data.orders ?? [])
        setMeta(data.data?.meta ?? data.meta ?? { total: 0, page: 1, limit: 20, pages: 1 })
      })
      .catch((err) => toast.error(errorMessage(err, 'Failed to load orders')))
      .finally(() => setLoading(false))
  }, [page, debouncedSearch, status, paymentMethod, paymentStatus, dateFrom, dateTo])

  useEffect(() => { fetchOrders() }, [fetchOrders])
  useEffect(() => { setPage(1) }, [debouncedSearch, status, paymentMethod, paymentStatus, dateFrom, dateTo])

  function clearFilters() {
    setSearch(''); setStatus(''); setPaymentMethod('')
    setPaymentStatus(''); setDateFrom(''); setDateTo('')
  }

  const hasFilters = search || status || paymentMethod || paymentStatus || dateFrom || dateTo

  return (
    <div className="space-y-5">
      <h1 className="font-heading text-2xl font-bold text-storefront-ink">Orders</h1>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap gap-3 p-4">
          <div className="flex items-center gap-2 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 min-w-[220px] flex-1">
            <Search size={16} className="shrink-0 text-storefront-muted" />
            <input
              className="flex-1 bg-transparent text-sm text-storefront-ink placeholder:text-storefront-placeholder outline-none"
              placeholder="Order # or customer name/email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-storefront-muted hover:text-storefront-ink">
                <X size={14} />
              </button>
            )}
          </div>

          <select className={filterSelectClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">{s}</option>
            ))}
          </select>

          <select className={filterSelectClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="">All Payment Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select className={filterSelectClass} value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
            <option value="">All Payment Statuses</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">{s}</option>
            ))}
          </select>

          <input
            type="date"
            className={filterSelectClass}
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
          />
          <input
            type="date"
            className={filterSelectClass}
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
          />

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X size={14} /> Clear
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-storefront-border text-left text-xs text-storefront-muted">
                  <th className="px-5 py-3 font-semibold whitespace-nowrap">Order #</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Payment</th>
                  <th className="px-5 py-3 font-semibold text-right">Total</th>
                  <th className="px-5 py-3 font-semibold whitespace-nowrap">Date</th>
                  <th className="px-5 py-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-storefront-muted">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-storefront-muted">
                      No orders found
                    </td>
                  </tr>
                )}
                {!loading && orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-storefront-border last:border-0 hover:bg-storefront-subtle/50"
                  >
                    <td className="px-5 py-3 font-mono text-xs whitespace-nowrap">{order.orderNumber}</td>
                    <td className="px-5 py-3 max-w-[160px]">
                      <p className="truncate font-semibold">{order.user?.name ?? '—'}</p>
                      <p className="truncate text-xs text-storefront-muted">{order.user?.email ?? ''}</p>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-xs">{order.paymentMethod ?? '—'}</p>
                      <StatusBadge status={order.paymentStatus ?? 'Pending'} colorMap={PAY_STATUS_COLORS} />
                    </td>
                    <td className="px-5 py-3 text-right font-semibold whitespace-nowrap">
                      Rs {Math.round(Number(order.total ?? 0)).toLocaleString('en-US')}
                    </td>
                    <td className="px-5 py-3 text-xs text-storefront-muted whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3">
                      <Button variant="outline" size="sm" onClick={() => setModalOrder(order)}>
                        Update Status
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.pages > 1 && (
            <div className="flex items-center justify-between border-t border-storefront-border px-5 py-3 text-sm">
              <span className="text-storefront-muted">
                {((meta.page - 1) * meta.limit) + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft size={16} />
                </Button>
                <span className="font-semibold">{page} / {meta.pages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(meta.pages, p + 1))}
                  disabled={page >= meta.pages}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {modalOrder && (
        <StatusModal
          order={modalOrder}
          onClose={() => setModalOrder(null)}
          onUpdated={fetchOrders}
        />
      )}
    </div>
  )
}
