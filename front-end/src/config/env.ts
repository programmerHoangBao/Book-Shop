export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || '/api'
export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || undefined
export const currencyCode = import.meta.env.VITE_CURRENCY_CODE?.trim().toUpperCase() || 'USD'

/** Join an endpoint such as "books" to the configured API base path. */
export function apiUrl(endpoint: string): string {
  return `${apiBaseUrl.replace(/\/+$/, '')}/${endpoint.replace(/^\/+/, '')}`
}
