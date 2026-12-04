import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import { cachedGet } from '../lib/api'
import { loadCatalog, filterProducts, sortProducts } from '../lib/catalog'

const PAGE_SIZE = 12

// ─── Constants ────────────────────────────────────────────────────────────────

const SIZES = ['SH', 'SM', 'LG', 'UK 7', 'UK 8', 'UK 9', 'UK 10']

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'top_rated', label: 'Top Rated' },
  { value: 'popular', label: 'Most Popular' },
]

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ProductCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-md border border-storefront-border bg-storefront-surface">
      <div className="aspect-[4/3] bg-storefront-subtle" />
      <div className="flex flex-col gap-2 p-3">
        <div className="h-3 w-1/3 rounded bg-storefront-subtle" />
        <div className="h-4 w-3/4 rounded bg-storefront-subtle" />
        <div className="h-3 w-1/2 rounded bg-storefront-subtle" />
        <div className="h-5 w-1/3 rounded bg-storefront-subtle" />
        <div className="h-8 w-full rounded bg-storefront-subtle" />
      </div>
    </div>
  )
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null

  const pages = []
  const delta = 2
  const left = Math.max(1, currentPage - delta)
  const right = Math.min(totalPages, currentPage + delta)

  if (left > 1) {
    pages.push(1)
    if (left > 2) pages.push('...')
  }
  for (let i = left; i <= right; i++) pages.push(i)
  if (right < totalPages) {
    if (right < totalPages - 1) pages.push('...')
    pages.push(totalPages)
  }

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1 py-8">
      <Button
        variant="outline"
        size="sm"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
      >
        ← Prev
      </Button>

      {pages.map((p, idx) =>
        p === '...' ? (
          <span key={`ellipsis-${idx}`} className="px-2 text-storefront-muted">
            …
          </span>
        ) : (
          <Button
            key={p}
            variant={p === currentPage ? 'primary' : 'outline'}
            size="sm"
            onClick={() => onPageChange(p)}
            aria-current={p === currentPage ? 'page' : undefined}
          >
            {p}
          </Button>
        )
      )}

      <Button
        variant="outline"
        size="sm"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
      >
        Next →
      </Button>
    </nav>
  )
}

// ─── Filter Panel ─────────────────────────────────────────────────────────────

