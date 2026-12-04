import ProtectedRoute from './ProtectedRoute'

/**
 * Convenience wrapper for routes that require an authenticated admin.
 * Equivalent to <ProtectedRoute requireAdmin={true}>.
 */
export default function AdminRoute({ children }) {
  return <ProtectedRoute requireAdmin>{children}</ProtectedRoute>
}
