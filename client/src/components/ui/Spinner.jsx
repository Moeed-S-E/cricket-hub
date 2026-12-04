/**
 * Spinner — animated CSS ring for inline and full-page loading indicators.
 *
 * Usage:
 *   <Spinner />
 *   <Spinner size="lg" />
 *   <Spinner size="sm" className="text-white" />
 *
 * The ring colour inherits from `currentColor` via the border-t trick, so
 * wrapping the spinner in a coloured container is enough to re-theme it.
 */

const SIZE_MAP = {
  sm: 'h-4 w-4 border-2',
  md: 'h-7 w-7 border-[3px]',
  lg: 'h-12 w-12 border-4',
}

/**
 * @param {{ size?: 'sm' | 'md' | 'lg', className?: string }} props
 */
export default function Spinner({ size = 'md', className = '' }) {
  const sizeClasses = SIZE_MAP[size] ?? SIZE_MAP.md

  return (
    <span
      role="status"
      aria-label="Loading"
      className={[
        'inline-block animate-spin rounded-full',
        'border-storefront-border border-t-storefront-sale',
        sizeClasses,
        className,
      ].join(' ')}
    />
  )
}
