import type { NormalizedApiResponse } from './types'

export interface FormFieldReference {
  name: string
  label?: string
}

export interface ApiFormErrors {
  fieldErrors: Partial<Record<string, string>>
  formMessage?: string
}

interface ValidationIssue {
  field?: string
  message: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function collectIssues(data: unknown): ValidationIssue[] {
  if (Array.isArray(data)) {
    return data.flatMap((item): ValidationIssue[] => {
      if (typeof item === 'string') return [{ message: item }]
      if (!isRecord(item) || typeof item.message !== 'string') return []

      const field = [item.field, item.propertyName, item.name].find((value): value is string => typeof value === 'string')
      return [{ field, message: item.message }]
    })
  }

  if (typeof data === 'string') return [{ message: data }]
  if (!isRecord(data)) return []

  const source = isRecord(data.errors) ? data.errors : data
  return Object.entries(source).flatMap(([field, value]): ValidationIssue[] => {
    const messages = Array.isArray(value) ? value : [value]
    return messages.flatMap((message): ValidationIssue[] =>
      typeof message === 'string' ? [{ field, message }] : [],
    )
  })
}

function aliasesFor(field: FormFieldReference): string[] {
  const spacedName = field.name.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  return [field.name, spacedName, field.label].filter((value): value is string => Boolean(value?.trim()))
}

function containsAlias(value: string, alias: string): boolean {
  const escaped = alias.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'iu').test(value)
}

function findField(issue: ValidationIssue, fields: readonly FormFieldReference[]): FormFieldReference | undefined {
  if (issue.field) {
    const keyedField = fields.find((field) => aliasesFor(field).some((alias) => containsAlias(issue.field!, alias)))
    if (keyedField) return keyedField
  }

  return fields.find((field) => aliasesFor(field).some((alias) => containsAlias(issue.message, alias)))
}

/** Map E001 validation details to known controls; keep unmatched details at form level. */
export function mapApiValidationErrors(
  response: NormalizedApiResponse,
  fields: readonly FormFieldReference[],
): ApiFormErrors {
  if (response.isSuccess) return { fieldErrors: {} }
  if (response.httpStatus !== 400 || response.responseCode !== 'E001') {
    return { fieldErrors: {}, formMessage: response.message }
  }

  const fieldErrors = Object.create(null) as Partial<Record<string, string>>
  const formMessages: string[] = []
  const issues = collectIssues(response.data)

  for (const issue of issues) {
    const field = findField(issue, fields)
    if (field) {
      fieldErrors[field.name] = fieldErrors[field.name]
        ? `${fieldErrors[field.name]} ${issue.message}`
        : issue.message
    } else {
      formMessages.push(issue.message)
    }
  }

  return {
    fieldErrors,
    formMessage: formMessages.length
      ? formMessages.join(' ')
      : issues.length === 0
        ? response.message
        : undefined,
  }
}
