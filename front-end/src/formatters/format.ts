const unavailableValue = '—'

/** Format a numeric amount using the storefront currency and the viewer's locale. */
export function formatCurrency(value: number | null | undefined, currencyCode: string, locale?: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return unavailableValue

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode.trim().toUpperCase(),
  }).format(value)
}

/** Format a count or inventory quantity without dropping meaningful fractions. */
export function formatQuantity(value: number | null | undefined, locale?: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return unavailableValue

  return new Intl.NumberFormat(locale, { maximumSignificantDigits: 21 }).format(value)
}

/** Convert a UTC timestamp to the viewer's local time for display only. */
export function formatUtcDateTime(value: string | null | undefined, locale?: string) {
  const timestamp = value?.trim()
  if (!timestamp) return unavailableValue

  if (/^\d{4}-\d{2}-\d{2}$/.test(timestamp)) {
    const dateOnly = new Date(`${timestamp}T00:00:00Z`)
    if (Number.isNaN(dateOnly.getTime())) return unavailableValue
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(dateOnly)
  }

  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)
  const utcTimestamp = hasTimezone ? timestamp : `${timestamp}Z`
  const date = new Date(utcTimestamp)
  if (Number.isNaN(date.getTime())) return unavailableValue

  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
