import { useId } from 'react'
import type { ComponentProps } from 'react'

type InputProps = Omit<ComponentProps<'input'>, 'children'> & {
  label: string
  hint?: string
  error?: string
}

export function Input({ label, hint, error, id, className = '', 'aria-describedby': describedBy, ...props }: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const descriptions = [describedBy, hint && `${inputId}-hint`, error && `${inputId}-error`]
    .filter(Boolean).join(' ')

  return (
    <div className="ui-field">
      <label htmlFor={inputId}>{label}</label>
      {hint && <span id={`${inputId}-hint`} className="ui-hint">{hint}</span>}
      <input
        {...props}
        id={inputId}
        className={`ui-input ${className}`}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={descriptions || undefined}
      />
      {error && <span id={`${inputId}-error`} className="ui-error" role="alert">{error}</span>}
    </div>
  )
}
