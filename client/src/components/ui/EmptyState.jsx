import { Link } from 'react-router-dom'

/**
 * EmptyState — centred illustration + copy for zero-data screens.
 *
 * Usage:
 *   <EmptyState
 *     icon={ShoppingCart}
 *     title="Your cart is empty"
 *     description="Add items to get started."
 *     action={{ label: 'Browse products', href: '/products' }}
 *   />
 *
 *   // With a click handler instead of a link:
 *   <EmptyState
 *     icon={Heart}
 *     title="Nothing here yet"
 *     action={{ label: 'Explore', onClick: () => navigate('/products') }}
 *   />
 *
 * @param {{
 *   icon?: React.ComponentType<{ className?: string }>,
 *   title: string,
 *   description?: string,
 *   action?: { label: string, href?: string, onClick?: () => void },
 *   className?: string,
 * }} props
 */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 py-20 text-center ${className}`}
    >
      {Icon && (
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-storefront-subtle">
          <Icon className="h-10 w-10 text-storefront-muted" strokeWidth={1.5} />
        </div>
      )}

      <div className="max-w-xs">
        <h3 className="text-xl font-semibold text-storefront-ink">{title}</h3>
        {description && (
          <p className="mt-1 text-sm text-storefront-muted">{description}</p>
        )}
      </div>

      {action && (
        <ActionButton action={action} />
      )}
    </div>
  )
}

// ─── Internal ─────────────────────────────────────────────────────────────────

function ActionButton({ action }) {
  const base =
    'mt-2 inline-flex items-center rounded-lg bg-storefront-ink px-5 py-2.5 text-sm font-medium text-storefront-surface transition-colors hover:bg-storefront-sale'

  if (action.href) {
    return (
      <Link to={action.href} className={base}>
        {action.label}
      </Link>
    )
  }

  return (
    <button type="button" onClick={action.onClick} className={base}>
      {action.label}
    </button>
  )
}
