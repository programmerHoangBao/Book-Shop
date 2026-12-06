import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthProvider'
import { hasAnyRole, type AppRole } from './roles'
import { ForbiddenPage } from '../pages/ErrorPages'

export function RequireRoles({ allowedRoles }: { allowedRoles: readonly AppRole[] }) {
  const { isAuthenticated, roles } = useAuth()
  const location = useLocation()

  // This guard only controls page presentation; API endpoints enforce their own policies.
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!hasAnyRole(roles, allowedRoles)) return <ForbiddenPage />
  return <Outlet />
}
