import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Heart } from 'lucide-react'
import { addToCart } from '../store/cartSlice'
import { addToWishlist, removeFromWishlist, selectIsInWishlist } from '../store/wishlistSlice'
import { selectIsAuthenticated } from '../store/authSlice'
import Button from './ui/Button'
import Badge from './ui/Badge'
import { optimizeImage } from '../lib/image'
import { cachedGet } from '../lib/api'

function StarRating({ rating = 0, max = 5 }) {
  return (
    <span aria-label={`${rating} out of ${max} stars`} className="text-sm text-yellow-500">
      {Array.from({ length: max }, (_, i) =>
        i < Math.round(rating) ? (
          <span key={i} aria-hidden="true">★</span>
        ) : (
          <span key={i} aria-hidden="true" className="text-storefront-border">☆</span>
        )
      )}
    </span>
  )
}

function StockBadge({ status }) {
  if (status === 'OUT_OF_STOCK') {
    return <Badge variant="outline" className="text-storefront-muted border-storefront-border">Out of Stock</Badge>
  }
  if (status === 'LOW_STOCK') {
    return (
      <Badge className="bg-yellow-100 text-yellow-800 ">
        Low Stock
      </Badge>
    )
  }
  return (
    <Badge className="bg-green-100 text-green-800 ">
      In Stock
    </Badge>
  )
}

export default function ProductCard({ product }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const isWishlisted = useSelector(selectIsInWishlist(product?.id ?? product?._id))

  const [pop, setPop] = useState(0)

  if (!product) return null

  const {
    id,
    _id,
    slug,
    name,
    images = [],
    price,
    discount = 0,
    averageRating = 0,
    reviewCount = 0,
    stockStatus = 'IN_STOCK',
    brand,
    category,
  } = product

  const productId = id ?? _id
  // Handle both string URLs and image objects from Prisma
  const firstImage = images[0]
  const imageUrl = typeof firstImage === 'string' ? firstImage : firstImage?.url ?? null
  const discountedPrice = discount > 0 ? price - (price * discount) / 100 : price

  function handleCardClick(e) {
    // Don't navigate when clicking interactive child elements
    if (e.target.closest('button')) return
    navigate(`/products/${slug}`)
  }

  function handleAddToCart(e) {
    e.stopPropagation()
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (stockStatus === 'OUT_OF_STOCK') {
      toast.error('This item is out of stock')
      return
    }
    dispatch(addToCart({ productId, quantity: 1 }))
      .unwrap()
      .then(() => toast.success('Added to cart'))
      .catch((err) => toast.error(err ?? 'Failed to add to cart'))
  }

  function handleWishlistToggle(e) {
    e.stopPropagation()
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (isWishlisted) {
      dispatch(removeFromWishlist(productId))
        .unwrap()
        .then(() => toast.success('Removed from wishlist'))
        .catch(() => toast.error('Failed to update wishlist'))
    } else {
      setPop((n) => n + 1)
      dispatch(addToWishlist(productId))
        .unwrap()
        .then(() => toast.success('Added to wishlist'))
        .catch(() => toast.error('Failed to update wishlist'))
    }
  }

  return (
    <article
      onClick={handleCardClick}
      onMouseEnter={() => cachedGet(`/products/${slug}`).catch(() => {})}
      onTouchStart={() => cachedGet(`/products/${slug}`).catch(() => {})}
      className="group relative flex flex-col overflow-hidden rounded-md border border-storefront-border bg-storefront-surface cursor-pointer transition-shadow duration-200 hover:shadow-lg hover:shadow-black/10"
    >
      {/* Wishlist button */}
      <button
        onClick={handleWishlistToggle}
        aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        className={`absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-storefront-border bg-storefront-surface/90 text-base transition-colors hover:bg-storefront-subtle ${isWishlisted ? 'text-storefront-sale' : 'text-storefront-muted'}`}
      >
        <Heart
          key={pop}
          size={16}
          strokeWidth={2}
          className={pop && isWishlisted ? 'heart-pop' : ''}
          fill={isWishlisted ? 'currentColor' : 'none'}
        />
      </button>

      {/* Discount badge */}
      {discount > 0 && (
        <span className="absolute left-2.5 top-2.5 z-10 rounded-sm bg-storefront-sale px-1.5 py-0.5 text-xs font-semibold text-white">
          -{discount}%
        </span>
      )}

      {/* Image */}
      <Link to={`/products/${slug}`} tabIndex={-1} className="block aspect-[4/3] overflow-hidden bg-storefront-subtle">
        {imageUrl ? (
          <img
            src={optimizeImage(imageUrl, 500)}
            alt={name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-storefront-muted">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1} aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </div>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-3">
        {/* Brand + Category */}
        <div className="flex items-center gap-1.5 text-xs text-storefront-muted">
          {brand?.name && <span>{brand.name}</span>}
          {brand?.name && category?.name && <span>·</span>}
          {category?.name && <span>{category.name}</span>}
        </div>

        {/* Name */}
        <Link
          to={`/products/${slug}`}
          className="line-clamp-2 text-sm font-semibold leading-snug text-storefront-ink hover:text-storefront-charcoal"
        >
          {name}
        </Link>

        {/* Rating */}
        <div className="flex items-center gap-1.5">
          <StarRating rating={averageRating} />
          <span className="text-xs text-storefront-muted">({reviewCount})</span>
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-storefront-ink">
            Rs {discountedPrice.toFixed(0)}
          </span>
          {discount > 0 && (
            <span className="text-sm text-storefront-muted line-through">
              Rs {price.toFixed(0)}
            </span>
          )}
        </div>

        {/* Stock status */}
        <StockBadge status={stockStatus} />

        {/* Add to Cart */}
        <div className="mt-auto pt-2">
          <Button
            size="sm"
            variant={stockStatus === 'OUT_OF_STOCK' ? 'secondary' : 'primary'}
            disabled={stockStatus === 'OUT_OF_STOCK'}
            onClick={handleAddToCart}
            className="w-full"
          >
            {stockStatus === 'OUT_OF_STOCK' ? 'Out of Stock' : 'Add to Cart'}
          </Button>
        </div>
      </div>
    </article>
  )
}
