import React, { Suspense, useEffect } from 'react'
import { Routes, Route, Outlet } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Toaster } from 'react-hot-toast'

import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

import { fetchMe } from './store/authSlice'
import { fetchWishlist } from './store/wishlistSlice'
import { fetchCart } from './store/cartSlice'
import { selectIsAuthenticated } from './store/authSlice'
import { cachedGet } from './lib/api'
import { loadCatalog } from './lib/catalog'

// ─── Lazy page imports ────────────────────────────────────────────────────────
const HomePage          = React.lazy(() => import('./pages/HomePage'))
const ProductsPage      = React.lazy(() => import('./pages/ProductsPage'))
const ProductDetailPage = React.lazy(() => import('./pages/ProductDetailPage'))
const CartPage          = React.lazy(() => import('./pages/CartPage'))
const CheckoutPage      = React.lazy(() => import('./pages/CheckoutPage'))
const OrdersPage        = React.lazy(() => import('./pages/OrdersPage'))
const OrderDetailPage   = React.lazy(() => import('./pages/OrderDetailPage'))
const WishlistPage      = React.lazy(() => import('./pages/WishlistPage'))
const ProfilePage       = React.lazy(() => import('./pages/ProfilePage'))
const LoginPage         = React.lazy(() => import('./pages/LoginPage'))
const RegisterPage      = React.lazy(() => import('./pages/RegisterPage'))
const NotFoundPage      = React.lazy(() => import('./pages/NotFoundPage'))

// Admin pages
const AdminLayout        = React.lazy(() => import('./pages/admin/AdminLayout'))
const AdminDashboardPage = React.lazy(() => import('./pages/admin/AdminDashboardPage'))
const AdminOrdersPage    = React.lazy(() => import('./pages/admin/AdminOrdersPage'))
const AdminProductsPage  = React.lazy(() => import('./pages/admin/AdminProductsPage'))
const AdminUsersPage     = React.lazy(() => import('./pages/admin/AdminUsersPage'))
const AdminReviewsPage   = React.lazy(() => import('./pages/admin/AdminReviewsPage'))

// ─── Full-page loading fallback ───────────────────────────────────────────────
function PageSpinner() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <span className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-storefront-border border-t-storefront-sale" />
    </div>
  )
}

// ─── Root layout: Navbar + page content + Footer ─────────────────────────────
function RootLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const dispatch = useDispatch()
  const isAuthenticated = useSelector(selectIsAuthenticated)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      dispatch(fetchMe()).then(() => {
        dispatch(fetchCart())
        dispatch(fetchWishlist())
      })
    }
  }, [dispatch]) // eslint-disable-line react-hooks/exhaustive-deps

  // Warm up likely next pages once the browser is idle: code chunks and the default
  // catalogue data (cached by cachedGet), so Home -> Products feels instant.
  useEffect(() => {
    const warm = () => {
      import('./pages/ProductsPage')
      import('./pages/ProductDetailPage')
      import('./pages/CartPage')
      loadCatalog().catch(() => {})
      cachedGet('/categories').catch(() => {})
      cachedGet('/brands').catch(() => {})
    }
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const id = idle(warm, { timeout: 4000 })
    return () => cancel(id)
  }, [])

  useEffect(() => {
    // Runs on login/register (token set) and on logout (state is cleared by the slices)
    if (isAuthenticated) {
      dispatch(fetchCart())
      dispatch(fetchWishlist())
    }
  }, [isAuthenticated, dispatch])

  return (
    <>
      <Toaster position="top-right" />

      <Suspense fallback={<PageSpinner />}>
        <Routes>
          {/* ── Public layout routes ─────────────────────────────────────── */}
          <Route element={<RootLayout />}>
            <Route index element={<HomePage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="products/:slug" element={<ProductDetailPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />

            {/* ── Protected routes ──────────────────────────────────────── */}
            <Route
              path="checkout"
              element={
                <ProtectedRoute>
                  <CheckoutPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="orders"
              element={
                <ProtectedRoute>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="orders/:id"
              element={
                <ProtectedRoute>
                  <OrderDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="wishlist"
              element={
                <ProtectedRoute>
                  <WishlistPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            {/* ── 404 ───────────────────────────────────────────────────── */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* ── Admin routes (own layout, no shared Navbar/Footer) ────────── */}
          <Route
            path="admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route
              index
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="dashboard"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="orders"
              element={
                <AdminRoute>
                  <AdminOrdersPage />
                </AdminRoute>
              }
            />
            <Route
              path="products"
              element={
                <AdminRoute>
                  <AdminProductsPage />
                </AdminRoute>
              }
            />
            <Route
              path="users"
              element={
                <AdminRoute>
                  <AdminUsersPage />
                </AdminRoute>
              }
            />
            <Route
              path="reviews"
              element={
                <AdminRoute>
                  <AdminReviewsPage />
                </AdminRoute>
              }
            />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}
