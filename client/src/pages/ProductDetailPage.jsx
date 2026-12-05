import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { Heart } from 'lucide-react'
import { fetchProduct, selectCurrentProduct, selectProductsLoading } from '../store/productSlice'
import { addToCart } from '../store/cartSlice'
import { addToWishlist, removeFromWishlist, selectIsInWishlist } from '../store/wishlistSlice'
import { selectIsAuthenticated } from '../store/authSlice'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import api from '../lib/api'
import { imageUrls, optimizeImage } from '../lib/image'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Stars({ rating = 0, max = 5, interactive = false, onSelect, size = 'md' }) {
  const [hovered, setHovered] = useState(null)
  const display = interactive ? (hovered ?? rating) : rating
  const textSize = size === 'sm' ? 'text-base' : 'text-xl'

  return (
    <span className={`inline-flex gap-0.5 ${textSize}`}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          aria-hidden={!interactive}
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          onMouseEnter={() => interactive && setHovered(i + 1)}
          onMouseLeave={() => interactive && setHovered(null)}
          onClick={() => interactive && onSelect?.(i + 1)}
          onKeyDown={(e) => interactive && (e.key === 'Enter' || e.key === ' ') && onSelect?.(i + 1)}
          className={`${interactive ? 'cursor-pointer' : ''} ${
            i < Math.round(display)
              ? 'text-yellow-500'
              : 'text-storefront-border'
          }`}
        >
          {i < Math.round(display) ? '★' : '☆'}
        </span>
      ))}
    </span>
  )
}

function StockBadge({ status }) {
  if (status === 'OUT_OF_STOCK')
    return <Badge variant="outline" className="text-storefront-muted">Out of Stock</Badge>
  if (status === 'LOW_STOCK')
    return <Badge className="bg-yellow-100 text-yellow-800 ">Low Stock</Badge>
  return <Badge className="bg-green-100 text-green-800 border border-green-300">In Stock</Badge>
}

function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-5 py-10">
      <div className="h-4 w-48 rounded bg-storefront-subtle mb-8" />
      <div className="flex flex-col gap-10 md:flex-row">
        <div className="md:w-1/2">
          <div className="aspect-square rounded-md bg-storefront-subtle" />
          <div className="mt-3 flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 w-16 rounded bg-storefront-subtle" />
            ))}
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-4">
          <div className="h-4 w-24 rounded bg-storefront-subtle" />
          <div className="h-8 w-3/4 rounded bg-storefront-subtle" />
          <div className="h-6 w-1/4 rounded bg-storefront-subtle" />
          <div className="h-4 w-1/3 rounded bg-storefront-subtle" />
          <div className="h-10 w-full rounded bg-storefront-subtle" />
          <div className="h-10 w-full rounded bg-storefront-subtle" />
        </div>
      </div>
    </div>
  )
}

// ─── Review Form ──────────────────────────────────────────────────────────────

