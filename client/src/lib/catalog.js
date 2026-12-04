import { cachedGet } from './api'

// Whole active catalogue, loaded once (cached) so searching, filtering, sorting and
// paging happen in the browser instead of on the server.
const PAGE_SIZE_FETCH = 100

export async function loadCatalog() {
  const all = []
  for (let page = 1; page <= 50; page += 1) {
    const { data } = await cachedGet('/products', { params: { limit: PAGE_SIZE_FETCH, page } })
    all.push(...(data.products ?? data.items ?? []))
    if (!(data.meta?.hasNextPage ?? false)) break
  }
  return all
}

const includes = (haystack, needle) => String(haystack ?? '').toLowerCase().includes(needle)

function matchesTaxonomy(selected, entity) {
  if (selected.length === 0) return true
  return selected.some((v) => v === entity?.id || v === entity?.slug)
}

// Same rules the API used: filters are AND-ed, values within one filter are OR-ed.
export function filterProducts(products, f) {
  const q = (f.q ?? '').trim().toLowerCase()
  const minPrice = f.minPrice !== '' && f.minPrice != null ? Number(f.minPrice) : null
  const maxPrice = f.maxPrice !== '' && f.maxPrice != null ? Number(f.maxPrice) : null
  const minRating = f.minRating ? Number(f.minRating) : null

  return products.filter((p) => {
    if (q && !(includes(p.name, q) || includes(p.description, q) || includes(p.brand?.name, q) || includes(p.category?.name, q))) return false
    if (!matchesTaxonomy(f.category ?? [], p.category)) return false
    if (!matchesTaxonomy(f.brand ?? [], p.brand)) return false
    if (minPrice != null && p.price < minPrice) return false
    if (maxPrice != null && p.price > maxPrice) return false
    if ((f.size ?? []).length > 0 && !f.size.some((s) => (p.sizes ?? []).includes(s))) return false
    if (minRating != null && (p.averageRating ?? 0) < minRating) return false
    if (f.inStock === 'true' && !(p.stock > 0)) return false
    return true
  })
}

const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt)

const SORTERS = {
  newest: byNewest,
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  top_rated: (a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount,
  rating: (a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount,
  popular: (a, b) => b.soldCount - a.soldCount || byNewest(a, b),
  popularity: (a, b) => b.soldCount - a.soldCount || byNewest(a, b),
}

export function sortProducts(products, sort) {
  return [...products].sort(SORTERS[sort] ?? SORTERS.newest)
}
