export type AppRole = 'Admin' | 'Manager' | 'Employee' | 'Customer'

/** Match role claims without depending on how the backend capitalizes them. */
export function hasAnyRole(userRoles: readonly string[], allowedRoles: readonly AppRole[]): boolean {
  const normalizedRoles = new Set(userRoles.map((role) => role.trim().toLowerCase()))
  return allowedRoles.some((role) => normalizedRoles.has(role.toLowerCase()))
}
