const variants = {
  default: 'bg-storefront-ink text-storefront-surface',
  outline: 'border border-storefront-border bg-storefront-surface text-storefront-charcoal',
  sale: 'bg-storefront-sale text-storefront-surface',
}

export default function Badge({ variant = 'default', className = '', ...props }) {
  const variantClass = variants[variant] ?? variants.default

  return (
    <span
      className={`inline-flex w-fit items-center rounded-sm px-2.5 py-1 text-xs leading-5 font-semibold whitespace-nowrap ${variantClass} ${className}`.trim()}
      {...props}
    />
  )
}
