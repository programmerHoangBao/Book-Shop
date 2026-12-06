export type ApiErrorCategory = 'business' | 'network' | 'server' | 'unknown'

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function getDetails(error: unknown): ErrorDetails {
  if (typeof Response !== 'undefined' && error instanceof Response) {
    return { httpStatus: error.status }
  }

  if (!isRecord(error)) return {}

  const response = isRecord(error.response) ? error.response : undefined
  const responseData = response && isRecord(response.data) ? response.data : undefined
  const httpStatus = [error.httpStatus, error.status, response?.status]
    .find((value): value is number => typeof value === 'number')
  const responseCode = [error.responseCode, responseData?.responseCode]
    .find((value): value is string => typeof value === 'string')
  const message = [error.message, responseData?.message]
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

  if ((httpStatus !== undefined && httpStatus >= 400 && httpStatus < 500) || responseCode?.startsWith('E')) {
    const fallback = httpStatus === 401
      ? 'Sign in to continue.'
      : httpStatus === 403
        ? 'You do not have permission to do that.'
        : httpStatus === 429
          ? 'Too many requests. Please try again later.'
          : 'The request could not be completed.'
    return {
      category: 'business',
      message: details.message ?? fallback,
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
