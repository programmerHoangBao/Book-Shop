import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { LoadingIndicator } from '../components/ui'
import { NotFoundPage } from '../pages/ErrorPages'
import { DirectoryPage, PendingPage } from '../pages/RoutePages'
import { BookPage, CatalogPage } from '../pages/storefront/CatalogPages'
import { HomePage } from '../pages/storefront/HomePage'
import { RequireRoles } from '../auth/RouteGuards'
import type { AppRole } from '../auth/roles'

const DesignSystemPage = import.meta.env.DEV ? lazy(() => import('../pages/DesignSystemPage')) : null

interface RouteSection {
  path: string
  label: string
  allowedRoles: readonly AppRole[]
  pages: readonly { path: string; label: string }[]
}

const sections: RouteSection[] = [
  {
    path: 'account', label: 'My account', allowedRoles: ['Customer'],
    pages: [
      { path: 'profile', label: 'Profile' },
      { path: 'addresses', label: 'Delivery addresses' },
      { path: 'orders', label: 'Order history' },
      { path: 'returns', label: 'My returns' },
    ],
  },
  {
    path: 'staff', label: 'Staff workspace', allowedRoles: ['Admin', 'Manager', 'Employee'],
    pages: [
      { path: 'orders', label: 'Manage orders' },
      { path: 'inventory', label: 'Store inventory' },
      { path: 'returns', label: 'Process returns' },
      { path: 'reports', label: 'Reports' },
    ],
  },
  {
    path: 'admin', label: 'Administration', allowedRoles: ['Admin'],
    pages: [
      { path: 'catalog', label: 'Manage books' },
      { path: 'categories', label: 'Categories' },
      { path: 'stores', label: 'Stores' },
      { path: 'users', label: 'User management' },
      { path: 'promotions', label: 'Promotions' },
    ],
  },
]

export function AppRoutes() {
  return (
    <Routes>
      {DesignSystemPage && (
        <Route path="design-system" element={
          <Suspense fallback={<LoadingIndicator />}><DesignSystemPage /></Suspense>
        } />
      )}
      <Route path="/" element={<HomePage />} />
      <Route path="catalog" element={<CatalogPage />} />
      <Route path="books/:bookId" element={<BookPage />} />
      <Route path="login" element={<PendingPage title="Sign in" back={{ path: '/register', label: 'Create an account' }} />} />
      <Route path="register" element={<PendingPage title="Create an account" back={{ path: '/login', label: 'Sign in' }} />} />
      {sections.map(({ path, label, allowedRoles, pages }) => (
        <Route path={path} key={path} element={<RequireRoles allowedRoles={allowedRoles} />}>
          <Route index element={<DirectoryPage title={label} links={[...pages]} />} />
          {pages.map((page) => (
            <Route
              key={page.path}
              path={page.path}
              element={<PendingPage title={page.label} back={{ path: `/${path}`, label }} />}
            />
          ))}
        </Route>
      ))}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
