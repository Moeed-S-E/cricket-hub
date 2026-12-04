/**
 * Skeleton — pulsing gray placeholder blocks for loading states.
 *
 * Usage:
 *   <Skeleton className="h-4 w-48" />
 *   <Skeleton lines={3} className="h-3" />
 *   <ProductCardSkeleton />
 */

// ─── Base block ───────────────────────────────────────────────────────────────

/**
 * @param {{ className?: string, lines?: number }} props
 *
 * When `lines` > 1 the component renders that many stacked bars. Each bar uses
 * the same `className` for height/width; the last bar is narrowed to 60% to
 * simulate a natural paragraph ending.
 */
export default function Skeleton({ className = '', lines }) {
  if (lines && lines > 1) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={[
              'animate-pulse rounded bg-storefront-border',
              className,
              i === lines - 1 ? 'w-[60%]' : 'w-full',
            ].join(' ')}
          />
        ))}
      </div>
    )
  }

  return (
    <div
      className={`animate-pulse rounded bg-storefront-border ${className}`}
    />
  )
}

// ─── ProductCard-shaped skeleton ─────────────────────────────────────────────

/**
 * Matches the visual footprint of <ProductCard> so grid layouts don't reflow
 * when real cards arrive.
 */
export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-storefront-border bg-storefront-surface">
      {/* Image area */}
      <Skeleton className="h-56 w-full rounded-none" />

      <div className="p-4">
        {/* Brand chip */}
        <Skeleton className="mb-2 h-3 w-16" />

        {/* Product name — two lines */}
        <Skeleton lines={2} className="mb-3 h-4" />

        {/* Stars row */}
        <Skeleton className="mb-3 h-3 w-24" />

        {/* Price */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-3 w-14" />
        </div>

        {/* Button */}
        <Skeleton className="mt-4 h-9 w-full rounded-lg" />
      </div>
    </div>
  )
}
