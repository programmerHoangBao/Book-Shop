import { Link } from 'react-router'

interface PageLink {
  path: string
  label: string
}

export function DirectoryPage({ title, links }: { title: string; links: PageLink[] }) {
  return (
    <>
      <h1>{title}</h1>
      <ul className="page-links">
        {links.map(({ path, label }) => (
          <li key={path}><Link to={path}>{label}</Link></li>
        ))}
      </ul>
    </>
  )
}

export function PendingPage({ title, back }: { title: string; back: PageLink }) {
  return (
    <>
      <Link to={back.path}>{back.label}</Link>
      <h1>{title}</h1>
      <p>This feature is in development.</p>
    </>
  )
}

export function NotFoundPage() {
  return (
    <>
      <h1>Page not found</h1>
      <p><Link to="/">Return to the reading shelf</Link></p>
    </>
  )
}
