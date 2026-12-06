import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Button } from '../components/ui'
import { useAuth } from '../auth/AuthProvider'
import { hasAnyRole, type AppRole } from '../auth/roles'
import './AppLayout.css'

const roleNavigation: { to: string; label: string; allowedRoles: readonly AppRole[] }[] = [
  { to: '/account', label: 'My account', allowedRoles: ['Customer'] },
  { to: '/staff', label: 'Staff', allowedRoles: ['Admin', 'Manager', 'Employee'] },
  { to: '/admin', label: 'Admin', allowedRoles: ['Admin'] },
]

function MainNavigation() {
  const [open, setOpen] = useState(false)
  const navigation = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const { isAuthenticated, roles, logout } = useAuth()

  useEffect(() => {
    if (!open) return

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }

    function handleOutsidePress(event: PointerEvent) {
      if (event.target instanceof Node && !navigation.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    function closeMenu() {
      setOpen(false)
    }

    const desktop = window.matchMedia('(min-width: 48rem)')
    desktop.addEventListener('change', closeMenu)
    document.addEventListener('keydown', handleEscape)
    document.addEventListener('pointerdown', handleOutsidePress)
    return () => {
      desktop.removeEventListener('change', closeMenu)
      document.removeEventListener('keydown', handleEscape)
      document.removeEventListener('pointerdown', handleOutsidePress)
    }
  }, [open])

  return (
    <nav aria-label="Main navigation" className="main-nav" ref={navigation}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <Button variant="secondary" className="menu-toggle" ref={toggle}
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={open} aria-controls="main-nav-links" onClick={() => setOpen(!open)}>
        Menu <span className="menu-chevron" aria-hidden="true" />
      </Button>
      <ul id="main-nav-links" className="nav-links" data-open={open}>
        <li><NavLink to="/catalog">Catalog</NavLink></li>
        {isAuthenticated
          ? roleNavigation.filter(({ allowedRoles }) => hasAnyRole(roles, allowedRoles)).map(({ to, label }) => (
              <li key={to}><NavLink to={to}>{label}</NavLink></li>
            ))
          : <li><NavLink className="sign-in" to="/login">Sign in</NavLink></li>}
        {isAuthenticated && (
          <li><button className="nav-action" type="button" onClick={() => void logout()}>Sign out</button></li>
        )}
      </ul>
    </nav>
  )
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { pathname, key } = useLocation()
  const content = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname
      content.current?.focus()
    }
  }, [pathname])

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header id="page-top" className="site-header" tabIndex={-1}>
        <Link to="/" className="brand">
          <span className="book-mark" aria-hidden="true" />
          Book Shop
        </Link>
        <MainNavigation key={key} />
      </header>
      <main className="page-container" id="main-content" aria-label="Main content" tabIndex={-1} ref={content}>
        {children}
      </main>
      <footer className="site-footer">
        <small>© {new Date().getFullYear()} Book Shop</small>
        <a href="#page-top">Back to top <span aria-hidden="true">↑</span></a>
      </footer>
    </div>
  )
}
