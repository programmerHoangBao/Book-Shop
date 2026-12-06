import { useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { normalizeApiResponse } from '../../api/httpClient'
import { mapApiValidationErrors } from '../../api/validation'
import type { NormalizedApiResponse } from '../../api/types'
import { Alert, MutationFeedback } from '../ui'

type FieldErrors = Partial<Record<string, string>>
type FormProps = Omit<ComponentProps<'form'>, 'children' | 'onBlur' | 'onChange' | 'onSubmit' | 'noValidate' | 'action'>
type SubmitResult = void | Response | NormalizedApiResponse

type ValidatedFormProps = FormProps & {
  children: (errors: FieldErrors, state: { isSubmitting: boolean }) => ReactNode
  validate?: (values: FormData) => FieldErrors
  onValidSubmit: (values: FormData) => SubmitResult | Promise<SubmitResult>
  /** Supply only when retrying is safe and reuses the same idempotency key or operation token. */
  onRetry?: (values: FormData) => SubmitResult | Promise<SubmitResult>
  successMessage?: string
  fieldsLabel?: string
}

function isField(element: EventTarget) {
  return element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
}

function cloneFormData(values: FormData): FormData {
  const copy = new FormData()
  for (const [name, value] of values.entries()) copy.append(name, value)
  return copy
}

export function ValidatedForm({ children, validate, onValidSubmit, onRetry, successMessage, fieldsLabel = 'Form fields', onReset, ...props }: ValidatedFormProps) {
  const [errors, setErrors] = useState<FieldErrors>(Object.create(null))
  const [serverErrors, setServerErrors] = useState<FieldErrors>(Object.create(null))
  const [formError, setFormError] = useState<string>()
  const [mutationError, setMutationError] = useState<unknown>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitSucceeded, setSubmitSucceeded] = useState(false)
  const touched = useRef(new Set<string>())
  const submitting = useRef(false)
  const lastSubmission = useRef<{ form: HTMLFormElement; values: FormData } | null>(null)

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

  function applyApiResponse(form: HTMLFormElement, response: NormalizedApiResponse) {
    const fields = Array.from(form.elements).flatMap((element) => {
      if (!isField(element) || !element.name) return []
      const label = Array.from(element.labels ?? []).map((item) => item.textContent?.trim()).find(Boolean)
      return [{ name: element.name, label: label || element.getAttribute('aria-label') || element.name }]
    })
    const mapped = mapApiValidationErrors(response, fields)
    setServerErrors(mapped.fieldErrors)
    const isValidationResponse = response.httpStatus === 400 && response.responseCode === 'E001'
    if (isValidationResponse) {
      setFormError(mapped.formMessage ?? 'Please review the highlighted fields.')
      setMutationError(undefined)
      setSubmitSucceeded(false)
    } else if (response.isSuccess) {
      setFormError(undefined)
      setMutationError(undefined)
      setSubmitSucceeded(true)
    } else {
      setFormError(undefined)
      setMutationError(response)
      setSubmitSucceeded(false)
    }
    Object.keys(mapped.fieldErrors).forEach((name) => touched.current.add(name))
  }

  async function submit(values: FormData, form: HTMLFormElement, retry = false) {
    if (submitting.current) return
    const handler = retry ? onRetry : onValidSubmit
    if (!handler) return

    submitting.current = true
    setIsSubmitting(true)
    setFormError(undefined)
    setMutationError(undefined)
    setSubmitSucceeded(false)

    try {
      const result = await handler(values)
      if (result instanceof Response) applyApiResponse(form, await normalizeApiResponse(result))
      else if (result) applyApiResponse(form, result)
      else setSubmitSucceeded(true)
    } catch (error) {
      setMutationError(error)
      setSubmitSucceeded(false)
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  function retryLastSubmission() {
    const previous = lastSubmission.current
    if (previous && onRetry) void submit(previous.values, previous.form, true)
  }

  return (
    <form
      {...props}
      aria-busy={isSubmitting}
      noValidate
      onBlur={(event) => {
        const field = event.target
        if (isField(field) && field.name && field.willValidate) {
          touched.current.add(field.name)
          check(event.currentTarget)
        }
      }}
      onChange={(event) => {
        const field = event.target
        if (isField(field) && field.name) {
          lastSubmission.current = null
          setServerErrors((current) => {
            if (!Object.hasOwn(current, field.name)) return current
            const next = { ...current }
            delete next[field.name]
            return next
          })
          setFormError(undefined)
          setMutationError(undefined)
          setSubmitSucceeded(false)
        }
        if (touched.current.size) check(event.currentTarget)
      }}
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const { values, firstInvalid } = check(form, true, (event.nativeEvent as SubmitEvent).submitter)
        if (firstInvalid) {
          setFormError(undefined)
          setMutationError(undefined)
          setSubmitSucceeded(false)
          firstInvalid.focus()
        } else {
          setServerErrors(Object.create(null))
          lastSubmission.current = { form, values: cloneFormData(values) }
          await submit(values, form)
        }
      }}
      onReset={(event) => {
        onReset?.(event)
        if (event.defaultPrevented) return
        touched.current.clear()
        setErrors(Object.create(null))
        setServerErrors(Object.create(null))
        setFormError(undefined)
        setMutationError(undefined)
        setSubmitSucceeded(false)
        lastSubmission.current = null
      }}
    >
      <MutationFeedback
        status={isSubmitting ? 'pending' : mutationError !== undefined ? 'error' : submitSucceeded ? 'success' : 'idle'}
        label="Submitting…"
        error={mutationError}
        successMessage={successMessage}
        onRetry={onRetry ? retryLastSubmission : undefined}
      />
      {formError && <Alert tone="danger">{formError}</Alert>}
      <fieldset className="ui-form-fields" disabled={isSubmitting}>
        <legend className="visually-hidden">{fieldsLabel}</legend>
        {children({ ...serverErrors, ...errors }, { isSubmitting })}
      </fieldset>
    </form>
  )
}