function ReviewForm({ productId, onSubmitted }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!rating) {
      toast.error('Please select a rating')
      return
    }
    setSubmitting(true)
    try {
      await api.post(`/products/${productId}/reviews`, { rating, comment })
      toast.success('Review submitted!')
      setRating(0)
      setComment('')
      onSubmitted?.()
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-md border border-storefront-border bg-storefront-surface p-5">
      <h3 className="text-lg text-storefront-ink">Write a Review</h3>
      <div>
        <span className="mb-1.5 block text-sm font-semibold text-storefront-ink">Your rating</span>
        <Stars rating={rating} interactive onSelect={setRating} />
      </div>
      <div className="grid gap-1.5">
        <label className="text-sm font-semibold text-storefront-ink" htmlFor="review-comment">
          Comment (optional)
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          placeholder="Share your experience with this product…"
          className="w-full rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2.5 text-sm text-storefront-ink placeholder:text-storefront-placeholder focus:border-storefront-ink focus:outline-none"
        />
      </div>
      <Button type="submit" variant="primary" size="sm" disabled={submitting || !rating}>
        {submitting ? 'Submitting…' : 'Submit Review'}
      </Button>
    </form>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ProductDetailPage() {
  const { slug } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const isAuthenticated = useSelector(selectIsAuthenticated)

  const product = useSelector(selectCurrentProduct)
  const loading = useSelector(selectProductsLoading)

  const productId = product?.id
  const isWishlisted = useSelector(selectIsInWishlist(productId))

  const [mainImage, setMainImage] = useState(0)
  const [selectedSize, setSelectedSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [pop, setPop] = useState(0)

  // Fetch product
  useEffect(() => {
    setNotFound(false)
    setMainImage(0)
    setSelectedSize('')
    setQuantity(1)
    dispatch(fetchProduct(slug))
      .unwrap()
      .catch(() => setNotFound(true))
  }, [slug, dispatch])

  // Fetch reviews when product loaded
  useEffect(() => {
    if (!productId) return
    setReviewsLoading(true)
    api
      .get(`/products/${productId}/reviews`)
      .then(({ data }) => setReviews(data.reviews ?? data.items ?? data ?? []))
      .catch(() => setReviews([]))
      .finally(() => setReviewsLoading(false))
  }, [productId])

  if (notFound) {
    return (
      <div className="flex flex-col items-center gap-5 py-24 text-center">
        <span className="text-6xl">🏏</span>
        <h1 className="text-3xl text-storefront-ink">Product Not Found</h1>
        <p className="text-storefront-muted">The product you're looking for doesn't exist or has been removed.</p>
        <Button variant="primary" onClick={() => navigate('/products')}>Browse Products</Button>
      </div>
    )
  }

  if (loading || !product) return <DetailSkeleton />

  const {
    name,
    images: rawImages = [],
    price = 0,
    discount = 0,
    averageRating = 0,
    reviewCount = 0,
    stockStatus = 'IN_STOCK',
    brand,
    category,
    sizes = [],
    specs = [],
    description,
    stock,
  } = product
  const images = imageUrls(rawImages)

  const discountedPrice = discount > 0 ? price - (price * discount) / 100 : price
  const maxQty = Math.min(10, stock ?? 10)

  function handleAddToCart() {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (sizes.length > 0 && !selectedSize) {
      toast.error('Please select a size')
      return
    }
    if (stockStatus === 'OUT_OF_STOCK') {
      toast.error('This item is out of stock')
      return
    }
    dispatch(
      addToCart({ productId, size: selectedSize || undefined, quantity })
    )
      .unwrap()
      .then(() => toast.success(`${name} added to cart`))
      .catch((err) => toast.error(err ?? 'Failed to add to cart'))
  }

  function handleWishlist() {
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
    <div className="mx-auto max-w-7xl px-5 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-storefront-muted">
        <Link to="/" className="hover:text-storefront-ink">Home</Link>
        <span aria-hidden="true">›</span>
        {category?.name && (
          <>
            <Link
              to={`/products?category=${category.slug ?? ''}`}
              className="hover:text-storefront-ink"
            >
              {category.name}
            </Link>
            <span aria-hidden="true">›</span>
          </>
        )}
        <span className="text-storefront-ink" aria-current="page">{name}</span>
      </nav>

      <div className="flex flex-col gap-10 md:flex-row md:gap-14">
        {/* ── Left: Image Gallery ── */}
        <div className="md:sticky md:top-6 md:w-1/2 md:self-start">
          {/* Main image */}
          <div className="aspect-square overflow-hidden rounded-md border border-storefront-border bg-storefront-subtle">
            {images[mainImage] ? (
              <img
                src={optimizeImage(images[mainImage], 900)}
                alt={`${name} — image ${mainImage + 1}`}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-storefront-muted">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1} aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="M21 15l-5-5L5 21" />
                </svg>
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setMainImage(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded border-2 transition-colors ${
                    i === mainImage
                      ? 'border-storefront-ink'
                      : 'border-storefront-border hover:border-storefront-charcoal'
                  }`}
                >
                  <img src={optimizeImage(src, 160)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Right: Details ── */}
        <div className="flex flex-1 flex-col gap-5">
          {/* Brand */}
          {brand?.name && (
            <p className="text-sm font-semibold uppercase tracking-widest text-storefront-muted">
              {brand.name}
            </p>
          )}

          {/* Name */}
          <h1 className="text-3xl leading-tight text-storefront-ink sm:text-4xl">{name}</h1>

          {/* Rating */}
          <div className="flex flex-wrap items-center gap-2">
            <Stars rating={averageRating} />
            <span className="text-sm text-storefront-muted">
              <a href="#reviews" className="hover:underline">
                {averageRating.toFixed(1)} ({reviewCount} review{reviewCount !== 1 ? 's' : ''})
              </a>
            </span>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-storefront-ink">
              Rs {discountedPrice.toFixed(0)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-lg text-storefront-muted line-through">
                  Rs {price.toFixed(0)}
                </span>
                <Badge variant="sale" className="text-xs">-{discount}%</Badge>
              </>
            )}
          </div>

          {/* Stock */}
          <StockBadge status={stockStatus} />

          {/* Description */}
          {description && (
            <p className="text-sm leading-relaxed text-storefront-muted">{description}</p>
          )}

          {/* Sizes */}
          {sizes.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-storefront-ink">
                Size{selectedSize ? `: ${selectedSize}` : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const val = typeof s === 'string' ? s : s.value ?? s.name ?? s
                  const selected = selectedSize === val
                  const unavailable = s.available === false
                  return (
                    <button
                      key={val}
                      type="button"
                      disabled={unavailable}
                      onClick={() => setSelectedSize(selected ? '' : val)}
                      className={`rounded-sm border px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        selected
                          ? 'border-storefront-ink bg-storefront-ink text-storefront-surface'
                          : 'border-storefront-border bg-storefront-surface text-storefront-ink hover:border-storefront-ink'
                      }`}
                    >
                      {val}
                    </button>
                  )
                })}
              </div>
              {sizes.length > 0 && !selectedSize && (
                <p className="mt-1.5 text-xs text-storefront-muted">Please select a size</p>
              )}
            </div>
          )}

          {/* Quantity */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-storefront-ink">Quantity</span>
            <div className="flex items-center rounded-sm border border-storefront-border">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center text-storefront-ink transition-colors hover:bg-storefront-subtle disabled:opacity-40"
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="flex h-9 w-10 items-center justify-center text-sm font-semibold text-storefront-ink">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                className="flex h-9 w-9 items-center justify-center text-storefront-ink transition-colors hover:bg-storefront-subtle disabled:opacity-40"
                disabled={quantity >= maxQty}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          {/* CTA buttons */}
          <div className="flex flex-wrap gap-3">
            <Button
              variant={stockStatus === 'OUT_OF_STOCK' ? 'secondary' : 'primary'}
              size="lg"
              disabled={stockStatus === 'OUT_OF_STOCK'}
              onClick={handleAddToCart}
              className="flex-1 sm:flex-none"
            >
              {stockStatus === 'OUT_OF_STOCK' ? 'Out of Stock' : 'Add to Cart'}
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={handleWishlist}
              aria-pressed={isWishlisted}
              className={isWishlisted ? 'border-storefront-sale text-storefront-sale' : ''}
            >
              <Heart
                key={pop}
                size={18}
                strokeWidth={2}
                className={`mr-1.5 ${pop && isWishlisted ? 'heart-pop' : ''}`}
                fill={isWishlisted ? 'currentColor' : 'none'}
              />
              {isWishlisted ? 'Wishlisted' : 'Wishlist'}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Specs ── */}
      {specs.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-2xl text-storefront-ink">Specifications</h2>
          <div className="overflow-hidden rounded-md border border-storefront-border">
            <table className="w-full text-sm">
              <tbody>
                {specs.map((spec, i) => {
                  const key = spec.key ?? spec.name ?? spec.label ?? Object.keys(spec)[0]
                  const value = spec.value ?? Object.values(spec)[0]
                  return (
                    <tr
                      key={i}
                      className={i % 2 === 0 ? 'bg-storefront-surface' : 'bg-storefront-subtle'}
                    >
                      <td className="w-1/3 px-4 py-3 font-semibold text-storefront-ink">{key}</td>
                      <td className="px-4 py-3 text-storefront-muted">{value}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── Reviews ── */}
      <section id="reviews" className="mt-14">
        <h2 className="mb-6 text-2xl text-storefront-ink">
          Customer Reviews
          {reviews.length > 0 && (
            <span className="ml-2 text-base font-normal text-storefront-muted">
              ({reviews.length})
            </span>
          )}
        </h2>

        {/* Review form for logged-in users */}
        {isAuthenticated && (
          <div className="mb-8">
            <ReviewForm
              productId={productId}
              onSubmitted={() => {
                setReviewsLoading(true)
                api
                  .get(`/products/${productId}/reviews`)
                  .then(({ data }) => setReviews(data.reviews ?? data.items ?? data ?? []))
                  .catch(() => {})
                  .finally(() => setReviewsLoading(false))
              }}
            />
          </div>
        )}

        {/* Reviews list */}
        {reviewsLoading ? (
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="animate-pulse rounded-md border border-storefront-border bg-storefront-surface p-5">
                <div className="mb-2 flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-storefront-subtle" />
                  <div className="h-4 w-32 rounded bg-storefront-subtle" />
                </div>
                <div className="h-4 w-full rounded bg-storefront-subtle" />
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <p className="rounded-md border border-storefront-border bg-storefront-subtle px-5 py-10 text-center text-sm text-storefront-muted">
            No reviews yet.{' '}
            {isAuthenticated ? 'Be the first to review this product!' : (
              <>
                <Link to="/login" className="font-semibold text-storefront-ink hover:underline">Log in</Link>
                {' '}to leave a review.
              </>
            )}
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {reviews.map((review) => {
              const reviewer = review.user?.name ?? review.author ?? 'Anonymous'
              return (
                <li
                  key={review.id ?? `${reviewer}-${review.createdAt ?? ''}`}
                  className="rounded-md border border-storefront-border bg-storefront-surface p-5"
                >
                  <div className="mb-2 flex flex-wrap items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-storefront-ink text-xs font-bold text-storefront-surface">
                      {reviewer[0]?.toUpperCase()}
                    </div>
                    <span className="font-semibold text-storefront-ink">{reviewer}</span>
                    <Stars rating={review.rating} size="sm" />
                    {review.createdAt && (
                      <span className="ml-auto text-xs text-storefront-muted">
                        {formatDate(review.createdAt)}
                      </span>
                    )}
                    {review.verifiedPurchase && (
                      <Badge className="bg-green-100 text-green-800 border border-green-300 text-xs">
                        Verified Purchase
                      </Badge>
                    )}
                  </div>
                  {review.comment && (
                    <p className="text-sm leading-relaxed text-storefront-muted">{review.comment}</p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
