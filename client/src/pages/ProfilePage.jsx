import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import {
  User,
  MapPin,
  LayoutDashboard,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Heart,
  ShoppingCart,
  Plus,
  Pencil,
  Trash2,
  Star,
  ChevronRight,
  Lock,
} from 'lucide-react'

import api from '../lib/api'
import { selectUser } from '../store/authSlice'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Badge from '../components/ui/Badge'
import Card, { CardContent, CardHeader, CardTitle } from '../components/ui/Card'

// ─── helpers ─────────────────────────────────────────────────────────────────

const STATUS_BADGE = {
  pending:    { label: 'Pending',    className: 'bg-yellow-100 text-yellow-800' },
  processing: { label: 'Processing', className: 'bg-blue-100 text-blue-800' },
  shipped:    { label: 'Shipped',    className: 'bg-indigo-100 text-indigo-800' },
  delivered:  { label: 'Delivered',  className: 'bg-green-100 text-green-800' },
  cancelled:  { label: 'Cancelled',  className: 'bg-storefront-sale/10 text-storefront-sale' },
}

function StatusBadge({ status }) {
  const cfg = STATUS_BADGE[status?.toLowerCase()] ?? { label: status, className: '' }
  return (
    <Badge className={cfg.className}>
      {cfg.label}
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

// ─── tabs ────────────────────────────────────────────────────────────────────

const TABS = [
  { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { key: 'account',   label: 'Account',   Icon: User },
  { key: 'addresses', label: 'Addresses', Icon: MapPin },
]

// ─── Dashboard Tab ────────────────────────────────────────────────────────────

function DashboardTab() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get('/profile/dashboard')
      .then(r => setData(r.data?.dashboard ?? r.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-md bg-storefront-subtle" />
        ))}
      </div>
    )
  }

  const stats = [
    { label: 'Total Orders',   value: data?.totalOrders   ?? 0, Icon: ShoppingBag,   color: 'text-storefront-ink' },
    { label: 'Delivered',      value: data?.delivered     ?? 0, Icon: CheckCircle2,  color: 'text-green-600' },
    { label: 'Pending',        value: data?.pending       ?? 0, Icon: Clock,         color: 'text-yellow-600' },
    { label: 'Wishlist Items', value: data?.wishlistItems ?? 0, Icon: Heart,         color: 'text-storefront-sale' },
    { label: 'Cart Items',     value: data?.cartItems     ?? 0, Icon: ShoppingCart,  color: 'text-blue-600' },
  ]

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(({ label, value, Icon, color }) => (
          <Card key={label}>
            <CardContent className="flex flex-col items-center gap-2 py-5 text-center">
              <Icon className={`h-6 w-6 ${color}`} strokeWidth={1.75} />
              <span className="text-2xl font-heading font-bold text-storefront-ink">{value}</span>
              <span className="text-xs text-storefront-muted leading-tight">{label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent orders */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle>Recent Orders</CardTitle>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-sm font-semibold text-storefront-ink hover:underline"
            >
              View all <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {(!data?.recentOrders || data.recentOrders.length === 0) ? (
            <p className="px-5 py-6 text-sm text-storefront-muted">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-storefront-border">
              {data.recentOrders.slice(0, 5).map(order => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-storefront-ink">#{order.orderNumber}</span>
                    <span className="text-xs text-storefront-muted">{formatDate(order.createdAt)}</span>
                  </div>
                  <StatusBadge status={order.status} />
                  <span className="text-sm font-semibold text-storefront-ink">{formatPrice(order.total)}</span>
                  <Link
                    to={`/orders/${order.id}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-storefront-ink hover:underline"
                  >
                    Details <ChevronRight className="h-4 w-4" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Account Tab ─────────────────────────────────────────────────────────────

function AccountTab() {
  const user = useSelector(selectUser)

  const [profile, setProfile] = useState({ name: '', phone: '', email: '' })
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPwd, setSavingPwd] = useState(false)

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name ?? '', phone: user.phone ?? '', email: user.email ?? '' })
    }
  }, [user])

  async function handleProfileSubmit(e) {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await api.patch('/profile', { name: profile.name, phone: profile.phone })
      toast.success('Profile updated')
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Update failed')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault()
    if (!passwords.currentPassword || !passwords.newPassword) {
      toast.error('Both password fields are required')
      return
    }
    if (passwords.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters')
      return
    }
    setSavingPwd(true)
    try {
      await api.patch('/profile', passwords)
      toast.success('Password changed')
      setPasswords({ currentPassword: '', newPassword: '' })
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Password change failed')
    } finally {
      setSavingPwd(false)
    }
  }

  return (
    <div className="space-y-6 max-w-xl">
      {/* Profile info */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <Input
              label="Full Name"
              value={profile.name}
              onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
              placeholder="Your name"
              required
            />
            <Input
              label="Phone"
              value={profile.phone}
              onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
              placeholder="+92 300 0000000"
            />
            <Input
              label="Email"
              value={profile.email}
              readOnly
              hint="Email cannot be changed"
              className="cursor-not-allowed opacity-70"
            />
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-storefront-muted" />
            <CardTitle>Change Password</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={passwords.currentPassword}
              onChange={e => setPasswords(p => ({ ...p, currentPassword: e.target.value }))}
              autoComplete="current-password"
              required
            />
            <Input
              label="New Password"
              type="password"
              value={passwords.newPassword}
              onChange={e => setPasswords(p => ({ ...p, newPassword: e.target.value }))}
              autoComplete="new-password"
              hint="Minimum 6 characters"
              required
            />
            <Button type="submit" disabled={savingPwd}>
              {savingPwd ? 'Updating…' : 'Change Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Address form ─────────────────────────────────────────────────────────────

const EMPTY_ADDR = { label: '', street: '', city: '', province: '', postalCode: '', country: 'Pakistan', phone: '' }

function AddressForm({ initial = EMPTY_ADDR, onSave, onCancel, saving }) {
  const [form, setForm] = useState({ ...initial })
  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }))

  function handleSubmit(e) {
    e.preventDefault()
    onSave(form)
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Input label="Label (e.g. Home, Office)" value={form.label} onChange={set('label')} placeholder="Home" />
      </div>
      <div className="sm:col-span-2">
        <Input label="Street Address" value={form.street} onChange={set('street')} required />
      </div>
      <Input label="City" value={form.city} onChange={set('city')} required />
      <Input label="Province" value={form.province} onChange={set('province')} />
      <Input label="Postal Code" value={form.postalCode} onChange={set('postalCode')} />
      <Input label="Country" value={form.country} onChange={set('country')} />
      <div className="sm:col-span-2">
        <Input label="Phone" value={form.phone} onChange={set('phone')} />
      </div>
      <div className="flex gap-3 sm:col-span-2">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save Address'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

// ─── Addresses Tab ────────────────────────────────────────────────────────────

function AddressesTab() {
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null) // address object being edited
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    api.get('/profile/addresses')
      .then(r => setAddresses(r.data?.addresses ?? r.data ?? []))
      .catch(() => toast.error('Failed to load addresses'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function handleSave(form) {
    setSaving(true)
    try {
      if (editing) {
        await api.patch(`/profile/addresses/${editing.id}`, form)
        toast.success('Address updated')
      } else {
        await api.post('/profile/addresses', form)
        toast.success('Address added')
      }
      setShowForm(false)
      setEditing(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this address?')) return
    try {
      await api.delete(`/profile/addresses/${id}`)
      toast.success('Address removed')
      load()
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Delete failed')
    }
  }

  async function handleSetDefault(id) {
    try {
      await api.patch(`/profile/addresses/${id}`, { isDefault: true })
      toast.success('Default address updated')
      load()
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to set default')
    }
  }

  if (loading) {
    return <div className="h-32 animate-pulse rounded-md bg-storefront-subtle" />
  }

  return (
    <div className="space-y-5 max-w-2xl">
      {!showForm && !editing && (
        <Button onClick={() => setShowForm(true)} variant="outline" size="sm">
          <Plus className="h-4 w-4" /> Add New Address
        </Button>
      )}

      {(showForm || editing) && (
        <Card>
          <CardHeader>
            <CardTitle>{editing ? 'Edit Address' : 'New Address'}</CardTitle>
          </CardHeader>
          <CardContent>
            <AddressForm
              initial={editing ?? EMPTY_ADDR}
              onSave={handleSave}
              onCancel={() => { setShowForm(false); setEditing(null) }}
              saving={saving}
            />
          </CardContent>
        </Card>
      )}

      {addresses.length === 0 && !showForm ? (
        <p className="text-sm text-storefront-muted">No saved addresses yet.</p>
      ) : (
        <ul className="space-y-4">
          {addresses.map(addr => (
            <li key={addr.id}>
              <Card>
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      {addr.label && (
                        <span className="text-sm font-semibold text-storefront-ink">{addr.label}</span>
                      )}
                      {addr.isDefault && (
                        <Badge variant="outline" className="flex items-center gap-1 text-[0.7rem]">
                          <Star className="h-3 w-3" /> Default
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-storefront-muted leading-relaxed">
                      {addr.street}<br />
                      {[addr.city, addr.province, addr.postalCode].filter(Boolean).join(', ')}<br />
                      {addr.country}
                      {addr.phone && <><br />{addr.phone}</>}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!addr.isDefault && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleSetDefault(addr.id)}
                      >
                        <Star className="h-4 w-4" /> Set Default
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => { setEditing(addr); setShowForm(false) }}
                    >
                      <Pencil className="h-4 w-4" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-storefront-sale hover:bg-storefront-sale/10"
                      onClick={() => handleDelete(addr.id)}
                    >
                      <Trash2 className="h-4 w-4" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ─── ProfilePage ──────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const user = useSelector(selectUser)
  const [activeTab, setActiveTab] = useState('dashboard')

  return (
    <div className="min-h-screen bg-storefront-subtle">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {/* Page header */}
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-storefront-ink text-storefront-surface text-xl font-heading font-bold select-none">
            {user?.name?.[0]?.toUpperCase() ?? <User className="h-6 w-6" />}
          </div>
          <div>
            <h1 className="font-heading text-2xl text-storefront-ink">{user?.name ?? 'My Account'}</h1>
            <p className="text-sm text-storefront-muted">{user?.email}</p>
          </div>
        </div>

        {/* Tab nav */}
        <div className="mb-6 flex gap-1 border-b border-storefront-border overflow-x-auto">
          {TABS.map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors whitespace-nowrap
                ${activeTab === key
                  ? 'border-b-2 border-storefront-ink text-storefront-ink'
                  : 'text-storefront-muted hover:text-storefront-ink'
                }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} />
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === 'dashboard' && <DashboardTab />}
        {activeTab === 'account'   && <AccountTab />}
        {activeTab === 'addresses' && <AddressesTab />}
      </div>
    </div>
  )
}
