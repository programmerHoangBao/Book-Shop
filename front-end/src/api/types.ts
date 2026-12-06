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
  data: T
}
