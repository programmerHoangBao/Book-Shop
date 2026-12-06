/** Common response envelope returned by the backend API. */
export interface ApiResponse<T = unknown> {
  isSuccess: boolean
  responseCode: string
  message: string
  httpStatus: number
  data: T
}

/** Normalized result for both enveloped and raw endpoint responses. */
export interface NormalizedApiResponse<T = unknown> {
  isSuccess: boolean
  responseCode?: string
  message?: string
  httpStatus: number
  retryAfterSeconds?: number
  data: T
}

/** Object-shaped collection responses retain their paging and endpoint metadata. */
export interface ItemsResponse<T> {
  items: T[]
  currentPage?: number
  pageSize?: number
  totalItems?: number
  totalPages?: number
  nextCursor?: string | null
  [metadata: string]: unknown
}

/** Endpoints may return a raw array or an object containing `items` and metadata. */
export type ApiCollection<T> = T[] | ItemsResponse<T>
