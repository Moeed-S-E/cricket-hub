// Product images are Prisma relation objects ({ url, altText, isPrimary, sortOrder })
// in API responses, but may also be plain URL strings.
export function imageUrl(img) {
  if (!img) return null
  return typeof img === 'string' ? img : img.url ?? null
}

export function imageUrls(images) {
  return (Array.isArray(images) ? images : []).map(imageUrl).filter(Boolean)
}

// Cloudinary delivery optimisation: serve a resized, auto-format (WebP/AVIF), auto-quality
// copy instead of the original upload. Non-Cloudinary URLs are returned unchanged.
export function optimizeImage(url, width) {
  if (!url || typeof url !== 'string') return url
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url
  if (/\/image\/upload\/[^/]*(f_auto|q_auto|w_\d+)/.test(url)) return url
  const transform = `f_auto,q_auto${width ? `,w_${width},c_limit` : ''}`
  return url.replace('/image/upload/', `/image/upload/${transform}/`)
}
