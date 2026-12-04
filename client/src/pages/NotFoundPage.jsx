import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center gap-6 px-5 text-center">
      {/* Big 404 */}
      <span
        className="select-none font-heading text-[9rem] leading-none font-black text-storefront-sale sm:text-[12rem]"
        aria-hidden="true"
      >
        404
      </span>

      {/* Heading */}
      <div className="-mt-4">
        <h1 className="text-3xl font-bold text-storefront-ink sm:text-4xl">
          Page not found
        </h1>
        {/* Cricket-themed sub-line */}
        <p className="mt-2 text-lg text-storefront-muted">
          That delivery went wide…
        </p>
        <p className="mt-1 text-sm text-storefront-muted">
          The page you're looking for doesn't exist or has been moved.
        </p>
      </div>

      {/* CTAs */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-storefront-ink px-6 py-2.5 text-sm font-medium text-storefront-surface transition-colors hover:bg-storefront-sale"
        >
          Go Home
        </Link>
        <Link
          to="/products"
          className="rounded-lg border border-storefront-border bg-storefront-surface px-6 py-2.5 text-sm font-medium text-storefront-ink transition-colors hover:border-storefront-ink"
        >
          Browse Products
        </Link>
      </div>
    </main>
  )
}
