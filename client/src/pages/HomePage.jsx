import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { 
  Sparkles, Package, Truck, Lock,
  Flame, Star, Award
} from 'lucide-react'
import { fetchProducts, selectProducts, selectProductsLoading } from '../store/productSlice'
import ProductCard from '../components/ProductCard'
import Button from '../components/ui/Button'
import { optimizeImage } from '../lib/image'
import { cachedGet, peekCache } from '../lib/api'

// ─── Skeletons ────────────────────────────────────────────────────────────────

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

function CategoryCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-md border border-storefront-border bg-storefront-surface">
      <div className="aspect-square bg-storefront-subtle" />
      <div className="p-3">
        <div className="mx-auto h-4 w-2/3 rounded bg-storefront-subtle" />
      </div>
    </div>
  )
}

function BrandCardSkeleton() {
  return (
    <div className="animate-pulse flex min-h-16 items-center justify-center rounded-md border border-storefront-border bg-storefront-surface p-4">
      <div className="h-4 w-20 rounded bg-storefront-subtle" />
    </div>
  )
}

// ─── Category icon map (Lucide) ───────────────────────────────────────────────

import {
  Swords, Circle, Shield, Hand, HardHat, Shirt, Footprints, BriefcaseBusiness,
} from 'lucide-react'

const CATEGORY_ICON_MAP = {
  bats:      Swords,
  balls:     Circle,
  pads:      Shield,
  gloves:    Hand,
  helmets:   HardHat,
  jerseys:   Shirt,
  shoes:     Footprints,
  'kit-bags': BriefcaseBusiness,
  bags:      BriefcaseBusiness,
  kits:      BriefcaseBusiness,
  stumps:    Swords,
  clothing:  Shirt,
  accessories: BriefcaseBusiness,
}

function CategoryIcon({ slug, className = 'h-10 w-10 text-storefront-muted' }) {
  for (const [key, Icon] of Object.entries(CATEGORY_ICON_MAP)) {
    if (slug?.toLowerCase().includes(key)) return <Icon className={className} />
  }
  return <Swords className={className} />
}

// ─── Star display ─────────────────────────────────────────────────────────────

function Stars({ rating = 0 }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${i < Math.round(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-storefront-border'}`}
        />
      ))}
    </span>
  )
}

// ─── Best Seller row card ─────────────────────────────────────────────────────