function FilterPanel({ draft, setDraft, categories, brands, onApply, onClear }) {
  function toggleArray(field, value) {
    setDraft((prev) => {
      const current = prev[field] ?? []
      return {
        ...prev,
        [field]: current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value],
      }
    })
  }

  return (
    <div className="flex flex-col gap-6 text-storefront-ink">
      {/* Category */}
      {categories.length > 0 && (
        <fieldset className="border-0 p-0">
          <legend className="mb-2 text-sm font-bold uppercase tracking-wide text-storefront-charcoal">
            Category
          </legend>
          <ul className="flex flex-col gap-1.5">
            {categories.map((cat) => {
              const val = cat.slug ?? cat.id
              return (
                <li key={val}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm hover:text-storefront-ink">
                    <input
                      type="checkbox"
                      checked={(draft.category ?? []).includes(val)}
                      onChange={() => toggleArray('category', val)}
                      className="accent-storefront-ink"
                    />
                    {cat.name}
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>
      )}

      {/* Brand */}
      {brands.length > 0 && (
        <fieldset className="border-0 p-0">
          <legend className="mb-2 text-sm font-bold uppercase tracking-wide text-storefront-charcoal">
            Brand
          </legend>
          <ul className="flex flex-col gap-1.5">
            {brands.map((b) => {
              const val = b.slug ?? b.id
              return (
                <li key={val}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm hover:text-storefront-ink">
                    <input
                      type="checkbox"
                      checked={(draft.brand ?? []).includes(val)}
                      onChange={() => toggleArray('brand', val)}
                      className="accent-storefront-ink"
                    />
                    {b.name}
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>
      )}

      {/* Price Range */}
      <fieldset className="border-0 p-0">
        <legend className="mb-2 text-sm font-bold uppercase tracking-wide text-storefront-charcoal">
          Price Range
        </legend>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            placeholder="Min"
            value={draft.minPrice ?? ''}
            onChange={(e) => setDraft((p) => ({ ...p, minPrice: e.target.value }))}
            className="w-24"
            min={0}
          />
          <span className="text-storefront-muted">–</span>
          <Input
            type="number"
            placeholder="Max"
            value={draft.maxPrice ?? ''}
            onChange={(e) => setDraft((p) => ({ ...p, maxPrice: e.target.value }))}
            className="w-24"
            min={0}
          />
        </div>
      </fieldset>

      {/* Size */}
      <fieldset className="border-0 p-0">
        <legend className="mb-2 text-sm font-bold uppercase tracking-wide text-storefront-charcoal">
          Size
        </legend>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => {
            const selected = (draft.size ?? []).includes(s)
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleArray('size', s)}
                className={`rounded-sm border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selected
                    ? 'border-storefront-ink bg-storefront-ink text-storefront-surface'
                    : 'border-storefront-border bg-storefront-surface text-storefront-ink hover:border-storefront-ink'
                }`}
              >
                {s}
              </button>
            )
          })}
        </div>
      </fieldset>

      {/* Min Rating */}
      <fieldset className="border-0 p-0">
        <legend className="mb-2 text-sm font-bold uppercase tracking-wide text-storefront-charcoal">
          Min Rating
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5].map((star) => {
            const selected = Number(draft.minRating) === star
            return (
              <button
                key={star}
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    minRating: selected ? '' : String(star),
                  }))
                }
                className={`rounded-sm px-2.5 py-1 text-sm font-semibold transition-colors ${
                  selected
                    ? 'bg-storefront-ink text-storefront-surface'
                    : 'bg-storefront-subtle text-storefront-ink hover:bg-storefront-border'
                }`}
              >
                {'★'.repeat(star)}
              </button>
            )
          })}
        </div>
      </fieldset>

      {/* In Stock */}
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
        <input
          type="checkbox"
          checked={draft.inStock === 'true'}
          onChange={(e) =>
            setDraft((p) => ({ ...p, inStock: e.target.checked ? 'true' : '' }))
          }
          className="accent-storefront-ink"
        />
        In Stock Only
      </label>

      {/* Actions */}
      <div className="flex flex-col gap-2">
        <Button variant="primary" size="sm" onClick={onApply} className="w-full">
          Apply Filters
        </Button>
        <Button variant="ghost" size="sm" onClick={onClear} className="w-full">
          Clear Filters
        </Button>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ProductsPage() {
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)

  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Parse current URL params
  const currentParams = {
    q: searchParams.get('q') ?? '',
    category: searchParams.getAll('category'),
    brand: searchParams.getAll('brand'),
    minPrice: searchParams.get('minPrice') ?? '',
    maxPrice: searchParams.get('maxPrice') ?? '',
    size: searchParams.getAll('size'),
    minRating: searchParams.get('minRating') ?? '',
    inStock: searchParams.get('inStock') ?? '',
    sort: searchParams.get('sort') ?? 'newest',
    page: Number(searchParams.get('page') ?? 1),
  }

  // Draft mirrors currentParams for the sidebar form
  const [draft, setDraft] = useState({
    category: currentParams.category,
    brand: currentParams.brand,
    minPrice: currentParams.minPrice,
    maxPrice: currentParams.maxPrice,
    size: currentParams.size,
    minRating: currentParams.minRating,
    inStock: currentParams.inStock,
  })

  // Keep draft in sync when URL changes externally (e.g. browser back)
  useEffect(() => {
    setDraft({
      category: searchParams.getAll('category'),
      brand: searchParams.getAll('brand'),
      minPrice: searchParams.get('minPrice') ?? '',
      maxPrice: searchParams.get('maxPrice') ?? '',
      size: searchParams.getAll('size'),
      minRating: searchParams.get('minRating') ?? '',
      inStock: searchParams.get('inStock') ?? '',
    })
  }, [searchParams])

  // Fetch categories and brands once
  useEffect(() => {
    cachedGet('/categories')
      .then(({ data }) => setCategories(data.categories ?? data.items ?? data ?? []))
      .catch(() => {})
    cachedGet('/brands')
      .then(({ data }) => setBrands(data.brands ?? data.items ?? data ?? []))
      .catch(() => {})
  }, [])

  // Load the whole catalogue once (cached); everything below is computed in the browser
  useEffect(() => {
    let cancelled = false
    loadCatalog()
      .then((items) => { if (!cancelled) setCatalog(items) })
      .catch(() => { if (!cancelled) setCatalog([]) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const filtered = useMemo(
    () => sortProducts(filterProducts(catalog, currentParams), currentParams.sort),
    [catalog, searchParams], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const totalCount = filtered.length
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const page = Math.min(Math.max(1, currentParams.page || 1), totalPages)
  const products = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function buildParams(overrides = {}) {
    const p = new URLSearchParams()
    const merged = { ...currentParams, ...overrides }
    if (merged.q) p.set('q', merged.q)
    ;(merged.category ?? []).forEach((v) => p.append('category', v))
    ;(merged.brand ?? []).forEach((v) => p.append('brand', v))
    if (merged.minPrice) p.set('minPrice', merged.minPrice)
    if (merged.maxPrice) p.set('maxPrice', merged.maxPrice)
    ;(merged.size ?? []).forEach((v) => p.append('size', v))
    if (merged.minRating) p.set('minRating', merged.minRating)
    if (merged.inStock === 'true') p.set('inStock', 'true')
    if (merged.sort) p.set('sort', merged.sort)
    if (merged.page && merged.page !== 1) p.set('page', String(merged.page))
    return p
  }

  function applyFilters() {
    setSearchParams(buildParams({ ...draft, page: 1 }))
    setDrawerOpen(false)
  }

  function clearFilters() {
    const p = new URLSearchParams()
    if (currentParams.q) p.set('q', currentParams.q)
    if (currentParams.sort && currentParams.sort !== 'newest') p.set('sort', currentParams.sort)
    setSearchParams(p)
    setDraft({
      category: [],
      brand: [],
      minPrice: '',
      maxPrice: '',
      size: [],
      minRating: '',
      inStock: '',
    })
    setDrawerOpen(false)
  }

  function handleSortChange(e) {
    setSearchParams(buildParams({ sort: e.target.value, page: 1 }))
  }

  function handlePageChange(page) {
    setSearchParams(buildParams({ page }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const activeFilterCount = [
    ...(currentParams.category ?? []),
    ...(currentParams.brand ?? []),
    ...(currentParams.size ?? []),
    currentParams.minPrice,
    currentParams.maxPrice,
    currentParams.minRating,
    currentParams.inStock === 'true' ? 'inStock' : '',
  ].filter(Boolean).length

  return (
    <div className="mx-auto max-w-7xl px-5 py-8">
      {/* Page header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl text-storefront-ink">
            {currentParams.q ? `Results for "${currentParams.q}"` : 'All Products'}
          </h1>
          {!loading && (
            <p className="mt-1 text-sm text-storefront-muted">
              {totalCount} product{totalCount !== 1 ? 's' : ''} found
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Mobile filter toggle */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative flex items-center gap-2 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 text-sm font-semibold text-storefront-ink hover:border-storefront-ink lg:hidden"
            aria-label="Open filters"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M7 12h10M11 20h2" />
            </svg>
            Filters
            {activeFilterCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-storefront-sale text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Sort */}
          <select
            value={currentParams.sort}
            onChange={handleSortChange}
            className="rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 text-sm text-storefront-ink focus:border-storefront-ink focus:outline-none"
            aria-label="Sort products"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-8">
        {/* ── Desktop Sidebar ── */}
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-6">
            <FilterPanel
              draft={draft}
              setDraft={setDraft}
              categories={categories}
              brands={brands}
              onApply={applyFilters}
              onClear={clearFilters}
            />
          </div>
        </aside>

        {/* ── Product grid ── */}
        <div className="min-w-0 flex-1">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 12 }, (_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-20 text-center">
              <span className="text-5xl">🏏</span>
              <p className="text-xl font-bold text-storefront-ink">No products found</p>
              <p className="text-sm text-storefront-muted">
                Try adjusting your filters or search term.
              </p>
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear Filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </div>

      {/* ── Mobile drawer ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />

          {/* Panel */}
          <aside className="absolute bottom-0 left-0 top-0 w-80 max-w-full overflow-y-auto bg-storefront-surface p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl text-storefront-ink">Filters</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close filters"
                className="rounded p-1 text-storefront-muted hover:bg-storefront-subtle hover:text-storefront-ink"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <FilterPanel
              draft={draft}
              setDraft={setDraft}
              categories={categories}
              brands={brands}
              onApply={applyFilters}
              onClear={clearFilters}
            />
          </aside>
        </div>
      )}
    </div>
  )
}
