import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ShoppingBag, ChevronRight, ChevronLeft, Package } from 'lucide-react'

import api from '../lib/api'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card, { CardContent } from '../components/ui/Card'

// ─── helpers ─────────────────────────────────────────────────────────────────

const STATUS_FILTERS = ['All', 'Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']

const STATUS_BADGE_CLASS = {
  pending:    'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  shipped:    'bg-indigo-100 text-indigo-800',
  delivered:  'bg-green-100 text-green-800',
  cancelled:  'bg-storefront-sale/10 text-storefront-sale',
}

function StatusBadge({ status }) {
  const cls = STATUS_BADGE_CLASS[status?.toLowerCase()] ?? 'bg-storefront-subtle text-storefront-ink'
  return (
    <Badge className={cls}>
      {status ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase() : '—'}
    </Badge>
  )
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatPrice(n) {
  return `Rs. ${Number(n ?? 0).toLocaleString('en-PK')}`
}

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyState({ filtered }) {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <Package className="h-14 w-14 text-storefront-border" strokeWidth={1.25} />
      <p className="font-heading text-xl text-storefront-ink">
        {filtered ? 'No orders with this status' : 'No orders yet'}
      </p>
      <p className="text-sm text-storefront-muted max-w-xs">
        {filtered
          ? 'Try a different filter to see your orders.'
          : 'Once you place an order, it will appear here.'}
      </p>
      {!filtered && (
        <Link to="/products">
          <Button>Start Shopping</Button>
        </Link>
      )}
    </div>
  )
}

// ─── OrdersPage ───────────────────────────────────────────────────────────────

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeStatus, setActiveStatus] = useState('All')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const LIMIT = 10

  const fetchOrders = useCallback(async (status, pg) => {
    setLoading(true)
    try {
      const params = { page: pg, limit: LIMIT }
      if (status !== 'All') params.status = status
      const { data } = await api.get('/orders', { params })
      setOrders(data.orders ?? data ?? [])
      setTotalPages(data.meta?.totalPages ?? 1)
    } catch (err) {
      toast.error(err.response?.data?.error?.message ?? err.response?.data?.message ?? 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setPage(1)
  }, [activeStatus])

  useEffect(() => {
    fetchOrders(activeStatus, page)
  }, [activeStatus, page, fetchOrders])

  function handleStatusChange(status) {
    setActiveStatus(status)
  }

  return (
    <div className="min-h-screen bg-storefront-subtle">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <ShoppingBag className="h-7 w-7 text-storefront-ink" strokeWidth={1.75} />
          <h1 className="font-heading text-3xl text-storefront-ink">My Orders</h1>
        </div>

        {/* Status filter tabs */}
        <div className="mb-6 flex gap-1 overflow-x-auto border-b border-storefront-border pb-px">
          {STATUS_FILTERS.map(status => (
            <button
              key={status}
              onClick={() => handleStatusChange(status)}
              className={`whitespace-nowrap px-4 py-3 text-sm font-semibold transition-colors
                ${activeStatus === status
                  ? 'border-b-2 border-storefront-ink text-storefront-ink'
                  : 'text-storefront-muted hover:text-storefront-ink'
                }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Loading skeletons */}
        {loading && (
          <ul className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="h-24 animate-pulse rounded-md bg-storefront-surface border border-storefront-border" />
            ))}
          </ul>
        )}

        {/* Order list */}
        {!loading && orders.length === 0 && (
          <EmptyState filtered={activeStatus !== 'All'} />
        )}

        {!loading && orders.length > 0 && (
          <ul className="space-y-4">
            {orders.map(order => {
              const id = order.id
              const itemCount = order.items?.length ?? order.itemCount ?? 0
              return (
                <li key={id}>
                  <Card className="transition-shadow hover:shadow-sm">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4">
                      {/* Left: order info */}
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-semibold text-storefront-ink">
                          #{order.orderNumber}
                        </span>
                        <span className="text-xs text-storefront-muted">
                          {formatDate(order.createdAt)}
                        </span>
                      </div>

                      {/* Status */}
                      <StatusBadge status={order.status} />

                      {/* Item count */}
                      <span className="text-sm text-storefront-muted whitespace-nowrap">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </span>

                      {/* Total */}
                      <span className="text-sm font-semibold text-storefront-ink whitespace-nowrap">
                        {formatPrice(order.total ?? order.totalAmount)}
                      </span>

                      {/* CTA */}
                      <Link to={`/orders/${id}`}>
                        <Button size="sm" variant="outline">
                          View Details <ChevronRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                </li>
              )
            })}
          </ul>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <span className="text-sm text-storefront-muted">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
