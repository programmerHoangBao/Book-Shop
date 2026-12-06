const invalidationEventName = 'book-shop:query-invalidation'

const relatedQueryKeys: Record<string, string[]> = {
  books: ['books'],
  category: ['categories', 'books'],
  store: ['stores', 'inventory', 'books', 'reports'],
  inventory: ['inventory', 'books'],
  orders: ['orders', 'invoices', 'reports'],
  cart: ['cart'],
  returns: ['returns', 'orders', 'invoices'],
  reviews: ['reviews', 'books'],
  promotion: ['promotions', 'books'],
  promotions: ['promotions', 'books'],
  users: ['users'],
  notifications: ['notifications'],
}

/** Notify mounted query views that one or more resource groups have changed. */
export function invalidateQueries(...queryKeys: string[]) {
  if (typeof window === 'undefined' || queryKeys.length === 0) return
  window.dispatchEvent(new CustomEvent(invalidationEventName, { detail: [...new Set(queryKeys)] }))
}

/** Subscribe a mounted query view to successful mutations that affect its resource. */
export function subscribeToQueryInvalidation(queryKey: string, onInvalidate: () => void) {
  if (typeof window === 'undefined') return () => undefined

  const listener = (event: Event) => {
    const keys: unknown = (event as CustomEvent<unknown>).detail
    if (Array.isArray(keys) && keys.includes(queryKey)) onInvalidate()
  }

  window.addEventListener(invalidationEventName, listener)
  return () => window.removeEventListener(invalidationEventName, listener)
}

/** Invalidate the endpoint's resource and any related views after a successful write. */
export function invalidateQueriesForMutation(endpoint: string) {
  const path = endpoint.split(/[?#]/, 1)[0].replace(/^\/+/, '')
  const [resource, id] = path.split('/')
  if (!resource) return

  const resourceKey = resource.toLowerCase()
  const keys = relatedQueryKeys[resourceKey] ?? [resourceKey]
  const entityKey = id && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id) ? `${resourceKey}:${id.toLowerCase()}` : undefined
  invalidateQueries(...keys, ...(entityKey ? [entityKey] : []))
}
