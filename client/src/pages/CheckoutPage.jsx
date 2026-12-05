import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, ChevronRight, Loader2, MapPin, CreditCard, ClipboardList } from 'lucide-react'
import toast from 'react-hot-toast'

import { selectIsAuthenticated } from '../store/authSlice'
import { selectCartItems, selectCartSummary, selectCartLoading, fetchCart } from '../store/cartSlice'
import api from '../lib/api'

import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card, { CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { imageUrl, optimizeImage } from '../lib/image'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(value) {
  const n = Number(value)
  if (isNaN(n)) return '—'
  return `Rs ${n.toLocaleString('en-PK', { minimumFractionDigits: 0 })}`
}

const STEPS = [
  { id: 1, label: 'Shipping', icon: MapPin },
  { id: 2, label: 'Payment', icon: CreditCard },
  { id: 3, label: 'Review', icon: ClipboardList },
]

// ─── Step Indicator ───────────────────────────────────────────────────────────

function StepIndicator({ current }) {
  return (
    <nav aria-label="Checkout steps" className="flex items-center gap-0 mb-10">
      {STEPS.map((step, idx) => {
        const done = current > step.id
        const active = current === step.id
        const Icon = step.icon

        return (
          <div key={step.id} className="flex items-center gap-0 flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div
                className={[
                  'flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors',
                  done
                    ? 'border-storefront-ink bg-storefront-ink text-storefront-surface'
                    : active
                    ? 'border-storefront-ink bg-storefront-surface text-storefront-ink'
                    : 'border-storefront-border bg-storefront-surface text-storefront-muted',
                ].join(' ')}
              >
                {done ? <CheckCircle2 size={16} /> : <Icon size={16} />}
              </div>
              <span
                className={`text-xs font-semibold ${
                  active ? 'text-storefront-ink' : 'text-storefront-muted'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`flex-1 h-px mx-2 mb-5 ${
                  done ? 'bg-storefront-ink' : 'bg-storefront-border'
                }`}
              />
            )}
          </div>
        )
      })}
    </nav>
  )
}

// ─── Address Card ─────────────────────────────────────────────────────────────

function AddressCard({ address, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(address.id)}
      className={[
        'w-full text-left rounded-sm border-2 p-4 transition-colors',
        selected
          ? 'border-storefront-ink bg-storefront-subtle'
          : 'border-storefront-border hover:border-storefront-charcoal',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="grid gap-0.5 text-sm">
          {address.label && (
            <span className="font-bold text-storefront-ink uppercase tracking-wide text-xs">
              {address.label}
            </span>
          )}
          <span className="text-storefront-ink">{address.street}</span>
          <span className="text-storefront-muted">
            {[address.city, address.state, address.postalCode].filter(Boolean).join(', ')}
          </span>
          <span className="text-storefront-muted">{address.country}</span>
        </div>
        {address.isDefault && (
          <span className="shrink-0 rounded-sm bg-storefront-subtle border border-storefront-border px-2 py-0.5 text-[0.7rem] font-semibold text-storefront-muted uppercase tracking-wide">
            Default
          </span>
        )}
      </div>
    </button>
  )
}

// ─── New Address Form ──────────────────────────────────────────────────────────

const EMPTY_ADDR = {
  label: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'Pakistan',
  isDefault: false,
}

function AddressForm({ value, onChange, errors }) {
  const field = (name) => ({
    value: value[name],
    onChange: (e) => onChange({ ...value, [name]: e.target.value }),
    error: errors?.[name],
  })

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input label="Label (e.g. Home, Office)" placeholder="Home" {...field('label')} />
      <Input
        label="Country"
        placeholder="Pakistan"
        {...field('country')}
      />
      <div className="sm:col-span-2">
        <Input label="Street Address" placeholder="123 Main Street" {...field('street')} />
      </div>
      <Input label="City" placeholder="Lahore" {...field('city')} />
      <Input label="State / Province" placeholder="Punjab" {...field('state')} />
      <Input label="Postal Code" placeholder="54000" {...field('postalCode')} />

      <div className="sm:col-span-2 flex items-center gap-2 mt-1">
        <input
          id="isDefault"
          type="checkbox"
          checked={value.isDefault}
          onChange={(e) => onChange({ ...value, isDefault: e.target.checked })}
          className="h-4 w-4 rounded border-storefront-border accent-storefront-ink"
        />
        <label htmlFor="isDefault" className="text-sm font-semibold text-storefront-ink cursor-pointer">
          Save as default address
        </label>
      </div>
    </div>
  )
}

// ─── Step 1 — Shipping ────────────────────────────────────────────────────────

function ShippingStep({ selectedAddressId, onSelectAddress, newAddress, onNewAddressChange, showForm, onToggleForm, addressErrors }) {
  const [addresses, setAddresses] = useState([])
  const [addrLoading, setAddrLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setAddrLoading(true)
    api
      .get('/profile/addresses')
      .then(({ data }) => {
        if (!alive) return
        const list = data.addresses ?? data ?? []
        setAddresses(list)
      })
      .catch(() => {
        // proceed with no saved addresses
      })
      .finally(() => {
        if (alive) setAddrLoading(false)
      })
    return () => { alive = false }
  }, [])

  if (addrLoading) {
    return (
      <div className="flex items-center gap-2 py-8 text-storefront-muted">
        <Loader2 size={18} className="animate-spin" />
        <span className="text-sm">Loading saved addresses…</span>
      </div>
    )
  }

  return (
    <div className="grid gap-6">
      {addresses.length > 0 && (
        <>
          <div>
            <h3 className="text-sm font-bold text-storefront-ink mb-3 uppercase tracking-wide">
              Saved Addresses
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.map((addr) => (
                <AddressCard
                  key={addr.id}
                  address={addr}
                  selected={selectedAddressId === addr.id}
                  onSelect={onSelectAddress}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleForm}
            className="text-sm font-semibold text-storefront-ink hover:underline self-start"
          >
            {showForm ? '− Use a saved address' : '+ Add a new address'}
          </button>
        </>
      )}

      {(showForm || addresses.length === 0) && (
        <div className="grid gap-4">
          {addresses.length > 0 && (
            <h3 className="text-sm font-bold text-storefront-ink uppercase tracking-wide">
              New Address
            </h3>
          )}
          <AddressForm
            value={newAddress}
            onChange={onNewAddressChange}
            errors={addressErrors}
          />
        </div>
      )}
    </div>
  )
}

// ─── Step 2 — Payment ─────────────────────────────────────────────────────────

function PaymentStep({ method, onMethod, card, onCard, cardErrors }) {
  const field = (name) => ({
    value: card[name],
    onChange: (e) => onCard({ ...card, [name]: e.target.value }),
    error: cardErrors?.[name],
  })

  return (
    <div className="grid gap-6">
      <div>
        <h3 className="text-sm font-bold text-storefront-ink mb-3 uppercase tracking-wide">
          Payment Method
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { value: 'COD', label: 'Cash on Delivery', desc: 'Pay when your order arrives.' },
            { value: 'CARD', label: 'Credit / Debit Card', desc: 'Secure card payment.' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onMethod(opt.value)}
              className={[
                'w-full text-left rounded-sm border-2 p-4 transition-colors',
                method === opt.value
                  ? 'border-storefront-ink bg-storefront-subtle'
                  : 'border-storefront-border hover:border-storefront-charcoal',
              ].join(' ')}
            >
              <p className="font-bold text-sm text-storefront-ink">{opt.label}</p>
              <p className="text-xs text-storefront-muted mt-0.5">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {method === 'CARD' && (
        <div className="grid gap-4">
          <h3 className="text-sm font-bold text-storefront-ink uppercase tracking-wide">
            Card Details
          </h3>
          <Input label="Cardholder Name" placeholder="Ali Ahmed" {...field('cardHolder')} />
          <Input
            label="Card Number"
            placeholder="1234 5678 9012 3456"
            maxLength={19}
            {...field('cardNumber')}
            onChange={(e) => {
              // auto-space every 4 digits
              const raw = e.target.value.replace(/\D/g, '').slice(0, 16)
              const spaced = raw.replace(/(.{4})/g, '$1 ').trim()
              onCard({ ...card, cardNumber: spaced })
            }}
          />
          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Expiry Month"
              placeholder="MM"
              maxLength={2}
              {...field('expiryMonth')}
            />
            <Input
              label="Expiry Year"
              placeholder="YY"
              maxLength={2}
              {...field('expiryYear')}
            />
            <Input
              label="CVV"
              placeholder="123"
              type="password"
              maxLength={4}
              {...field('cvv')}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Step 3 — Review ──────────────────────────────────────────────────────────

function ReviewStep({ items, summary, notes, onNotes }) {
  const subtotal = summary?.subtotal ?? 0
  const discount = summary?.discount ?? 0
  const shippingFee = summary?.shippingFee ?? 0
  const total = summary?.total ?? 0

  return (
    <div className="grid gap-6">
      {/* Items */}
      <div>
        <h3 className="text-sm font-bold text-storefront-ink mb-3 uppercase tracking-wide">
          Items ({items.length})
        </h3>
        <ul className="grid gap-3">
          {items.map((item) => {
            const image = imageUrl(item.product?.images?.[0]) ?? imageUrl(item.product?.image) ?? null
            const name = item.product?.name ?? 'Product'
            return (
              <li key={item.id} className="flex items-center gap-3">
                <div className="h-12 w-10 shrink-0 overflow-hidden rounded-sm bg-storefront-subtle">
                  {image ? (
                    <img src={optimizeImage(image, 200)} alt={name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full bg-storefront-subtle" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-storefront-ink truncate">{name}</p>
                  {item.size && (
                    <p className="text-xs text-storefront-muted">Size: {item.size}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold">{fmt(item.lineTotal)}</p>
                  <p className="text-xs text-storefront-muted">×{item.quantity}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Totals */}
      <div className="grid gap-2 text-sm border-t border-storefront-border pt-4">
        <div className="flex justify-between">
          <span className="text-storefront-muted">Subtotal</span>
          <span className="font-semibold">{fmt(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-storefront-sale">
            <span>Discount</span>
            <span className="font-semibold">−{fmt(discount)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-storefront-muted">Shipping</span>
          <span className="font-semibold">
            {shippingFee === 0 ? 'Free' : fmt(shippingFee)}
          </span>
        </div>
        <div className="flex justify-between text-base border-t border-storefront-border pt-2 mt-1">
          <span className="font-bold">Total</span>
          <span className="font-bold">{fmt(total)}</span>
        </div>
      </div>

      {/* Notes */}
      <div className="grid gap-1.5">
        <label htmlFor="order-notes" className="text-sm font-semibold text-storefront-ink">
          Order Notes <span className="text-storefront-muted font-normal">(optional)</span>
        </label>
        <textarea
          id="order-notes"
          value={notes}
          onChange={(e) => onNotes(e.target.value)}
          placeholder="Any special instructions for your order…"
          rows={3}
          className="w-full box-border rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2.5 text-sm text-storefront-ink placeholder:text-storefront-placeholder resize-none focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink transition-colors"
        />
      </div>
    </div>
  )
}

// ─── CheckoutPage ─────────────────────────────────────────────────────────────

export default function CheckoutPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const isAuthenticated = useSelector(selectIsAuthenticated)
  const items = useSelector(selectCartItems)
  const summary = useSelector(selectCartSummary)
  const cartLoading = useSelector(selectCartLoading)

  // Guard: not authed
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' }, replace: true })
    }
  }, [isAuthenticated, navigate])

  // Fetch cart if needed
  useEffect(() => {
    if (isAuthenticated) dispatch(fetchCart())
  }, [isAuthenticated, dispatch])

  // Guard: empty cart (after cart is loaded)
  useEffect(() => {
    if (!cartLoading && items.length === 0 && isAuthenticated) {
      navigate('/cart', { replace: true })
    }
  }, [cartLoading, items.length, isAuthenticated, navigate])

  // ── Wizard state ────────────────────────────────────────────────────────────
  const [step, setStep] = useState(1)

  // Step 1 — Shipping
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [showNewAddrForm, setShowNewAddrForm] = useState(false)
  const [newAddress, setNewAddress] = useState(EMPTY_ADDR)
  const [addressErrors, setAddressErrors] = useState({})

  // Step 2 — Payment
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [cardDetails, setCardDetails] = useState({
    cardHolder: '',
    cardNumber: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: '',
  })
  const [cardErrors, setCardErrors] = useState({})

  // Step 3 — Review
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  // ── Validation ──────────────────────────────────────────────────────────────

  function validateShipping() {
    // If an existing address is selected and the form is hidden, it's valid
    if (selectedAddressId && !showNewAddrForm) return true

    const errs = {}
    if (!newAddress.street.trim()) errs.street = 'Street address is required'
    if (!newAddress.city.trim()) errs.city = 'City is required'
    if (!newAddress.country.trim()) errs.country = 'Country is required'
    setAddressErrors(errs)
    return Object.keys(errs).length === 0
  }

  function validatePayment() {
    if (paymentMethod === 'COD') return true
    const errs = {}
    if (!cardDetails.cardHolder.trim()) errs.cardHolder = 'Name on card is required'
    const digits = cardDetails.cardNumber.replace(/\s/g, '')
    if (digits.length < 13 || digits.length > 16) errs.cardNumber = 'Enter a valid card number'
    if (!/^\d{1,2}$/.test(cardDetails.expiryMonth) || Number(cardDetails.expiryMonth) > 12)
      errs.expiryMonth = 'Invalid month'
    if (!/^\d{2}$/.test(cardDetails.expiryYear)) errs.expiryYear = 'Invalid year'
    if (!/^\d{3,4}$/.test(cardDetails.cvv)) errs.cvv = 'Invalid CVV'
    setCardErrors(errs)
    return Object.keys(errs).length === 0
  }

  function handleNext() {
    if (step === 1 && !validateShipping()) return
    if (step === 2 && !validatePayment()) return
    setStep((s) => s + 1)
  }

  function handleBack() {
    setStep((s) => s - 1)
  }

  // ── Place Order ─────────────────────────────────────────────────────────────

  async function handlePlaceOrder() {
    setSubmitError(null)
    setSubmitting(true)

    // Determine address payload
    const usingExistingAddress = selectedAddressId && !showNewAddrForm
    const payload = {
      paymentMethod,
      notes: notes.trim() || undefined,
    }

    if (usingExistingAddress) {
      payload.addressId = selectedAddressId
    } else {
      payload.shippingAddress = { ...newAddress }
      payload.saveAddress = newAddress.isDefault
    }

    if (paymentMethod === 'CARD') {
      payload.cardDetails = {
        cardHolder: cardDetails.cardHolder,
        cardNumber: cardDetails.cardNumber.replace(/\s/g, ''),
        expiryMonth: cardDetails.expiryMonth,
        expiryYear: cardDetails.expiryYear,
        cvv: cardDetails.cvv,
      }
    }

    try {
      const { data } = await api.post('/orders', payload)
      const orderId = data.order?.id ?? data.id ?? data.orderId
      toast.success('Order placed successfully!')
      navigate(`/orders/${orderId}`)
    } catch (err) {
      const msg = err.response?.data?.message ?? 'Failed to place order. Please try again.'
      setSubmitError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // ── Render guards ───────────────────────────────────────────────────────────

  if (!isAuthenticated) return null
  if (cartLoading && items.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="flex items-center justify-center py-24 text-storefront-muted gap-2">
          <Loader2 size={20} className="animate-spin" />
          <span className="text-sm">Loading cart…</span>
        </div>
      </main>
    )
  }
  if (!cartLoading && items.length === 0) return null

  // ── Main render ─────────────────────────────────────────────────────────────

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-storefront-ink mb-8">Checkout</h1>

      <StepIndicator current={step} />

      <Card>
        <CardHeader className="border-b border-storefront-border">
          <CardTitle className="flex items-center gap-2 text-base">
            {step === 1 && <><MapPin size={18} /> Shipping Address</>}
            {step === 2 && <><CreditCard size={18} /> Payment Method</>}
            {step === 3 && <><ClipboardList size={18} /> Review Order</>}
          </CardTitle>
        </CardHeader>

        <CardContent className="pt-6">
          {step === 1 && (
            <ShippingStep
              selectedAddressId={selectedAddressId}
              onSelectAddress={(id) => {
                setSelectedAddressId(id)
                setShowNewAddrForm(false)
              }}
              newAddress={newAddress}
              onNewAddressChange={setNewAddress}
              showForm={showNewAddrForm}
              onToggleForm={() => {
                setShowNewAddrForm((v) => !v)
                if (!showNewAddrForm) setSelectedAddressId(null)
              }}
              addressErrors={addressErrors}
            />
          )}

          {step === 2 && (
            <PaymentStep
              method={paymentMethod}
              onMethod={setPaymentMethod}
              card={cardDetails}
              onCard={setCardDetails}
              cardErrors={cardErrors}
            />
          )}

          {step === 3 && (
            <ReviewStep
              items={items}
              summary={summary}
              notes={notes}
              onNotes={setNotes}
            />
          )}

          {/* Error banner */}
          {submitError && (
            <p className="mt-4 rounded-sm bg-red-50 border border-storefront-danger px-4 py-3 text-sm text-storefront-danger">
              {submitError}
            </p>
          )}
        </CardContent>

        {/* Navigation footer */}
        <div className="flex items-center justify-between gap-3 px-5 pb-5 pt-2 border-t border-storefront-border">
          {step > 1 ? (
            <Button variant="outline" onClick={handleBack} disabled={submitting}>
              ← Back
            </Button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <Button onClick={handleNext} className="ml-auto">
              Continue <ChevronRight size={16} />
            </Button>
          ) : (
            <Button
              onClick={handlePlaceOrder}
              disabled={submitting}
              className="ml-auto min-w-36"
            >
              {submitting ? (
                <><Loader2 size={16} className="animate-spin" /> Placing Order…</>
              ) : (
                'Place Order'
              )}
            </Button>
          )}
        </div>
      </Card>
    </main>
  )
}
