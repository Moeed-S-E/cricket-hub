import { useId } from 'react'

export default function Input({
  id,
  label,
  hint,
  error,
  variant = 'default',
  type,
  className = '',
  'aria-describedby': ariaDescribedBy,
  ...props
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const isSearch = variant === 'search'
  const inputType = type ?? (isSearch ? 'search' : 'text')
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined
  const inputClass = isSearch
    ? 'min-w-0 border-0 bg-transparent px-0 py-0 text-sm text-current outline-none placeholder:text-current/50 focus-visible:outline-none'
    : 'min-h-11 rounded-sm border bg-storefront-surface px-3 py-2.5 text-storefront-ink placeholder:text-storefront-placeholder focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink'
  const stateClass = error
    ? isSearch
      ? 'text-storefront-danger'
      : 'border-storefront-danger'
    : isSearch
      ? ''
      : 'border-storefront-border'

  return (
    <div className={`grid gap-1.5 ${isSearch ? 'min-w-0 flex-1' : 'w-full'}`}>
      {label && (
        <label className="text-sm font-semibold text-storefront-ink" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input
        className={`box-border font-[inherit] transition-colors duration-150 ${inputClass} ${stateClass} ${className}`.trim()}
        id={inputId}
        type={inputType}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {hint && !error && (
        <span className="text-[0.8125rem] text-storefront-muted" id={hintId}>
          {hint}
        </span>
      )}
      {error && (
        <span className="text-[0.8125rem] text-storefront-danger" id={errorId}>
          {error}
        </span>
      )}
    </div>
  )
}
