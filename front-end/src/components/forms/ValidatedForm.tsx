import { useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { normalizeApiResponse } from '../../api/httpClient'
import { mapApiError } from '../../api/errors'
import { mapApiValidationErrors } from '../../api/validation'
import type { NormalizedApiResponse } from '../../api/types'
import { Alert } from '../ui'

type FieldErrors = Partial<Record<string, string>>
type FormProps = Omit<ComponentProps<'form'>, 'children' | 'onBlur' | 'onChange' | 'onSubmit' | 'noValidate' | 'action'>
type SubmitResult = void | Response | NormalizedApiResponse

type ValidatedFormProps = FormProps & {
  children: (errors: FieldErrors) => ReactNode
  validate?: (values: FormData) => FieldErrors
  onValidSubmit: (values: FormData) => SubmitResult | Promise<SubmitResult>
}

function isField(element: EventTarget) {
  return element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
}

export function ValidatedForm({ children, validate, onValidSubmit, onReset, ...props }: ValidatedFormProps) {
  const [errors, setErrors] = useState<FieldErrors>(Object.create(null))
  const [serverErrors, setServerErrors] = useState<FieldErrors>(Object.create(null))
  const [formError, setFormError] = useState<string>()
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

  function applyApiResponse(form: HTMLFormElement, response: NormalizedApiResponse) {
    const fields = Array.from(form.elements).flatMap((element) => {
      if (!isField(element) || !element.name) return []
      const label = Array.from(element.labels ?? []).map((item) => item.textContent?.trim()).find(Boolean)
      return [{ name: element.name, label: label || element.getAttribute('aria-label') || element.name }]
    })
    const mapped = mapApiValidationErrors(response, fields)
    setServerErrors(mapped.fieldErrors)
    const isValidationResponse = response.httpStatus === 400 && response.responseCode === 'E001'
    setFormError(isValidationResponse
      ? mapped.formMessage
      : response.isSuccess ? undefined : mapApiError(response).message)
    Object.keys(mapped.fieldErrors).forEach((name) => touched.current.add(name))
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
        const field = event.target
        if (isField(field) && field.name) {
          setServerErrors((current) => {
            if (!Object.hasOwn(current, field.name)) return current
            const next = { ...current }
            delete next[field.name]
            return next
          })
          setFormError(undefined)
        }
        if (touched.current.size) check(event.currentTarget)
      }}
      onSubmit={async (event) => {
        event.preventDefault()
        const form = event.currentTarget
        const { values, firstInvalid } = check(form, true, (event.nativeEvent as SubmitEvent).submitter)
        if (firstInvalid) firstInvalid.focus()
        else {
          setServerErrors(Object.create(null))
          setFormError(undefined)
          try {
            const result = await onValidSubmit(values)
            if (result instanceof Response) applyApiResponse(form, await normalizeApiResponse(result))
            else if (result) applyApiResponse(form, result)
          } catch (error) {
            setFormError(mapApiError(error).message)
          }
        }
      }}
      onReset={(event) => {
        onReset?.(event)
        if (event.defaultPrevented) return
        touched.current.clear()
        setErrors(Object.create(null))
        setServerErrors(Object.create(null))
        setFormError(undefined)
      }}
    >
      {formError && <Alert tone="danger">{formError}</Alert>}
      {children({ ...serverErrors, ...errors })}
    </form>
  )
}
