import { apiFetch, apiJson, normalizeApiResponse } from './httpClient'
import type { NormalizedApiResponse } from './types'

export interface RegisterRequest {
  fullName: string
  email: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface VerifyOtpRequest {
  email: string
  otp: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface LogoutRequest {
  refreshToken: string
}

export interface GoogleSignInRequest {
  idToken: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  resetPasswordKey: string
  newPassword: string
}

export interface AuthTokens {
  userId: string
  accessToken: string
  refreshToken: string
}

export interface OtpRequestResult {
  otpExpirySeconds: number
}

export interface VerifyOtpResult {
  resetPasswordKey: string
  action: string
}

async function sendAuthJson<T>(endpoint: string, body: unknown, method: 'POST' | 'PATCH' = 'POST') {
  const response = await apiJson(`auth/${endpoint}`, body, { method })
  return normalizeApiResponse<T>(response)
}

/** Start customer registration and request a verification OTP. */
export function register(request: RegisterRequest): Promise<NormalizedApiResponse<OtpRequestResult>> {
  return sendAuthJson('register', request)
}

/** Authenticate with local email and password credentials. */
export function login(request: LoginRequest): Promise<NormalizedApiResponse<AuthTokens>> {
  return sendAuthJson('login', request)
}

/** Verify a registration or password-recovery OTP. */
export function verifyOtp(request: VerifyOtpRequest): Promise<NormalizedApiResponse<VerifyOtpResult>> {
  return sendAuthJson('verify', request)
}

/** Exchange a refresh token for a renewed access and refresh token pair. */
export function refreshToken(request: RefreshTokenRequest): Promise<NormalizedApiResponse<AuthTokens>> {
  return sendAuthJson('refresh-token', request)
}

/** Revoke a refresh token. */
export function logout(request: LogoutRequest): Promise<NormalizedApiResponse<null>> {
  return sendAuthJson('logout', request)
}

/** Authenticate with a Google ID token. */
export async function googleSignIn(request: GoogleSignInRequest): Promise<NormalizedApiResponse<AuthTokens>> {
  const response = await apiFetch('auth/google-sign-in', {
    method: 'POST',
    query: { idToken: request.idToken },
  })
  return normalizeApiResponse<AuthTokens>(response)
}

/** Request a password-recovery OTP. */
export function forgotPassword(request: ForgotPasswordRequest): Promise<NormalizedApiResponse<OtpRequestResult>> {
  return sendAuthJson('forgot-password', request)
}

/** Set a new password using the reset key from OTP verification. */
export function resetPassword(request: ResetPasswordRequest): Promise<NormalizedApiResponse<null>> {
  return sendAuthJson('reset-password', request, 'PATCH')
}

export const authService = {
  login,
  logout,
  register,
  verifyOtp,
  refreshToken,
  googleSignIn,
  forgotPassword,
  resetPassword,
}
