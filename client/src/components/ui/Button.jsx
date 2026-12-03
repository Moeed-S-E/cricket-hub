const variants = {
  primary: 'bg-storefront-ink text-storefront-surface hover:enabled:bg-storefront-charcoal',
  secondary: 'bg-storefront-subtle text-storefront-ink hover:enabled:bg-storefront-border',
  outline:
    'border-storefront-border bg-storefront-surface text-storefront-ink hover:enabled:border-storefront-ink',
  ghost: 'bg-transparent text-storefront-ink hover:enabled:bg-storefront-subtle',
  sale: 'bg-storefront-sale text-storefront-surface hover:enabled:bg-storefront-danger',
}

const sizes = {
  sm: 'min-h-8 px-3 py-1.5 text-[0.8125rem]',
  md: 'min-h-10 px-4 py-2.5 text-[0.9375rem]',
  lg: 'min-h-12 px-[1.375rem] py-3 text-base',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const variantClass = variants[variant] ?? variants.primary
  const sizeClass = sizes[size] ?? sizes.md
  const baseClass =
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-transparent font-semibold leading-[1.2] no-underline transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <button
      className={`${baseClass} ${variantClass} ${sizeClass} ${className}`.trim()}
      type={type}
      {...props}
    >
      {children}
    </button>
  )
}
