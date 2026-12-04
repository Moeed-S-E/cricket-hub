import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'

import {
  selectIsAuthenticated,
  selectIsAdmin,
  selectAuthLoading,
} from '../store/authSlice'

/**
 * Wraps any route that requires authentication.
 *
 * Props
 * ─────
 * children    — the protected content to render
 * requireAdmin — when true, also requires the user to have role === 'admin';
 *                non-admins are redirected to /
 */
export default function ProtectedRoute({ children, requireAdmin = false }) {
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const isAdmin = useSelector(selectIsAdmin)
  const loading = useSelector(selectAuthLoading)
  const location = useLocation()

  // fetchMe is in-flight — show a full-page spinner rather than flashing a redirect
  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-storefront-subtle"
        aria-label="Loading"
      >
        <span className="inline-block h-10 w-10 rounded-full border-4 border-storefront-border border-t-storefront-sale animate-spin" />
      </div>
    )
  }

  // Not logged in → send to /login, preserve where they were trying to go
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Logged in but not an admin → send to home
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />
  }

  return children
}
