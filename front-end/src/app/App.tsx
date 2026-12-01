import { Link, NavLink } from 'react-router'
import { AppRoutes } from './routes'

export function App() {
  return (
    <>
      <header className="masthead">
        <Link to="/" className="brand">
          <span className="book-mark" aria-hidden="true" />
          Book Shop
        </Link>
        <nav aria-label="Main navigation">
          <NavLink to="/catalog">Catalog</NavLink>
          <NavLink to="/account">My account</NavLink>
          <NavLink to="/staff">Staff</NavLink>
          <NavLink to="/admin">Admin</NavLink>
          <NavLink to="/login">Sign in</NavLink>
        </nav>
      </header>
      <AppRoutes />
    </>
  )
}
