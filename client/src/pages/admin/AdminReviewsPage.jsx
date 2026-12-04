import { useCallback, useEffect, useState } from 'react'
import { Search, X, ChevronLeft, ChevronRight, Star, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/api'
import Button from '../../components/ui/Button'
import Card, { CardContent } from '../../components/ui/Card'
import { imageUrl } from '../../lib/image'

function useDebounce(value, delay = 400) {
  const [deb, setDeb] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDeb(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return deb
}

function StarRating({ rating }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={13}
          className={
            n <= rating
              ? 'fill-storefront-sale text-storefront-sale'
              : 'fill-storefront-subtle text-storefront-border'
          }
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

function ConfirmModal({ message, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-sm rounded-md border border-storefront-border bg-storefront-surface shadow-xl p-6 space-y-5">
        <p className="text-sm text-storefront-ink">{message}</p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>Cancel</Button>
          <Button variant="sale" onClick={onConfirm} disabled={loading}>
            {loading ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </div>
    </div>
  )
}

const selectClass =
  'min-h-10 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 text-sm text-storefront-ink focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink'

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, pages: 1 })
  const [loading, setLoading] = useState(false)
  const [products, setProducts] = useState([])

  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [productFilter, setProductFilter] = useState('')
  const [page, setPage] = useState(1)

  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const debouncedSearch = useDebounce(search)

  const fetchReviews = useCallback(() => {
    setLoading(true)
    const params = { page, limit: 20 }
    if (debouncedSearch) params.search = debouncedSearch
    if (ratingFilter) params.rating = ratingFilter
    if (productFilter) params.productId = productFilter

    api
      .get('/admin/reviews', { params })
      .then(({ data }) => {
        setReviews(data.data?.reviews ?? data.reviews ?? data.data ?? [])
        setMeta(data.data?.meta ?? data.meta ?? { total: 0, page: 1, limit: 20, pages: 1 })
      })
      .catch((err) => toast.error(err.response?.data?.message ?? 'Failed to load reviews'))
      .finally(() => setLoading(false))
  }, [page, debouncedSearch, ratingFilter, productFilter])

  useEffect(() => { fetchReviews() }, [fetchReviews])
  useEffect(() => { setPage(1) }, [debouncedSearch, ratingFilter, productFilter])

  useEffect(() => {
    api
      .get('/products', { params: { limit: 50, includeInactive: true } })
      .then(({ data }) => setProducts(data.data?.products ?? data.products ?? data.data ?? []))
      .catch(() => {})
  }, [])

  async function handleDelete(reviewId) {
    setDeleting(true)
    try {
      await api.delete(`/admin/reviews/${reviewId}`)
      toast.success('Review deleted')
      fetchReviews()
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Delete failed')
    } finally {
      setDeleting(false)
      setConfirmDelete(null)
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="font-heading text-2xl font-bold text-storefront-ink">Reviews</h1>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap gap-3 p-4">
          <div className="flex items-center gap-2 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 min-w-[220px] flex-1">
            <Search size={16} className="shrink-0 text-storefront-muted" />
            <input
              className="flex-1 bg-transparent text-sm text-storefront-ink placeholder:text-storefront-placeholder outline-none"
              placeholder="Reviewer name or product…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-storefront-muted hover:text-storefront-ink">
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className={selectClass}
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
          >
            <option value="">All Ratings</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>{r} Star{r !== 1 ? 's' : ''}</option>
            ))}
          </select>

          <select
            className={selectClass}
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
          >
            <option value="">All Products</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          {(search || ratingFilter || productFilter) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSearch(''); setRatingFilter(''); setProductFilter('') }}
            >
              <X size={14} /> Clear
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-storefront-border text-left text-xs text-storefront-muted">
                  <th className="px-5 py-3 font-semibold">Reviewer</th>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Rating</th>
                  <th className="px-5 py-3 font-semibold">Comment</th>
                  <th className="px-5 py-3 font-semibold whitespace-nowrap">Date</th>
                  <th className="px-5 py-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-storefront-muted">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && reviews.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-storefront-muted">
                      No reviews found
                    </td>
                  </tr>
                )}
                {!loading && reviews.map((review) => (
                  <tr
                    key={review.id}
                    className="border-b border-storefront-border last:border-0 hover:bg-storefront-subtle/50 align-top"
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-storefront-ink">
                        {review.user?.name ?? review.user?.email ?? 'Anonymous'}
                      </p>
                      {review.user?.email && review.user?.name && (
                        <p className="text-xs text-storefront-muted">{review.user.email}</p>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        {review.product?.images?.[0] && (
                          <img
                            src={imageUrl(review.product.images[0])}
                            alt={review.product.name}
                            className="h-8 w-8 rounded-sm object-cover bg-storefront-subtle shrink-0"
                          />
                        )}
                        <span className="text-storefront-ink max-w-[140px] truncate">
                          {review.product?.name ?? review.productId ?? '—'}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-col gap-0.5">
                        <StarRating rating={review.rating} />
                        <span className="text-xs text-storefront-muted">{review.rating}/5</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 max-w-xs">
                      <p className="line-clamp-2 text-storefront-muted text-xs leading-relaxed">
                        {review.comment ?? review.text ?? '—'}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-xs text-storefront-muted whitespace-nowrap">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => setConfirmDelete(review.id)}
                        className="rounded-sm p-1.5 text-storefront-muted hover:text-storefront-sale transition-colors"
                        title="Delete review"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.pages > 1 && (
            <div className="flex items-center justify-between border-t border-storefront-border px-5 py-3 text-sm">
              <span className="text-storefront-muted">
                {((meta.page - 1) * meta.limit) + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft size={16} />
                </Button>
                <span className="font-semibold">{page} / {meta.pages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(meta.pages, p + 1))}
                  disabled={page >= meta.pages}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {confirmDelete && (
        <ConfirmModal
          message="Permanently delete this review? This cannot be undone."
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
          loading={deleting}
        />
      )}
    </div>
  )
}
