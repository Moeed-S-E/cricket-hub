import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Heart, ShoppingCart, Trash2, Package } from 'lucide-react'

import { fetchWishlist, removeFromWishlist, selectWishlistItems } from '../store/wishlistSlice'
import { addToCart } from '../store/cartSlice'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { imageUrl, optimizeImage } from '../lib/image'

// ─── helpers ─────────────────────────────────────────────────────────────────

function formatPrice(n) {
  return `Rs. ${Number(n ?? 0).toLocaleString('en-PK')}`
}

// ─── WishlistCard ─────────────────────────────────────────────────────────────

function WishlistCard({ item, onMoveToCart, onRemove, moving, removing }) {
  const product = item.product ?? item
  const productId = product.id ?? item.productId
  const name = product.name ?? '—'
  const price = product.price ?? product.salePrice ?? item.price ?? 0
  const originalPrice = product.originalPrice ?? product.compareAtPrice
  const imgSrc = imageUrl(product.images?.[0]) ?? product.image ?? null
  const slug = product.slug

  return (
    <div className="group flex flex-col overflow-hidden rounded-md border border-storefront-border bg-storefront-surface transition-shadow hover:shadow-md">
      {/* Image */}
      <Link
        to={slug ? `/products/${slug}` : `/products/${productId}`}
        className="relative block aspect-[4/3] overflow-hidden bg-storefront-subtle"
        tabIndex={-1}
      >
        {imgSrc ? (
          <img
            src={optimizeImage(imgSrc, 500)}
            alt={name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Package className="h-12 w-12 text-storefront-border" strokeWidth={1.25} />
          </div>
        )}
        {originalPrice && originalPrice > price && (
          <Badge variant="sale" className="absolute left-3 top-3 text-[0.7rem]">
            Sale
          </Badge>
        )}
      </Link>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex-1">
          <Link
            to={slug ? `/products/${slug}` : `/products/${productId}`}
            className="line-clamp-2 text-sm font-semibold leading-snug text-storefront-ink hover:underline"
          >
            {name}
          </Link>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-semibold text-storefront-ink">{formatPrice(price)}</span>
            {originalPrice && originalPrice > price && (
              <span className="text-xs text-storefront-muted line-through">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <Button
            size="sm"
            onClick={() => onMoveToCart(item, productId)}
            disabled={moving || removing}
          >
            <ShoppingCart className="h-4 w-4" />
            {moving ? 'Adding…' : 'Move to Cart'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-storefront-muted hover:text-storefront-sale"
            onClick={() => onRemove(productId)}
            disabled={removing || moving}
          >
            <Trash2 className="h-4 w-4" />
            {removing ? 'Removing…' : 'Remove'}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── WishlistPage ─────────────────────────────────────────────────────────────

export default function WishlistPage() {
  const dispatch = useDispatch()
  const items = useSelector(selectWishlistItems)
  // Per-item loading state keyed by productId: 'moving' | 'removing'
  const [actionState, setActionState] = useState({})

  useEffect(() => {
    dispatch(fetchWishlist())
  }, [dispatch])

  async function handleMoveToCart(item, productId) {
    setActionState(s => ({ ...s, [productId]: 'moving' }))
    try {
      const product = item.product ?? item
      const size = product.sizes?.[0] ?? product.defaultSize ?? undefined
      await dispatch(addToCart({ productId, size, quantity: 1 })).unwrap()
      await dispatch(removeFromWishlist(productId)).unwrap()
      toast.success('Moved to cart')
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to move item')
    } finally {
      setActionState(s => {
        const next = { ...s }
        delete next[productId]
        return next
      })
    }
  }

  async function handleRemove(productId) {
    setActionState(s => ({ ...s, [productId]: 'removing' }))
    try {
      await dispatch(removeFromWishlist(productId)).unwrap()
      toast.success('Removed from wishlist')
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to remove item')
    } finally {
      setActionState(s => {
        const next = { ...s }
        delete next[productId]
        return next
      })
    }
  }

  return (
    <div className="min-h-screen bg-storefront-subtle">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">

        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <Heart className="h-7 w-7 text-storefront-sale" strokeWidth={1.75} />
          <h1 className="font-heading text-3xl text-storefront-ink">
            Wishlist
            {items.length > 0 && (
              <span className="ml-2 text-lg text-storefront-muted font-sans font-normal">
                ({items.length})
              </span>
            )}
          </h1>
        </div>

        {/* Empty state */}
        {items.length === 0 && (
          <div className="flex flex-col items-center gap-5 py-24 text-center">
            <Heart className="h-20 w-20 text-storefront-border" strokeWidth={1} />
            <div className="space-y-1">
              <p className="font-heading text-2xl text-storefront-ink">Your wishlist is empty</p>
              <p className="text-sm text-storefront-muted max-w-xs">
                Save items you love and find them here any time.
              </p>
            </div>
            <Link to="/products">
              <Button>Explore Products</Button>
            </Link>
          </div>
        )}

        {/* Grid */}
        {items.length > 0 && (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {items.map(item => {
              const product = item.product ?? item
              const productId = product.id ?? item.productId
              const state = actionState[productId]
              return (
                <WishlistCard
                  key={productId}
                  item={item}
                  onMoveToCart={handleMoveToCart}
                  onRemove={handleRemove}
                  moving={state === 'moving'}
                  removing={state === 'removing'}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
