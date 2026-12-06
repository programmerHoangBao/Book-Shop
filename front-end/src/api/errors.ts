export type ApiErrorCategory = 'unauthenticated' | 'forbidden' | 'business' | 'network' | 'server' | 'unknown'

export interface MappedApiError {
  category: ApiErrorCategory
  message: string
  httpStatus?: number
  responseCode?: string
}

interface ErrorDetails {
  httpStatus?: number
  responseCode?: string
  message?: string
  name?: string
}

const internalDetailPatterns = [
  /(?:^|\r?\n)\s*at\s+/i,
  /(?:^|\s)at\s+[\w.$<>/\\-]+\s*\([^)]*:\d+:\d+\)/i,
  /\b(?:stack trace|inner exception|[\w.]*exception|system\.[\w.]+|microsoft\.[\w.]+|sql|sequence contains no elements)\b/i,
  /object reference not set to an instance of an object/i,
  /\b[A-Z]:\\[^\s]+/i,
  /(?:^|\s)\/(?:[^/\s]+\/)+[^/\s]+:\d+(?::\d+)?/i,
  /\b(?:SELECT|INSERT|UPDATE|DELETE)\b[\s\S]*\b(?:FROM|INTO|WHERE)\b/i,
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Return only concise, user-facing text; omit stack traces and internal diagnostics. */
export function sanitizeApiMessage(message: string | undefined): string | undefined {
  const safeMessage = message?.trim()
  if (!safeMessage || safeMessage.length > 240 || /[\r\n]/.test(safeMessage)) return undefined
  if (safeMessage.startsWith('{') || safeMessage.startsWith('[')) return undefined
  if (internalDetailPatterns.some((pattern) => pattern.test(safeMessage))) return undefined
  return safeMessage
}

function getDetails(error: unknown): ErrorDetails {
  if (typeof Response !== 'undefined' && error instanceof Response) {
    return { httpStatus: error.status }
  }

  if (!isRecord(error)) return {}

  const response = isRecord(error.response) ? error.response : undefined
  const responseData = response && isRecord(response.data) ? response.data : undefined
  const isNormalizedResponse = typeof error.httpStatus === 'number' && typeof error.isSuccess === 'boolean'
  const httpStatus = [error.httpStatus, error.status, response?.status]
    .find((value): value is number => typeof value === 'number')
  const responseCode = [error.responseCode, responseData?.responseCode]
    .find((value): value is string => typeof value === 'string')
  const message = [isNormalizedResponse ? error.message : undefined, responseData?.message, error instanceof Error ? undefined : error.message]
    .find((value): value is string => typeof value === 'string' && value.length > 0)

  return {
    httpStatus,
    responseCode,
    message,
    name: typeof error.name === 'string' ? error.name : undefined,
  }
}

function isNetworkFailure(error: unknown, details: ErrorDetails): boolean {
  if (details.httpStatus !== undefined) return false
  if (details.name === 'NetworkError') return true

  const message = details.message ?? (error instanceof Error ? error.message : '')
  return /failed to fetch|fetch failed|network error|networkerror|load failed|connection (?:refused|reset|lost)|econnrefused|econnreset|enotfound|etimedout|err_network/i.test(message)
}

/** Convert thrown errors and failed API responses into consistent user-facing categories. */
export function mapApiError(error: unknown): MappedApiError {
  const details = getDetails(error)
  const httpStatus = details.httpStatus
  const responseCode = details.responseCode

  if (httpStatus !== undefined && httpStatus >= 500) {
    return {
      category: 'server',
      message: 'The server is having trouble. Please try again later.',
      httpStatus,
      responseCode,
    }
  }

  if (isNetworkFailure(error, details)) {
    return {
      category: 'network',
      message: 'Unable to reach the server. Check your connection and try again.',
    }
  }

  if (httpStatus === 401) {
    return {
      category: 'unauthenticated',
      message: sanitizeApiMessage(details.message) ?? 'Sign in to continue.',
      httpStatus,
      responseCode,
    }
  }

  if (httpStatus === 403) {
    return {
      category: 'forbidden',
      message: sanitizeApiMessage(details.message) ?? 'You do not have permission to do that.',
      httpStatus,
      responseCode,
    }
  }

  if ((httpStatus !== undefined && httpStatus >= 400 && httpStatus < 500) || responseCode?.startsWith('E')) {
    return {
      category: 'business',
      message: sanitizeApiMessage(details.message)
        ?? (httpStatus === 429 ? 'Too many requests. Please try again later.' : 'The request could not be completed.'),
      httpStatus,
      responseCode,
    }
  }

  return {
    category: 'unknown',
    message: 'Something went wrong. Please try again.',
    httpStatus,
    responseCode,
  }
}
