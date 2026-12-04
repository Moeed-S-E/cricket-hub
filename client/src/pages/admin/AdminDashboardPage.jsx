import { useEffect, useState } from 'react'
import { TrendingUp, ShoppingCart, Users, Package, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/api'
import Card, { CardContent, CardHeader, CardTitle } from '../../components/ui/Card'
import { imageUrl } from '../../lib/image'

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-700',
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-storefront-subtle">
          <Icon size={22} className="text-storefront-sale" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-storefront-muted">{label}</p>
          <p className="text-2xl font-heading font-bold text-storefront-ink leading-tight">{value}</p>
          {sub && <p className="text-xs text-storefront-muted">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }) {
  const cls = STATUS_COLORS[status] ?? 'bg-storefront-subtle text-storefront-ink'
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${cls}`}>
      {status}
    </span>
  )
}

function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.count), 1)
  return (
    <div className="flex flex-col gap-2">
      {data.map((row) => (
        <div key={row.status} className="flex items-center gap-3">
          <span className="w-24 shrink-0 text-xs capitalize text-storefront-muted">{row.status}</span>
          <div className="flex-1 overflow-hidden rounded-full bg-storefront-subtle h-5">
            <div
              className="h-full rounded-full bg-storefront-sale transition-all duration-500"
              style={{ width: `${(row.count / max) * 100}%` }}
            />
          </div>
          <span className="w-8 text-right text-xs font-semibold text-storefront-ink">{row.count}</span>
        </div>
      ))}
    </div>
  )
}

function RevenueChart({ data }) {
  if (!data?.length) return <p className="text-sm text-storefront-muted">No data</p>
  const max = Math.max(...data.map((d) => d.revenue), 1)
  return (
    <div className="flex items-end gap-1 h-32">
      {data.map((day, i) => (
        <div
          key={i}
          className="flex-1 flex flex-col items-center gap-1 group"
          title={`${day.date}: $${Number(day.revenue).toFixed(2)}`}
        >
          <div
            className="w-full rounded-t-sm bg-storefront-sale/70 group-hover:bg-storefront-sale transition-colors"
            style={{ height: `${(day.revenue / max) * 100}%`, minHeight: 2 }}
          />
        </div>
      ))}
    </div>
  )
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api
      .get('/admin/dashboard')
      .then(({ data: d }) => setData(d.dashboard ?? d.data ?? d))
      .catch((err) => toast.error(err.response?.data?.message ?? 'Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-storefront-muted text-sm">
        Loading dashboard…
      </div>
    )
  }

  if (!data) return null

  const stats = data.stats ?? {}
  const ordersByStatus = data.ordersByStatus ?? []
  const recentOrders = data.recentOrders ?? []
  const lowStockItems = data.lowStockItems ?? []
  const revenueTrend = data.revenueTrend ?? []

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-storefront-ink">Dashboard</h1>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={TrendingUp}
          label="Total Revenue"
          value={`$${Number(stats.totalRevenue ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        />
        <StatCard icon={ShoppingCart} label="Total Orders" value={Number(stats.totalOrders ?? 0).toLocaleString()} />
        <StatCard icon={Users} label="Total Users" value={Number(stats.totalUsers ?? 0).toLocaleString()} />
        <StatCard icon={Package} label="Total Products" value={Number(stats.totalProducts ?? 0).toLocaleString()} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Orders by status */}
        <Card>
          <CardHeader><CardTitle>Orders by Status</CardTitle></CardHeader>
          <CardContent>
            {ordersByStatus.length ? (
              <BarChart data={ordersByStatus} />
            ) : (
              <p className="text-sm text-storefront-muted">No data</p>
            )}
          </CardContent>
        </Card>

        {/* 30-day revenue trend */}
        <Card>
          <CardHeader><CardTitle>30-Day Revenue Trend</CardTitle></CardHeader>
          <CardContent>
            <RevenueChart data={revenueTrend} />
            {revenueTrend.length > 0 && (
              <p className="mt-2 text-xs text-storefront-muted">
                Each bar represents one day. Hover for details.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent orders */}
        <Card>
          <CardHeader><CardTitle>Recent Orders</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-storefront-border text-left text-xs text-storefront-muted">
                    <th className="px-5 py-3 font-semibold">Order #</th>
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Total</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-6 text-center text-storefront-muted">
                        No recent orders
                      </td>
                    </tr>
                  )}
                  {recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-storefront-border last:border-0 hover:bg-storefront-subtle/50"
                    >
                      <td className="px-5 py-3 font-mono text-xs">{order.orderNumber}</td>
                      <td className="px-5 py-3 max-w-[140px] truncate">
                        {order.customer?.name ?? order.customer?.email ?? '—'}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3 text-right font-semibold">
                        ${Number(order.total ?? order.totalAmount ?? 0).toFixed(2)}
                      </td>
                      <td className="px-5 py-3 text-xs text-storefront-muted whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Low stock */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-storefront-sale" />
              <CardTitle>Low Stock Items</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {lowStockItems.length === 0 ? (
              <p className="px-5 py-6 text-sm text-storefront-muted">All products are well stocked.</p>
            ) : (
              <ul className="divide-y divide-storefront-border">
                {lowStockItems.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.images?.[0] && (
                        <img
                          src={imageUrl(item.images[0])}
                          alt={item.name}
                          className="h-9 w-9 rounded-sm object-cover shrink-0 bg-storefront-subtle"
                        />
                      )}
                      <span className="truncate text-sm font-semibold text-storefront-ink">{item.name}</span>
                    </div>
                    <span className="shrink-0 rounded-full bg-storefront-sale/10 px-2.5 py-0.5 text-xs font-bold text-storefront-sale">
                      {item.stock} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
