import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'

import {
  registerUser,
  clearError,
  selectIsAuthenticated,
  selectAuthLoading,
} from '../store/authSlice'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card, { CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card'

export default function RegisterPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const isAuthenticated = useSelector(selectIsAuthenticated)
  const loading = useSelector(selectAuthLoading)

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true })
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    dispatch(clearError())
  }, [dispatch])

  const [fields, setFields] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})

  function handleChange(e) {
    const { name, value } = e.target
    setFields((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFieldErrors({})

    const result = await dispatch(registerUser(fields))

    if (registerUser.fulfilled.match(result)) {
      toast.success('Account created! Welcome to CricketHub.')
      navigate('/', { replace: true })
    } else {
      const payload = result.payload

      if (payload?.details && Array.isArray(payload.details)) {
        const mapped = {}
        for (const detail of payload.details) {
          if (detail.field) mapped[detail.field] = detail.message
        }
        setFieldErrors(mapped)
      } else {
        const message =
          typeof payload === 'string' ? payload : 'Registration failed. Please try again.'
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
            <CardTitle>Create your account</CardTitle>
            <CardDescription>Fill in the details below to get started</CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="grid gap-5">
              <Input
                label="Full name"
                type="text"
                name="name"
                autoComplete="name"
                placeholder="John Smith"
                value={fields.name}
                onChange={handleChange}
                error={fieldErrors.name}
                required
              />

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
                autoComplete="new-password"
                placeholder="Min. 8 characters"
                value={fields.password}
                onChange={handleChange}
                error={fieldErrors.password}
                required
              />

              <Input
                label="Phone number"
                type="tel"
                name="phone"
                autoComplete="tel"
                placeholder="+92 300 0000000"
                value={fields.phone}
                onChange={handleChange}
                error={fieldErrors.phone}
              />

              <Button
                type="submit"
                variant="sale"
                size="lg"
                className="w-full mt-1"
                disabled={loading}
              >
                {loading ? 'Creating account…' : 'Create Account'}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-storefront-muted">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-storefront-sale hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
