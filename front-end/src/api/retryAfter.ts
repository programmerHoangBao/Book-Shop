/** Read Retry-After as either delay-seconds or an HTTP date. */
export function parseRetryAfterSeconds(value: string | null, now = Date.now()): number | undefined {
  const retryAfter = value?.trim()
  if (!retryAfter) return undefined

  if (/^\d+$/.test(retryAfter)) {
    const seconds = Number(retryAfter)
    return Number.isFinite(seconds) ? Math.min(seconds, Number.MAX_SAFE_INTEGER) : undefined
  }

  const retryAt = Date.parse(retryAfter)
  if (!Number.isFinite(retryAt)) return undefined
  return Math.max(0, Math.ceil((retryAt - now) / 1000))
}
