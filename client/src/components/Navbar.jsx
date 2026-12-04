import { useState, useRef, useEffect } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Search, ShoppingCart, UserRound, Menu, X } from 'lucide-react'

import Input from './ui/Input'
import { selectUser, selectIsAuthenticated, selectIsAdmin } from '../store/authSlice'
import { selectCartItemCount } from '../store/cartSlice'
import { logoutUser } from '../store/authSlice'

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products' },
]

export default function Navbar() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const user = useSelector(selectUser)
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const isAdmin = useSelector(selectIsAdmin)
  const itemCount = useSelector(selectCartItemCount)

  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)

  // Close user menu when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [navigate])

  function handleSearch(e) {
    e.preventDefault()
    const q = new FormData(e.currentTarget).get('q')?.toString().trim()
    if (q) navigate(`/products?q=${encodeURIComponent(q)}`)
    else navigate('/products')
  }

  function handleLogout() {
    setUserMenuOpen(false)
    setMobileOpen(false)
    dispatch(logoutUser())
  }

  const activeLinkClass = ({ isActive }) =>
    isActive
      ? 'text-storefront-sale font-semibold'
      : 'transition-colors hover:text-storefront-accent'

  return (
    <>
      <header className="bg-storefront-surface px-5 py-4 text-storefront-ink shadow-md shadow-storefront-border">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-7xl items-center justify-between gap-6"
        >
          {/* ── Logo ──────────────────────────────────────────────────── */}
          <Link to="/" aria-label="CricketHub home" className="shrink-0">
            <img src="/logo.webp" alt="CricketHub Logo" className="h-12 w-auto" />
          </Link>

          {/* ── Desktop nav links ──────────────────────────────────────── */}
          <div className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={activeLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          {/* ── Right-side controls ────────────────────────────────────── */}
          <div className="flex items-center gap-4">
            {/* Search (desktop) */}
            <form
              onSubmit={handleSearch}
              role="search"
              className="hidden items-center rounded-full border border-current/20 px-3 py-2 focus-within:border-current/50 sm:flex"
            >
              <Input
                variant="search"
                type="search"
                name="q"
                placeholder="Search products..."
                aria-label="Search products"
                className="w-32 sm:w-48"
              />
              <button
                type="submit"
                aria-label="Search"
                className="ml-2 shrink-0 transition-colors hover:text-storefront-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Search size={19} aria-hidden="true" />
              </button>
            </form>

            {/* Cart icon with badge */}
            <Link
              to="/cart"
              aria-label={itemCount > 0 ? `Cart, ${itemCount} items` : 'Cart'}
              className="relative transition-colors hover:text-storefront-accent"
            >
              <ShoppingCart size={22} aria-hidden="true" />
              {itemCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-storefront-sale text-[11px] font-bold leading-none text-white"
                >
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </Link>

            {/* User menu */}
            <div ref={userMenuRef} className="relative">
              <button
                onClick={() => setUserMenuOpen((o) => !o)}
                aria-label="Open profile menu"
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
                className="flex cursor-pointer items-center transition-colors hover:text-storefront-accent"
              >
                <UserRound size={22} aria-hidden="true" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-3 min-w-44 rounded-lg bg-white py-2 text-storefront-ink shadow-lg ring-1 ring-black/5"
                >
                  {isAuthenticated ? (
                    <>
                      {/* User name header */}
                      <div className="border-b border-black/5 px-4 pb-2 pt-1">
                        <p className="truncate text-sm font-semibold">{user?.name ?? 'Account'}</p>
                        {user?.email && (
                          <p className="truncate text-xs text-storefront-muted">{user.email}</p>
                        )}
                      </div>

                      {isAdmin && (
                        <Link
                          to="/admin"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="block px-4 py-2 text-sm font-medium text-storefront-sale hover:bg-black/5"
                        >
                          Admin Dashboard
                        </Link>
                      )}

                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm hover:bg-black/5"
                      >
                        Profile
                      </Link>
                      <Link
                        to="/orders"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm hover:bg-black/5"
                      >
                        Orders
                      </Link>
                      <Link
                        to="/wishlist"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm hover:bg-black/5"
                      >
                        Wishlist
                      </Link>

                      <div className="mt-1 border-t border-black/5 pt-1">
                        <button
                          role="menuitem"
                          onClick={handleLogout}
                          className="block w-full px-4 py-2 text-left text-sm text-red-500 hover:bg-black/5"
                        >
                          Logout
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm hover:bg-black/5"
                      >
                        Login
                      </Link>
                      <Link
                        to="/register"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm hover:bg-black/5"
                      >
                        Register
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="flex items-center transition-colors hover:text-storefront-accent md:hidden"
            >
              {mobileOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
            </button>
          </div>
        </nav>
      </header>

      {/* ── Mobile drawer ──────────────────────────────────────────────────── */}
      {mobileOpen && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 z-40 bg-black/30 md:hidden"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />

          {/* Drawer panel */}
          <div className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col bg-storefront-surface shadow-xl md:hidden">
            <div className="flex items-center justify-between border-b border-storefront-border px-5 py-4">
              <span className="font-heading text-lg font-bold text-storefront-ink">Menu</span>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="text-storefront-muted hover:text-storefront-ink"
              >
                <X size={22} />
              </button>
            </div>

            {/* Mobile search */}
            <div className="border-b border-storefront-border px-5 py-3">
              <form onSubmit={handleSearch} role="search" className="flex items-center gap-2">
                <Input
                  variant="search"
                  type="search"
                  name="q"
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="flex-1"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="text-storefront-muted hover:text-storefront-accent"
                >
                  <Search size={18} />
                </button>
              </form>
            </div>

            {/* Mobile nav links */}
            <nav className="flex flex-col px-5 py-4" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    [
                      'block py-2.5 text-base font-medium',
                      isActive ? 'text-storefront-sale' : 'text-storefront-ink hover:text-storefront-accent',
                    ].join(' ')
                  }
                >
                  {link.label}
                </NavLink>
              ))}

              <div className="mt-3 border-t border-storefront-border pt-3">
                {isAuthenticated ? (
                  <>
                    {user?.name && (
                      <p className="mb-2 text-sm font-semibold text-storefront-ink">{user.name}</p>
                    )}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="block py-2.5 text-base font-medium text-storefront-sale hover:text-storefront-accent"
                      >
                        Admin Dashboard
                      </Link>
                    )}
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="block py-2.5 text-base font-medium text-storefront-ink hover:text-storefront-accent"
                    >
                      Profile
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setMobileOpen(false)}
                      className="block py-2.5 text-base font-medium text-storefront-ink hover:text-storefront-accent"
                    >
                      Orders
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setMobileOpen(false)}
                      className="block py-2.5 text-base font-medium text-storefront-ink hover:text-storefront-accent"
                    >
                      Wishlist
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="mt-2 block py-2.5 text-base font-medium text-red-500 hover:text-red-600"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="block py-2.5 text-base font-medium text-storefront-ink hover:text-storefront-accent"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="block py-2.5 text-base font-medium text-storefront-ink hover:text-storefront-accent"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        </>
      )}
    </>
  )
}
