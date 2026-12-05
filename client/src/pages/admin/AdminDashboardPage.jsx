import { useEffect, useMemo, useState } from 'react'
import { TrendingUp, ShoppingCart, Users, Package, AlertTriangle, Flame } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/api'
import Card, { CardContent, CardHeader, CardTitle } from '../../components/ui/Card'
import { imageUrl } from '../../lib/image'

const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']

const STATUS_STYLES = {
  Pending: { badge: 'bg-yellow-100 text-yellow-800', bar: 'bg-yellow-400' },
  Processing: { badge: 'bg-blue-100 text-blue-800', bar: 'bg-blue-500' },
  Shipped: { badge: 'bg-purple-100 text-purple-800', bar: 'bg-purple-500' },
  Delivered: { badge: 'bg-green-100 text-green-800', bar: 'bg-green-500' },
  Cancelled: { badge: 'bg-red-100 text-red-800', bar: 'bg-red-500' },
}

const money = (n) => `Rs ${Math.round(Number(n ?? 0)).toLocaleString('en-US')}`

function StatCard({ icon: Icon, label, value, sub, subTone }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-storefront-subtle">
          <Icon size={22} className="text-storefront-sale" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-storefront-muted">{label}</p>
          <p className="text-2xl font-heading font-bold text-storefront-ink leading-tight">{value}</p>
          {sub && <p className={`text-xs ${subTone ?? 'text-storefront-muted'}`}>{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status]?.badge ?? 'bg-storefront-subtle text-storefront-ink'
  return (
    <span className={`inline-flex w-fit items-center rounded-sm px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  )
}

function StatusBars({ rows }) {
  const total = rows.reduce((sum, r) => sum + r.count, 0)
  const max = Math.max(...rows.map((r) => r.count), 1)
  return (
    <div className="flex flex-col gap-3">
      {rows.map((row) => (
        <div key={row.status} className="flex items-center gap-3">
          <span className="w-24 shrink-0 text-xs text-storefront-muted">{row.status}</span>
          <div className="h-5 flex-1 overflow-hidden rounded-full bg-storefront-subtle">
            <div
              className={`h-full rounded-full transition-all duration-500 ${STATUS_STYLES[row.status]?.bar ?? 'bg-storefront-sale'}`}
              style={{ width: `${(row.count / max) * 100}%` }}
            />
          </div>
          <span className="w-8 text-right text-xs font-semibold text-storefront-ink">{row.count}</span>
          <span className="hidden w-24 text-right text-xs text-storefront-muted sm:block">
            {money(row.revenue)}
          </span>
        </div>
      ))}
      <p className="text-xs text-storefront-muted">{total} orders in total</p>
    </div>
  )
}

// Area/line chart of the last `days` days; days without orders are filled with 0
function RevenueChart({ points }) {
  const [hover, setHover] = useState(null)
  const W = 600
  const H = 180
  const PAD = { l: 8, r: 8, t: 10, b: 20 }
  const max = Math.max(...points.map((p) => p.revenue), 1)
  const x = (i) => PAD.l + (i / Math.max(points.length - 1, 1)) * (W - PAD.l - PAD.r)
  const y = (v) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.revenue).toFixed(1)}`).join(' ')
  const area = `${line} L${x(points.length - 1)},${H - PAD.b} L${x(0)},${H - PAD.b} Z`
  const shown = hover != null ? points[hover] : null

  return (
    <div>
      <div className="mb-2 flex h-5 items-center justify-between text-xs text-storefront-muted">
        <span>{shown ? shown.label : `Peak day ${money(max)}`}</span>
        {shown && (
          <span className="font-semibold text-storefront-ink">
            {money(shown.revenue)} · {shown.orders} order{shown.orders === 1 ? '' : 's'}
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-44 w-full"
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label="Revenue for the last 30 days"
      >
        <path d={area} className="fill-storefront-sale/15" />
        <path d={line} className="fill-none stroke-storefront-sale" strokeWidth="2" strokeLinejoin="round" />
        {points.map((p, i) => (
          <rect
            key={p.date}
            x={x(i) - (W / points.length) / 2}
            y={0}
            width={W / points.length}
            height={H - PAD.b}
            className="fill-transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
        {hover != null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="stroke-storefront-border" />
            <circle cx={x(hover)} cy={y(points[hover].revenue)} r="4" className="fill-storefront-sale" />
          </>
        )}
        <text x={PAD.l} y={H - 5} className="fill-storefront-muted text-[10px]">{points[0]?.short}</text>
        <text x={W - PAD.r} y={H - 5} textAnchor="end" className="fill-storefront-muted text-[10px]">
          {points[points.length - 1]?.short}
        </text>
      </svg>
    </div>
  )
}

function buildTrend(raw, days) {
  const byDate = new Map((raw ?? []).map((d) => [d.date, d]))
  const out = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date()
    d.setUTCDate(d.getUTCDate() - i)
    const key = d.toISOString().slice(0, 10)
    const hit = byDate.get(key)
    out.push({
      date: key,
      revenue: Number(hit?.revenue ?? 0),
      orders: hit?.orders ?? 0,
      label: d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
      short: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }),
    })
  }
  return out
}

function ProductThumb({ product }) {
  const src = imageUrl(product.images?.[0])
  return src ? (
    <img src={src} alt={product.name} className="h-9 w-9 shrink-0 rounded-sm bg-storefront-subtle object-cover" />
  ) : (
    <div className="h-9 w-9 shrink-0 rounded-sm bg-storefront-subtle" />
  )
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then(({ data: d }) => setData(d.dashboard ?? d.data ?? d))
      .catch((err) => toast.error(err.response?.data?.message ?? 'Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [])

  const days = data?.summary?.periodDays ?? 30
  const trend = useMemo(() => buildTrend(data?.revenueTrend, days), [data, days])

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-storefront-muted">
        Loading dashboard…
      </div>
    )
  }
  if (!data) return null

  const s = data.summary ?? {}
  const statusRows = STATUSES.map((status) => ({
    status,
    count: data.ordersByStatus?.[status]?.count ?? 0,
    revenue: data.ordersByStatus?.[status]?.revenue ?? 0,
  }))
  const trendTotal = trend.reduce((sum, p) => sum + p.revenue, 0)
  const trendOrders = trend.reduce((sum, p) => sum + p.orders, 0)
  const topSelling = data.topSellingProducts ?? []
  const recentOrders = data.recentOrders ?? []
  const lowStockItems = data.lowStockItems ?? []

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-storefront-ink">Dashboard</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={TrendingUp} label="Total Revenue" value={money(s.totalRevenue)} sub="Excludes cancelled orders" />
        <StatCard
          icon={ShoppingCart}
          label="Total Orders"
          value={Number(s.totalOrders ?? 0).toLocaleString()}
          sub={`${statusRows[0].count} pending`}
        />
        <StatCard
          icon={Users}
          label="Customers"
          value={Number(s.totalUsers ?? 0).toLocaleString()}
          sub={`+${s.newUsersLastNDays ?? 0} in last ${days} days`}
          subTone="text-green-600"
        />
        <StatCard
          icon={Package}
          label="Active Products"
          value={Number(s.totalProducts ?? 0).toLocaleString()}
          sub={`${s.lowStockCount ?? 0} low stock · ${s.outOfStockCount ?? 0} out of stock`}
          subTone={(s.lowStockCount ?? 0) + (s.outOfStockCount ?? 0) > 0 ? 'text-storefront-sale' : undefined}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Orders by Status</CardTitle></CardHeader>
          <CardContent><StatusBars rows={statusRows} /></CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-baseline justify-between gap-2">
              <CardTitle>{days}-Day Revenue Trend</CardTitle>
              <span className="text-xs text-storefront-muted">
                {money(trendTotal)} · {trendOrders} orders
              </span>
            </div>
          </CardHeader>
          <CardContent><RevenueChart points={trend} /></CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Flame size={18} className="text-storefront-sale" />
              <CardTitle>Top Selling Products</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {topSelling.length === 0 ? (
              <p className="px-5 py-6 text-sm text-storefront-muted">No sales yet.</p>
            ) : (
              <ul className="divide-y divide-storefront-border">
                {topSelling.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ProductThumb product={p} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-storefront-ink">{p.name}</p>
                        <p className="text-xs text-storefront-muted">{p.category?.name}</p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-storefront-ink">{p.soldCount ?? 0} sold</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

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
                    <div className="flex min-w-0 items-center gap-3">
                      <ProductThumb product={item} />
                      <span className="truncate text-sm font-semibold text-storefront-ink">{item.name}</span>
                    </div>
                    <span className="shrink-0 rounded-full bg-storefront-sale/10 px-2.5 py-0.5 text-xs font-bold text-storefront-sale">
                      {item.stock === 0 ? 'Out of stock' : `${item.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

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
                  <th className="px-5 py-3 text-right font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-storefront-muted">No recent orders</td>
                  </tr>
                )}
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-storefront-border last:border-0 hover:bg-storefront-subtle/50">
                    <td className="px-5 py-3 font-mono text-xs">{order.orderNumber}</td>
                    <td className="max-w-[160px] truncate px-5 py-3">{order.user?.name ?? order.user?.email ?? '—'}</td>
                    <td className="px-5 py-3"><StatusBadge status={order.status} /></td>
                    <td className="px-5 py-3 text-right font-semibold">{money(order.total)}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-storefront-muted">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
