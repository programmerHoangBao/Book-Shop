import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { authService } from '../api/auth'
import type { AuthTokens } from '../api/auth'
import { registerApiAuthProvider } from '../api/httpClient'
import { useNavigate } from 'react-router'

export interface AuthenticatedUser {
  userId: string
  name?: string
  email?: string
}

export interface AuthContextValue {
  session: AuthTokens | null
  user: AuthenticatedUser | null
  accessToken: string | null
  refreshToken: string | null
  roles: readonly string[]
  isAuthenticated: boolean
  setSession: (session: AuthTokens) => void
  clearSession: () => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const roleClaimNames = new Set([
  'role',
  'roles',
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
])

const nameClaimNames = [
  'name',
  'unique_name',
  'preferred_username',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
]

const emailClaimNames = [
  'email',
  'emailaddress',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function decodeJwtClaims(accessToken: string): Record<string, unknown> {
  const payload = accessToken.split('.')[1]
  if (!payload) return {}

  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0))
    const claims: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return isRecord(claims) ? claims : {}
  } catch {
    return {}
  }
}

function findStringClaim(claims: Record<string, unknown>, names: readonly string[]): string | undefined {
  const acceptedNames = new Set(names.map((name) => name.toLowerCase()))
  const match = Object.entries(claims).find(([name, value]) =>
    acceptedNames.has(name.toLowerCase()) && typeof value === 'string' && value.trim().length > 0,
  )
  const value = match?.[1]
  return typeof value === 'string' ? value : undefined
}

function findRoles(claims: Record<string, unknown>): string[] {
  return [...new Set(Object.entries(claims).flatMap(([name, value]) => {
    if (!roleClaimNames.has(name.toLowerCase())) return []
    return (Array.isArray(value) ? value : [value]).flatMap((role) =>
      typeof role === 'string' && role.trim() ? [role.trim()] : [],
    )
  }))]
}

function readIdentity(session: AuthTokens): { user: AuthenticatedUser; roles: string[] } {
  const claims = decodeJwtClaims(session.accessToken)
  const name = findStringClaim(claims, nameClaimNames)
  const email = findStringClaim(claims, emailClaimNames)

  return {
    user: {
      userId: session.userId,
      ...(name ? { name } : {}),
      ...(email ? { email } : {}),
    },
    roles: findRoles(claims),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // The backend returns tokens in JSON and defines no cookie contract; keep the session in memory.
  const [session, updateSession] = useState<AuthTokens | null>(null)
  const sessionRef = useRef<AuthTokens | null>(null)
  const navigate = useNavigate()

  const setSession = useCallback((nextSession: AuthTokens) => {
    sessionRef.current = nextSession
    updateSession(nextSession)
  }, [])
  const clearSession = useCallback(() => {
    sessionRef.current = null
    updateSession(null)
  }, [])
  const logout = useCallback(async () => {
    const refreshToken = sessionRef.current?.refreshToken
    clearSession()
    navigate('/login', { replace: true })

    if (!refreshToken) return
    try {
      await authService.logout({ refreshToken })
    } catch {
      // Local sign-out must still complete when the server cannot be reached.
    }
  }, [clearSession, navigate])

  useEffect(() => registerApiAuthProvider({
    getAccessToken: () => sessionRef.current?.accessToken,
    refreshAccessToken: async () => {
      const activeSession = sessionRef.current
      const refreshToken = activeSession?.refreshToken
      if (!refreshToken) return { expired: true }

      const result = await authService.refreshToken({ refreshToken })
      // A logout or account switch may have happened while renewal was in flight.
      if (sessionRef.current !== activeSession) return null

      if (result.isSuccess && result.data?.accessToken && result.data?.refreshToken) {
        setSession(result.data)
        return { accessToken: result.data.accessToken }
      }

      if (result.httpStatus === 401) return { expired: true }
      return null
    },
    onSessionInvalid: () => {
      clearSession()
      navigate('/login', { replace: true, state: { reason: 'session-expired' } })
    },
  }), [clearSession, navigate, setSession])

  const identity = useMemo(() => session ? readIdentity(session) : null, [session])

  const value = useMemo<AuthContextValue>(() => ({
    session,
    user: identity?.user ?? null,
    accessToken: session?.accessToken ?? null,
    refreshToken: session?.refreshToken ?? null,
    roles: identity?.roles ?? [],
    isAuthenticated: Boolean(session?.accessToken),
    setSession,
    clearSession,
    logout,
  }), [session, identity, setSession, clearSession, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider.')
  return context
}