function BestSellerCard({ product }) {
  const firstImage = product.images?.[0]
  const imageUrl = typeof firstImage === 'string' ? firstImage : firstImage?.url ?? null
  const discountedPrice =
    product.discount > 0
      ? product.price - (product.price * product.discount) / 100
      : product.price

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group flex items-center gap-3 rounded-md border border-storefront-border bg-storefront-surface p-3 transition-shadow hover:shadow-md hover:shadow-black/10"
    >
      {/* Thumbnail */}
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-storefront-subtle">
        {imageUrl ? (
          <img
            src={optimizeImage(imageUrl, 160)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-storefront-muted">
            <Swords className="h-8 w-8" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 text-xs text-storefront-muted">
          {product.brand?.name}
        </p>
        <p className="line-clamp-2 text-sm font-semibold leading-snug text-storefront-ink group-hover:text-storefront-charcoal">
          {product.name}
        </p>
        <div className="mt-0.5 flex items-center gap-2">
          <Stars rating={product.averageRating} />
          <span className="text-xs text-storefront-muted">({product.reviewCount})</span>
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-sm font-bold text-storefront-ink">
            Rs {discountedPrice.toFixed(0)}
          </span>
          {product.discount > 0 && (
            <span className="text-xs text-storefront-muted line-through">
              Rs {product.price.toFixed(0)}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

function fromCache(url, params, key) {
  const d = peekCache(url, params ? { params } : {})?.data
  return d?.[key] ?? d?.items ?? []
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const dispatch = useDispatch()
  const newArrivals = useSelector(selectProducts)
  const productsLoading = useSelector(selectProductsLoading)

  // Start from cached data (if any) so returning to Home never flashes empty skeletons
  const [categories, setCategories] = useState(() => fromCache('/categories', undefined, 'categories'))
  const [categoriesLoading, setCategoriesLoading] = useState(categories.length === 0)

  const [brands, setBrands] = useState(() => fromCache('/brands', undefined, 'brands'))
  const [brandsLoading, setBrandsLoading] = useState(brands.length === 0)

  const [bestSellers, setBestSellers] = useState(() => fromCache('/products', { sort: 'popular', limit: 6 }, 'products'))
  const [bestSellersLoading, setBestSellersLoading] = useState(bestSellers.length === 0)

  const [topRated, setTopRated] = useState(() => fromCache('/products', { sort: 'top_rated', limit: 4 }, 'products'))
  const [topRatedLoading, setTopRatedLoading] = useState(topRated.length === 0)

  // New arrivals
  useEffect(() => {
    dispatch(fetchProducts({ sort: 'newest', limit: 8 }))
  }, [dispatch])

  // Categories
  useEffect(() => {
    let cancelled = false
    cachedGet('/categories')
      .then(({ data }) => {
        if (!cancelled) setCategories(data.categories ?? data.items ?? data ?? [])
      })
      .catch(() => { if (!cancelled) setCategories([]) })
      .finally(() => { if (!cancelled) setCategoriesLoading(false) })
    return () => { cancelled = true }
  }, [])

  // Brands
  useEffect(() => {
    let cancelled = false
    cachedGet('/brands')
      .then(({ data }) => {
        if (!cancelled) setBrands(data.brands ?? data.items ?? data ?? [])
      })
      .catch(() => { if (!cancelled) setBrands([]) })
      .finally(() => { if (!cancelled) setBrandsLoading(false) })
    return () => { cancelled = true }
  }, [])

  // Best sellers
  useEffect(() => {
    let cancelled = false
    cachedGet('/products', { params: { sort: 'popular', limit: 6 } })
      .then(({ data }) => {
        if (!cancelled)
          setBestSellers(data.products ?? data.items ?? [])
      })
      .catch(() => { if (!cancelled) setBestSellers([]) })
      .finally(() => { if (!cancelled) setBestSellersLoading(false) })
    return () => { cancelled = true }
  }, [])

  // Top rated
  useEffect(() => {
    let cancelled = false
    cachedGet('/products', { params: { sort: 'top_rated', limit: 4 } })
      .then(({ data }) => {
        if (!cancelled)
          setTopRated(data.products ?? data.items ?? [])
      })
      .catch(() => { if (!cancelled) setTopRated([]) })
      .finally(() => { if (!cancelled) setTopRatedLoading(false) })
    return () => { cancelled = true }
  }, [])

  return (
    <main>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-storefront-ink text-storefront-surface">
        <div className="pointer-events-none absolute inset-0 opacity-10">
          <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-storefront-sale" />
          <div className="absolute -bottom-24 -left-10 h-96 w-96 rounded-full bg-storefront-charcoal" />
          <div className="absolute left-1/3 top-1/4 h-48 w-48 rounded-full bg-storefront-sale/50" />
        </div>

        <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 py-20 sm:py-28 md:py-36">
          <span className="rounded-sm bg-storefront-sale px-3 py-1 text-xs font-bold uppercase tracking-widest text-white">
            New Season 2026
          </span>
          <h1 className="max-w-2xl text-5xl leading-tight text-storefront-surface sm:text-6xl md:text-7xl">
            Gear Up for<br />the Game
          </h1>
          <p className="max-w-lg text-base font-normal leading-relaxed text-storefront-surface/70">
            Professional cricket equipment trusted by players at every level. From bats to batting pads — everything you need to dominate the crease.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/products"
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-transparent bg-storefront-sale px-[1.375rem] py-3 text-base font-semibold leading-[1.2] text-storefront-surface no-underline transition-[background-color,border-color,color] duration-150 hover:bg-storefront-danger"
            >
              Shop Now
            </Link>
            <Link
              to="/products?sort=top_rated"
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-white/40 bg-transparent px-[1.375rem] py-3 text-base font-semibold leading-[1.2] text-white no-underline transition-[background-color,border-color,color] duration-150 hover:bg-white/10"
            >
              Top Rated
            </Link>
          </div>

          {/* Quick stat chips */}
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-white/60">
            <span className="flex items-center gap-1.5"><Package className="h-4 w-4" /> 24+ products</span>
            <span className="flex items-center gap-1.5"><Sparkles className="h-4 w-4" /> 10 categories</span>
            <span className="flex items-center gap-1.5"><Truck className="h-4 w-4" /> Free shipping over Rs 5,000</span>
            <span className="flex items-center gap-1.5"><Lock className="h-4 w-4" /> Secure payments</span>
          </div>
        </div>
      </section>

      {/* ── New Arrivals ── */}
      <section className="mx-auto max-w-7xl px-5 py-14">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl text-storefront-ink">New Arrivals</h2>
            <p className="mt-1 text-sm text-storefront-muted">Fresh gear added to the lineup</p>
          </div>
          <Link
            to="/products?sort=newest"
            className="shrink-0 text-sm font-semibold text-storefront-ink underline-offset-2 hover:underline"
          >
            View all →
          </Link>
        </div>

        {productsLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : newArrivals.length === 0 ? (
          <p className="py-10 text-center text-storefront-muted">No products found.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {newArrivals.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* ── Best Sellers + Top Rated ── */}
      <section className="bg-storefront-subtle py-14">
        <div className="mx-auto max-w-7xl px-5">
          <div className="mb-8">
            <h2 className="text-3xl text-storefront-ink">Best Sellers &amp; Top Rated</h2>
            <p className="mt-1 text-sm text-storefront-muted">The gear players keep coming back for</p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Best Sellers column */}
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-bold text-storefront-ink">
                  <Flame className="h-5 w-5 text-storefront-sale" />
                  Best Sellers
                </h3>
                <Link
                  to="/products?sort=popular"
                  className="text-sm font-semibold text-storefront-ink underline-offset-2 hover:underline"
                >
                  See all →
                </Link>
              </div>
              {bestSellersLoading ? (
                <div className="flex flex-col gap-3">
                  {Array.from({ length: 5 }, (_, i) => (
                    <div key={i} className="animate-pulse flex items-center gap-3 rounded-md border border-storefront-border bg-storefront-surface p-3">
                      <div className="h-16 w-16 shrink-0 rounded bg-storefront-subtle" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/4 rounded bg-storefront-subtle" />
                        <div className="h-4 w-3/4 rounded bg-storefront-subtle" />
                        <div className="h-3 w-1/3 rounded bg-storefront-subtle" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : bestSellers.length === 0 ? (
                <p className="py-6 text-center text-storefront-muted">No data yet.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {bestSellers.map((p) => (
                    <BestSellerCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>

            {/* Top Rated column */}
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-bold text-storefront-ink">
                  <Award className="h-5 w-5 text-yellow-500" />
                  Top Rated
                </h3>
                <Link
                  to="/products?sort=top_rated"
                  className="text-sm font-semibold text-storefront-ink underline-offset-2 hover:underline"
                >
                  See all →
                </Link>
              </div>
              {topRatedLoading ? (
                <div className="grid grid-cols-2 gap-4">
                  {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
                </div>
              ) : topRated.length === 0 ? (
                <p className="py-6 text-center text-storefront-muted">No data yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {topRated.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>


      {/* ── Brands ── */}
      <section className="border-t border-storefront-border bg-storefront-surface py-12">
        <div className="mx-auto max-w-7xl px-5">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl text-storefront-ink">Trusted Brands</h2>
              <p className="mt-1 text-sm text-storefront-muted">World-class equipment makers</p>
            </div>
            <Link
              to="/products"
              className="shrink-0 text-sm font-semibold text-storefront-ink underline-offset-2 hover:underline"
            >
              Browse all →
            </Link>
          </div>

          {brandsLoading ? (
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
              {Array.from({ length: 8 }, (_, i) => <BrandCardSkeleton key={i} />)}
            </div>
          ) : brands.length === 0 ? (
            <p className="py-6 text-center text-storefront-muted">No brands available.</p>
          ) : (
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
              {brands.map((brand) => {
                const slug = brand.slug ?? brand.id
                return (
                  <Link
                    key={slug}
                    to={`/products?brand=${slug}`}
                    className="group flex min-h-16 items-center justify-center rounded-md border border-storefront-border bg-storefront-surface px-3 py-4 transition-all hover:border-storefront-charcoal hover:shadow-sm"
                  >
                    <span className="text-center text-sm font-semibold text-storefront-ink group-hover:text-storefront-charcoal">
                      {brand.name}
                    </span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── Mid-page CTA banner ── */}
      <section className="bg-storefront-sale py-12 text-center text-storefront-surface">
        <h2 className="text-3xl sm:text-4xl">Ready to Play?</h2>
        <p className="mx-auto mt-3 max-w-md text-sm font-normal text-white/80">
          Professional-grade equipment, delivered fast. Free shipping on orders over Rs 5,000.
        </p>
        <Button size="lg" variant="outline" className="mt-6 border-white text-storefront-sale transition-transform duration-100 ease-in hover:scale-95">
          <Link to="/products" className="no-underline text-inherit">Browse All Products</Link>
        </Button>
      </section>

      
    </main>
  )
}
