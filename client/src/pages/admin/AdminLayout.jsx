import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Star,
  Menu,
  X,
  LogOut,
  ChevronRight,
} from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { logoutUser } from '../../store/authSlice'
import { selectUser } from '../../store/authSlice'

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
]

function SidebarLink({ item, collapsed, onClick }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        [
          'flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-semibold transition-colors duration-150',
          isActive
            ? 'bg-storefront-sale text-storefront-surface'
            : 'text-storefront-muted hover:bg-storefront-subtle hover:text-storefront-ink',
          collapsed ? 'justify-center' : '',
        ].join(' ')
      }
      title={collapsed ? item.label : undefined}
    >
      <Icon size={18} className="shrink-0" aria-hidden="true" />
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  )
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(selectUser)

  function handleLogout() {
    dispatch(logoutUser()).then(() => navigate('/login'))
  }

  return (
    <div className="flex min-h-screen bg-storefront-subtle">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 flex flex-col bg-storefront-surface border-r border-storefront-border transition-all duration-200',
          // Mobile: slide in/out
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:static lg:translate-x-0',
          // Desktop: collapsible width
          collapsed ? 'lg:w-16' : 'lg:w-56',
          // Mobile always full-width sidebar
          'w-56',
        ].join(' ')}
      >
        {/* Logo / header */}
        <div className="flex items-center justify-between gap-2 border-b border-storefront-border px-3 py-4">
          {!collapsed && (
            <span className="font-heading text-lg font-bold tracking-wide text-storefront-ink">
              CricketHub
            </span>
          )}
          {/* Desktop collapse toggle */}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex items-center justify-center rounded-sm p-1.5 text-storefront-muted hover:bg-storefront-subtle hover:text-storefront-ink transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronRight
              size={16}
              className={`transition-transform duration-200 ${collapsed ? '' : 'rotate-180'}`}
            />
          </button>
          {/* Mobile close */}
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden flex items-center justify-center rounded-sm p-1.5 text-storefront-muted hover:bg-storefront-subtle"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 flex flex-col gap-0.5" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => (
            <SidebarLink
              key={item.to}
              item={item}
              collapsed={collapsed}
              onClick={() => setSidebarOpen(false)}
            />
          ))}
        </nav>

        {/* User + logout */}
        <div className="border-t border-storefront-border px-2 py-3">
          {!collapsed && user && (
            <p className="mb-2 truncate px-3 text-xs text-storefront-muted">
              {user.name ?? user.email}
            </p>
          )}
          <button
            onClick={handleLogout}
            className={[
              'flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-semibold text-storefront-muted transition-colors hover:bg-storefront-subtle hover:text-storefront-ink',
              collapsed ? 'justify-center' : '',
            ].join(' ')}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut size={18} className="shrink-0" aria-hidden="true" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-storefront-border bg-storefront-surface px-4 py-3 lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-sm p-1.5 text-storefront-muted hover:bg-storefront-subtle hover:text-storefront-ink transition-colors"
            aria-label="Open sidebar"
          >
            <Menu size={22} />
          </button>
          <span className="font-heading text-base font-bold text-storefront-ink">Admin</span>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
