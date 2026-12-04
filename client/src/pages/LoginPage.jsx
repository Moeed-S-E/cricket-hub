import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'

import {
  loginUser,
  clearError,
  selectIsAuthenticated,
  selectAuthLoading,
} from '../store/authSlice'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card, { CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card'

export default function LoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()

  const isAuthenticated = useSelector(selectIsAuthenticated)
  const loading = useSelector(selectAuthLoading)

  const from = location.state?.from?.pathname ?? '/'

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true })
    }
  }, [isAuthenticated, navigate])

  // Clear any stale auth errors when this page mounts
  useEffect(() => {
    dispatch(clearError())
  }, [dispatch])

  const [fields, setFields] = useState({ email: '', password: '' })
  // fieldErrors holds per-field messages from API error.details
  const [fieldErrors, setFieldErrors] = useState({})

  function handleChange(e) {
    const { name, value } = e.target
    setFields((prev) => ({ ...prev, [name]: value }))
    // Clear the field error as the user types
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFieldErrors({})

    const result = await dispatch(loginUser({ email: fields.email, password: fields.password }))

    if (loginUser.fulfilled.match(result)) {
      navigate(from, { replace: true })
    } else {
      const payload = result.payload

      // payload may be a string message or an object with a `details` array
      // details shape: [{ field: 'email', message: '...' }, ...]
      if (payload?.details && Array.isArray(payload.details)) {
        const mapped = {}
        for (const detail of payload.details) {
          if (detail.field) mapped[detail.field] = detail.message
        }
        setFieldErrors(mapped)
      } else {
        const message = typeof payload === 'string' ? payload : 'Login failed. Please try again.'
        toast.error(message)
      }
    }
  }

  return (
    <div className="min-h-screen bg-storefront-subtle flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="mb-8 text-center">
          <span
            className="font-heading text-4xl tracking-wide text-storefront-sale uppercase"
            aria-label="CricketHub"
          >
            Cricket<span className="text-storefront-ink">Hub</span>
          </span>
          <p className="mt-2 text-sm text-storefront-muted">Your one-stop cricket equipment store</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign in to your account</CardTitle>
            <CardDescription>Enter your credentials below to continue</CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="grid gap-5">
              <Input
                label="Email address"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={fields.email}
                onChange={handleChange}
                error={fieldErrors.email}
                required
              />

              <Input
                label="Password"
                type="password"
                name="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={fields.password}
                onChange={handleChange}
                error={fieldErrors.password}
                required
              />

              <Button
                type="submit"
                variant="sale"
                size="lg"
                className="w-full mt-1"
                disabled={loading}
              >
                {loading ? 'Signing in…' : 'Login'}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-storefront-muted">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-storefront-sale hover:underline"
              >
                Create one
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
