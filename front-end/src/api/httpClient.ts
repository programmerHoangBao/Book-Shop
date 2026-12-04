import { apiUrl } from '../config/env'

/** Fetch a backend endpoint relative to the configured API base. */
export function apiFetch(endpoint: string, options?: RequestInit): Promise<Response> {
  return fetch(apiUrl(endpoint), options)
}
