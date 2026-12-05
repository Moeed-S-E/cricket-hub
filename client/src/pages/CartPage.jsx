import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Trash2, Plus, Minus, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

import {
  fetchCart,
  removeCartItem,
  updateCartItem,
  clearCart,
  selectCartItems,
  selectCartSummary,
  selectCartLoading,
} from '../store/cartSlice'
import { selectIsAuthenticated } from '../store/authSlice'

import Button from '../components/ui/Button'
import Card, { CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { imageUrl, optimizeImage } from '../lib/image'

// ─── Helpers ────────────────────────────────────────────────────────────────

function fmt(value) {
  const n = Number(value)
  if (isNaN(n)) return '—'
  return `Rs ${n.toLocaleString('en-PK', { minimumFractionDigits: 0 })}`
}

// ─── Cart Item Row ───────────────────────────────────────────────────────────

function CartRow({ item, onQuantityChange, onRemove, busy }) {
  const { id, product, size, quantity, unitPrice, lineTotal } = item

  // quantity controls — disabled while any request for this item is in flight
  const dec = () => {
    if (quantity <= 1) {
      onRemove(id)
    } else {
      onQuantityChange(id, quantity - 1)
    }
  }
  const inc = () => onQuantityChange(id, quantity + 1)

  const image = imageUrl(product?.images?.[0]) ?? imageUrl(product?.image) ?? null
  const name = product?.name ?? 'Product'
  const slug = product?.slug ?? product?.id ?? ''

  return (
    <li className="flex gap-4 py-5 border-b border-storefront-border last:border-0">
      {/* Image */}
      <div className="relative shrink-0 h-24 w-20 overflow-hidden rounded-sm bg-storefront-subtle">
        {image ? (
          <img src={optimizeImage(image, 200)} alt={name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-storefront-muted">
            <ShoppingBag size={28} />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col gap-1 min-w-0">
        <Link
          to={`/products/${slug}`}
          className="font-semibold text-storefront-ink leading-snug hover:underline truncate"
        >
          {name}
        </Link>
        {size && (
          <span className="text-xs text-storefront-muted uppercase tracking-wide">
            Size: {size}
          </span>
        )}
        <span className="text-sm text-storefront-muted">{fmt(unitPrice)} each</span>

        {/* Quantity controls — shown below details on mobile */}
        <div className="mt-auto flex items-center gap-3 pt-2">
          <div className="flex items-center rounded-sm border border-storefront-border overflow-hidden">
            <button
              onClick={dec}
              disabled={busy}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center text-storefront-ink hover:bg-storefront-subtle disabled:opacity-40 transition-colors"
            >
              <Minus size={14} />
            </button>
            <span className="w-8 text-center text-sm font-semibold select-none">
              {busy ? <Loader2 size={12} className="animate-spin mx-auto" /> : quantity}
            </span>
            <button
              onClick={inc}
              disabled={busy}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center text-storefront-ink hover:bg-storefront-subtle disabled:opacity-40 transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>

          <button
            onClick={() => onRemove(id)}
            disabled={busy}
            aria-label="Remove item"
            className="ml-auto flex items-center gap-1 text-xs text-storefront-muted hover:text-storefront-danger disabled:opacity-40 transition-colors"
          >
            <Trash2 size={14} />
            <span className="hidden sm:inline">Remove</span>
          </button>
        </div>
      </div>

      {/* Line total — right aligned on desktop */}
      <div className="hidden sm:flex shrink-0 items-start pt-1 w-24 justify-end">
        <span className="font-semibold text-storefront-ink">{fmt(lineTotal)}</span>
      </div>
    </li>
  )
}

// ─── Order Summary Card ──────────────────────────────────────────────────────

function OrderSummary({ summary, onCheckout, onClear, clearing }) {
  const subtotal = summary?.subtotal ?? 0
  const discount = summary?.discount ?? 0
  const shippingFee = summary?.shippingFee ?? 0
  const total = summary?.total ?? 0

  const [confirmClear, setConfirmClear] = useState(false)

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    onClear()
    setConfirmClear(false)
  }

  return (
    <Card className="sticky top-4">
      <CardHeader>
        <CardTitle>Order Summary</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="grid gap-2 text-sm">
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
          <div className="my-1 border-t border-storefront-border" />
          <div className="flex justify-between text-base">
            <span className="font-bold">Total</span>
            <span className="font-bold">{fmt(total)}</span>
          </div>
        </div>

        <Button className="w-full mt-2" onClick={onCheckout}>
          Proceed to Checkout
        </Button>

        <Button
          variant={confirmClear ? 'sale' : 'outline'}
          size="sm"
          className="w-full"
          onClick={handleClear}
          disabled={clearing}
        >
          {clearing ? (
            <><Loader2 size={14} className="animate-spin" /> Clearing…</>
          ) : confirmClear ? (
            'Confirm Clear Cart'
          ) : (
            'Clear Cart'
          )}
        </Button>

        {confirmClear && (
          <button
            className="text-xs text-center text-storefront-muted hover:underline"
            onClick={() => setConfirmClear(false)}
          >
            Cancel
          </button>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyCart() {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-24 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-storefront-subtle text-storefront-muted">
        <ShoppingBag size={40} />
      </div>
      <div>
        <p className="text-lg font-semibold text-storefront-ink">Your cart is empty</p>
        <p className="mt-1 text-sm text-storefront-muted">
          Add some products to get started.
        </p>
      </div>
      <Button as={Link} to="/products">
        <Link to="/products" className="text-inherit no-underline">
          Browse Products
        </Link>
      </Button>
    </div>
  )
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function CartSkeleton() {
  return (
    <div className="animate-pulse grid gap-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-4 py-5 border-b border-storefront-border">
          <div className="h-24 w-20 rounded-sm bg-storefront-subtle" />
          <div className="flex-1 grid gap-2">
            <div className="h-4 w-2/3 rounded bg-storefront-subtle" />
            <div className="h-3 w-1/3 rounded bg-storefront-subtle" />
            <div className="h-3 w-1/4 rounded bg-storefront-subtle" />
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── CartPage ────────────────────────────────────────────────────────────────

export default function CartPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const items = useSelector(selectCartItems)
  const summary = useSelector(selectCartSummary)
  const loading = useSelector(selectCartLoading)
  const isAuthenticated = useSelector(selectIsAuthenticated)

  // Per-item busy tracking (optimistic UI while PATCH/DELETE is in-flight)
  const [busyItems, setBusyItems] = useState(new Set())
  const [clearing, setClearing] = useState(false)

  useEffect(() => {
    dispatch(fetchCart())
  }, [dispatch])

  const setBusy = (id) => setBusyItems((s) => new Set(s).add(id))
  const clearBusy = (id) => setBusyItems((s) => { const n = new Set(s); n.delete(id); return n })

  const handleQuantityChange = async (itemId, quantity) => {
    setBusy(itemId)
    try {
      if (quantity === 0) {
        await dispatch(removeCartItem(itemId)).unwrap()
        toast.success('Item removed')
      } else {
        await dispatch(updateCartItem({ itemId, quantity })).unwrap()
      }
    } catch (err) {
      toast.error(err ?? 'Failed to update item')
    } finally {
      clearBusy(itemId)
    }
  }

  const handleRemove = async (itemId) => {
    setBusy(itemId)
    try {
      await dispatch(removeCartItem(itemId)).unwrap()
      toast.success('Item removed')
    } catch (err) {
      toast.error(err ?? 'Failed to remove item')
    } finally {
      clearBusy(itemId)
    }
  }

  const handleClear = async () => {
    setClearing(true)
    try {
      await dispatch(clearCart()).unwrap()
      toast.success('Cart cleared')
    } catch (err) {
      toast.error(err ?? 'Failed to clear cart')
    } finally {
      setClearing(false)
    }
  }

  const handleCheckout = () => {
    if (!isAuthenticated) {
      toast.error('Please log in to checkout')
      navigate('/login', { state: { from: '/checkout' } })
      return
    }
    navigate('/checkout')
  }

  // Initial loading (no items loaded yet)
  if (loading && items.length === 0) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-2xl font-bold text-storefront-ink mb-8">Shopping Cart</h1>
        <CartSkeleton />
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-storefront-ink mb-8">Shopping Cart</h1>

      {items.length === 0 ? (
        <EmptyCart />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* Items list */}
          <Card>
            <CardContent className="p-0">
              {/* Table header — desktop only */}
              <div className="hidden sm:grid grid-cols-[1fr_auto] gap-4 px-5 pt-4 pb-2 text-xs font-semibold uppercase tracking-widest text-storefront-muted border-b border-storefront-border">
                <span>Product</span>
                <span>Total</span>
              </div>

              <ul className="px-5 divide-y-0">
                {items.map((item) => (
                  <CartRow
                    key={item.id}
                    item={item}
                    onQuantityChange={handleQuantityChange}
                    onRemove={handleRemove}
                    busy={busyItems.has(item.id)}
                  />
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Order summary */}
          <OrderSummary
            summary={summary}
            onCheckout={handleCheckout}
            onClear={handleClear}
            clearing={clearing}
          />
        </div>
      )}
    </main>
  )
}
