import { apiUrl } from '../config/env'

type QueryValue = string | number | boolean | null | undefined
export type QueryParams = URLSearchParams | Readonly<Record<string, QueryValue | readonly QueryValue[]>>
export type ApiRequestOptions = RequestInit & { query?: QueryParams }
type BodyOptions = Omit<ApiRequestOptions, 'body'>

import { invalidateQueriesForMutation } from './queryInvalidation'
import type { ApiResponse, NormalizedApiResponse } from './types'
import { parseRetryAfterSeconds } from './retryAfter'

type QueryValue = string | number | boolean | null | undefined
export type QueryParams = URLSearchParams | Readonly<Record<string, QueryValue | readonly QueryValue[]>>
export type ApiRequestOptions = RequestInit & { query?: QueryParams; accessToken?: string; requiresAuth?: boolean }
type BodyOptions = Omit<ApiRequestOptions, 'body'>

export type ApiAccessTokenProvider = () => string | null | undefined
export type ApiTokenRefreshResult = { accessToken: string } | { expired: true } | null

export interface ApiAuthProvider {
  getAccessToken: ApiAccessTokenProvider
  refreshAccessToken: () => Promise<ApiTokenRefreshResult>
  onSessionInvalid: () => void
}

const noAuthProvider: ApiAuthProvider = {
  getAccessToken: () => undefined,
  refreshAccessToken: async () => null,
  onSessionInvalid: () => undefined,
}
let authProvider = noAuthProvider
let pendingTokenRefresh: { provider: ApiAuthProvider; promise: Promise<string | null> } | null = null

/** Register the active session and its refresh behavior for protected requests. */
export function registerApiAuthProvider(provider: ApiAuthProvider): () => void {
  authProvider = provider
  return () => {
    if (authProvider === provider) authProvider = noAuthProvider
  }
}

function refreshAccessToken(): Promise<string | null> {
  const provider = authProvider
  if (pendingTokenRefresh?.provider === provider) return pendingTokenRefresh.promise

  // Publish the in-flight promise before invoking provider code. This makes
  // reentrant and simultaneous 401 handlers join the same refresh operation.
  const promise = Promise.resolve()
    .then(() => provider.refreshAccessToken())
    .then((result) => {
      if (result && 'expired' in result) {
        provider.onSessionInvalid()
        return null
      }
      return result?.accessToken ?? null
    })
    .finally(() => {
      if (pendingTokenRefresh?.promise === promise) pendingTokenRefresh = null
    })
  pendingTokenRefresh = { provider, promise }

  return promise
}

function encodeQuery(query: QueryParams): string {
  if (query instanceof URLSearchParams) return query.toString()

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item != null) params.append(key, String(item))
    }
  }
  return params.toString()
}

function appendQuery(endpoint: string, query: QueryParams): string {
  const encoded = encodeQuery(query)
  if (!encoded) return endpoint

  const hashIndex = endpoint.indexOf('#')
  const end = hashIndex === -1 ? endpoint.length : hashIndex
  const path = endpoint.slice(0, end)
  const queryIndex = path.indexOf('?')
  let separator = '?'
  if (queryIndex !== -1) {
    separator = queryIndex === path.length - 1 || path.endsWith('&') ? '' : '&'
  }
  return path + separator + encoded + endpoint.slice(end)
}


