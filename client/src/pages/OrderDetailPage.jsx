import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle, Circle, XCircle } from 'lucide-react'
import api from '../lib/api'
import toast from 'react-hot-toast'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { imageUrl, optimizeImage } from '../lib/image'

const STATUS_STEPS = ['Pending', 'Processing', 'Shipped', 'Delivered']

const STATUS_COLORS = {
  Pending: 'outline',
  Processing: 'default',
  Shipped: 'default',
  Delivered: 'default',
  Cancelled: 'sale',
}


function OrderTimeline({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-storefront-subtle px-4 py-3 text-storefront-sale">
        <XCircle size={20} />
        <span className="font-semibold">This order was cancelled</span>
      </div>
    )
  }
  const currentIdx = STATUS_STEPS.indexOf(status)
  return (
    <div className="flex items-center gap-0">
      {STATUS_STEPS.map((step, i) => {
        const done = i < currentIdx
        const active = i === currentIdx
        const Icon = done || active ? CheckCircle : Circle
        return (
          <div key={step} className="flex flex-1 items-center">
            <div className="flex flex-col items-center gap-1">
              <Icon
                size={22}
                className={done ? 'text-green-600' : active ? 'text-storefront-sale' : 'text-storefront-border'}
              />
              <span
                className={`text-xs font-semibold ${done || active ? 'text-storefront-ink' : 'text-storefront-muted'}`}
              >
                {step}
              </span>
            </div>
            {i < STATUS_STEPS.length - 1 && (
              <div
                className={`mb-5 h-0.5 flex-1 ${i < currentIdx ? 'bg-green-600' : 'bg-storefront-border'}`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.order ?? data))
      .catch(() => toast.error('Failed to load order.'))
      .finally(() => setLoading(false))
  }, [id])

  async function handleCancel() {
    if (!window.confirm('Cancel this order?')) return
    setCancelling(true)
    try {
      await api.post(`/orders/${id}/cancel`)
      toast.success('Order cancelled and stock restored.')
      setOrder((o) => ({ ...o, status: 'Cancelled' }))
    } catch (err) {
      toast.error(err.response?.data?.error?.message ?? 'Failed to cancel order.')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-storefront-border border-t-storefront-sale" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-storefront-muted">Order not found.</p>
        <Link to="/orders" className="text-storefront-sale underline">
          Back to orders
        </Link>
      </div>
    )
  }

  const addr = order.shippingAddress
  const summary = order.priceSummary ?? order.summary ?? {}

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <Link to="/orders" className="mb-6 inline-block text-sm text-storefront-sale hover:underline">
        ← Back to orders
      </Link>

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-storefront-ink">
            Order #{order.orderNumber ?? order.id}
          </h1>
          <p className="mt-1 text-sm text-storefront-muted">
            Placed on {new Date(order.createdAt).toLocaleDateString('en-PK', { dateStyle: 'long' })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={STATUS_COLORS[order.status] ?? 'outline'}>{order.status}</Badge>
          {order.status === 'Pending' && (
            <Button variant="sale" size="sm" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? 'Cancelling…' : 'Cancel Order'}
            </Button>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div className="mb-8 rounded-xl border border-storefront-border bg-storefront-surface p-6">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-storefront-muted">
          Order Status
        </h2>
        <OrderTimeline status={order.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-storefront-border bg-storefront-surface">
            <div className="border-b border-storefront-border px-5 py-4">
              <h2 className="font-semibold text-storefront-ink">Items Ordered</h2>
            </div>
            <div className="divide-y divide-storefront-border">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center gap-4 px-5 py-4">
                  <img
                    src={optimizeImage(imageUrl(item.product?.images?.[0]), 160) ?? '/logo.webp'}
                    loading="lazy"
                    decoding="async"
                    alt={item.productName ?? item.product?.name}
                    className="h-16 w-16 flex-shrink-0 rounded-lg object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-storefront-ink truncate">
                      {item.productName ?? item.product?.name}
                    </p>
                    {item.size && (
                      <p className="text-sm text-storefront-muted">Size: {item.size}</p>
                    )}
                    <p className="text-sm text-storefront-muted">Qty: {item.quantity}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-storefront-ink">
                      Rs. {(item.unitPrice * item.quantity).toLocaleString()}
                    </p>
                    <p className="text-xs text-storefront-muted">
                      Rs. {Number(item.unitPrice).toLocaleString()} each
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          {/* Price summary */}
          <div className="rounded-xl border border-storefront-border bg-storefront-surface p-5">
            <h2 className="mb-4 font-semibold text-storefront-ink">Summary</h2>
            <div className="space-y-2 text-sm">
              {summary.originalSubtotal != null && summary.originalSubtotal !== summary.subtotal && (
                <div className="flex justify-between">
                  <span className="text-storefront-muted">Original</span>
                  <span className="line-through text-storefront-muted">
                    Rs. {Number(summary.originalSubtotal).toLocaleString()}
                  </span>
                </div>
              )}
              {summary.discountTotal > 0 && (
                <div className="flex justify-between text-storefront-sale">
                  <span>Discount</span>
                  <span>-Rs. {Number(summary.discountTotal).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-storefront-muted">Subtotal</span>
                <span>Rs. {Number(summary.subtotal ?? order.subtotal ?? 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-storefront-muted">Shipping</span>
                <span>
                  {(summary.shippingFee ?? order.shippingFee ?? 0) === 0
                    ? 'Free'
                    : `Rs. ${Number(summary.shippingFee ?? order.shippingFee).toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-storefront-border pt-2 font-bold text-base">
                <span>Total</span>
                <span>Rs. {Number(order.total).toLocaleString()}</span>
              </div>
            </div>
            <div className="mt-4 border-t border-storefront-border pt-4 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-storefront-muted">Payment</span>
                <span className="font-medium">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-storefront-muted">Payment Status</span>
                <span
                  className={`font-medium ${order.paymentStatus === 'Paid' ? 'text-green-600' : 'text-storefront-muted'}`}
                >
                  {order.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Shipping address */}
          {addr && (
            <div className="rounded-xl border border-storefront-border bg-storefront-surface p-5">
              <h2 className="mb-3 font-semibold text-storefront-ink">Delivery Address</h2>
              <address className="not-italic space-y-0.5 text-sm text-storefront-muted">
                <p className="font-medium text-storefront-ink">{addr.label}</p>
                <p>{addr.street}</p>
                <p>
                  {addr.city}, {addr.state} {addr.postalCode}
                </p>
                <p>{addr.country}</p>
              </address>
            </div>
          )}

          {/* Notes */}
          {order.notes && (
            <div className="rounded-xl border border-storefront-border bg-storefront-surface p-5">
              <h2 className="mb-2 font-semibold text-storefront-ink">Notes</h2>
              <p className="text-sm text-storefront-muted">{order.notes}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
