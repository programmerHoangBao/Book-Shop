import { useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'

type FieldErrors = Partial<Record<string, string>>
type FormProps = Omit<ComponentProps<'form'>, 'children' | 'onBlur' | 'onChange' | 'onSubmit' | 'noValidate' | 'action'>

type ValidatedFormProps = FormProps & {
  children: (errors: FieldErrors) => ReactNode
  validate?: (values: FormData) => FieldErrors
  onValidSubmit: (values: FormData) => void
}

function isField(element: EventTarget) {
  return element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
}

export function ValidatedForm({ children, validate, onValidSubmit, onReset, ...props }: ValidatedFormProps) {
  const [errors, setErrors] = useState<FieldErrors>(Object.create(null))
  const touched = useRef(new Set<string>())

  function check(form: HTMLFormElement, submitting = false, submitter?: HTMLElement | null) {
    const values = new FormData(form, submitter)
    const customErrors = validate?.(values)
    const nextErrors: FieldErrors = Object.create(null)
    let firstInvalid: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | undefined

    for (const field of form.elements) {
      if (!isField(field) || !field.name || !field.willValidate) continue
      if (submitting) touched.current.add(field.name)
      if (!touched.current.has(field.name)) continue

      const customMessage = customErrors && Object.hasOwn(customErrors, field.name) && customErrors[field.name]
      const message = customMessage || field.validationMessage
      if (message) {
        nextErrors[field.name] ??= message
        firstInvalid ??= field
      }
    }

    setErrors(nextErrors)
    return { values, firstInvalid }
  }

  return (
    <form
      {...props}
      noValidate
      onBlur={(event) => {
        const field = event.target
        if (isField(field) && field.name && field.willValidate) {
          touched.current.add(field.name)
          check(event.currentTarget)
        }
      }}
      onChange={(event) => {
        if (touched.current.size) check(event.currentTarget)
      }}
      onSubmit={(event) => {
        event.preventDefault()
        const { values, firstInvalid } = check(event.currentTarget, true, (event.nativeEvent as SubmitEvent).submitter)
        if (firstInvalid) firstInvalid.focus()
        else onValidSubmit(values)
      }}
      onReset={(event) => {
        onReset?.(event)
        if (event.defaultPrevented) return
        touched.current.clear()
        setErrors(Object.create(null))
      }}
    >
      {children(errors)}
    </form>
  )
}