/** Fetch a backend endpoint relative to the configured API base. */
export function apiFetch(endpoint: string, { query, ...options }: ApiRequestOptions = {}): Promise<Response> {
  return fetch(apiUrl(query ? appendQuery(endpoint, query) : endpoint), options)
async function retryWithAccessToken(url: string, requestOptions: RequestInit, token: string): Promise<Response> {
  const retryHeaders = new Headers(requestOptions.headers)
  retryHeaders.set('Authorization', `Bearer ${token}`)
  const response = await fetch(url, { ...requestOptions, headers: retryHeaders })

  if (response.status === 401 && authProvider.getAccessToken() === token) {
    authProvider.onSessionInvalid()
  }
  return response
}

async function notifyMutationSuccess(response: Response, endpoint: string, method: string | undefined) {
  const normalizedMethod = method?.toUpperCase() ?? 'GET'
  if (!response.ok || ['GET', 'HEAD', 'OPTIONS'].includes(normalizedMethod)) return response

  try {
    const body: unknown = await response.clone().json()
    if (isApiResponse(body) && !body.isSuccess) return response
  } catch {
    // Successful empty and non-JSON responses still represent completed writes.
  }

  invalidateQueriesForMutation(endpoint)
  return response
}

/** Fetch a backend endpoint relative to the configured API base. */
export async function apiFetch(endpoint: string, { query, accessToken, requiresAuth, ...options }: ApiRequestOptions = {}): Promise<Response> {
  const url = apiUrl(query ? appendQuery(endpoint, query) : endpoint)
  const headers = new Headers(options.headers)
  const token = accessToken ?? (requiresAuth ? authProvider.getAccessToken() : undefined)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const requestOptions: RequestInit = {
    ...options,
    credentials: options.credentials ?? 'omit',
    headers,
  }
  const response = await fetch(url, requestOptions)

  // Surface rate limits as returned; never replay writes without an idempotency strategy.
  if (!requiresAuth || accessToken !== undefined || response.status !== 401) {
    return notifyMutationSuccess(response, endpoint, requestOptions.method)
  }

  // Another request may already have renewed the session while this request was in flight.
  const latestAccessToken = authProvider.getAccessToken()
  if (latestAccessToken && latestAccessToken !== token) {
    const retriedResponse = await retryWithAccessToken(url, requestOptions, latestAccessToken)
    return notifyMutationSuccess(retriedResponse, endpoint, requestOptions.method)
  }

  let renewedAccessToken: string | null
  try {
    renewedAccessToken = await refreshAccessToken()
  } catch {
    // A network or server error during renewal should not hide the original API response.
    return response
  }
  if (!renewedAccessToken) return notifyMutationSuccess(response, endpoint, requestOptions.method)

  const retriedResponse = await retryWithAccessToken(url, requestOptions, renewedAccessToken)
  return notifyMutationSuccess(retriedResponse, endpoint, requestOptions.method)
}

/** Send a JSON body, using POST unless a method is supplied. */
export function apiJson(endpoint: string, body: unknown, options: BodyOptions = {}): Promise<Response> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  return apiFetch(endpoint, { ...options, method: options.method ?? 'POST', headers, body: JSON.stringify(body) })
}

/** Send form fields and files with the multipart boundary generated by fetch. */
export function apiFormData(endpoint: string, body: FormData, options: BodyOptions = {}): Promise<Response> {
  const headers = new Headers(options.headers)
  headers.delete('Content-Type')
  return apiFetch(endpoint, { ...options, method: options.method ?? 'POST', headers, body })
}
function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false

  const candidate = value as Record<string, unknown>
  return typeof candidate.isSuccess === 'boolean'
    && typeof candidate.responseCode === 'string'
    && typeof candidate.message === 'string'
    && typeof candidate.httpStatus === 'number'
    && 'data' in candidate
}

function isRateLimitResponse(value: unknown): value is { status: number; message: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false

  const candidate = value as Record<string, unknown>
  return candidate.status === 429 && typeof candidate.message === 'string'
}

/** Parse a response and unwrap the common envelope when the body has that shape. */
export async function normalizeApiResponse<T = unknown>(response: Response): Promise<NormalizedApiResponse<T>> {
  if (response.status === 204) {
    return { isSuccess: true, httpStatus: 204, data: null as T }
  }

  const text = await response.text()
  let body: unknown = null

  if (text.trim()) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }

  if (response.status === 429) {
    const retryAfterSeconds = parseRetryAfterSeconds(response.headers.get('Retry-After'))
    return {
      isSuccess: false,
      message: isRateLimitResponse(body) ? body.message : 'Too many requests. Please try again later.',
      httpStatus: response.status,
      ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
      data: body as T,
    }
  }

  if (response.status === 401) {
    // Preserve the unauthenticated middleware response for callers.
    return { isSuccess: false, httpStatus: response.status, data: body as T }
  }

  if (response.status === 403 && !isApiResponse(body)) {
    // A forbidden framework response is not evidence that the session is invalid.
    return { isSuccess: false, httpStatus: response.status, data: body as T }
  }

  if (isApiResponse(body)) {
    return {
      isSuccess: response.ok && body.isSuccess,
      responseCode: body.responseCode,
      message: body.message,
      httpStatus: response.status,
      // Keep the entire endpoint payload so page cursors and other metadata remain available.
      data: body.data as T,
    }
  }

  // Keep arrays distinct from `items` objects; do not flatten or discard pagination metadata.
  // This also preserves direct JSON objects (image uploads) and raw arrays (WeatherForecast).
  return {
    isSuccess: response.ok,
    httpStatus: response.status,
    data: body as T,
  }
}