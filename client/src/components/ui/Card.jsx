export default function Card({ className = '', ...props }) {
  return (
    <section
      className={`overflow-hidden rounded-md border border-storefront-border bg-storefront-surface text-storefront-ink ${className}`.trim()}
      {...props}
    />
  )
}

export function CardHeader({ className = '', ...props }) {
  return (
    <header
      className={`grid gap-1.5 px-5 pt-5 ${className}`.trim()}
      {...props}
    />
  )
}

export function CardTitle({ className = '', ...props }) {
  return (
    <h2
      className={`m-0 text-lg leading-[1.35] font-bold ${className}`.trim()}
      {...props}
    />
  )
}

export function CardDescription({ className = '', ...props }) {
  return (
    <p
      className={`m-0 text-sm leading-6 text-storefront-muted ${className}`.trim()}
      {...props}
    />
  )
}

export function CardContent({ className = '', ...props }) {
  return <div className={`p-5 ${className}`.trim()} {...props} />
}

export function CardFooter({ className = '', ...props }) {
  return (
    <footer
      className={`flex items-center gap-3 px-5 pb-5 ${className}`.trim()}
      {...props}
    />
  )
}
