import { Link } from 'react-router'
import { Alert, AsyncState } from '../components/ui'

interface PageLink {
  path: string
  label: string
}

export function DirectoryPage({ title, links }: { title: string; links: PageLink[] }) {
  return (
    <>
      <h1>{title}</h1>
      {links.length === 0
        ? <AsyncState status="empty" />
        : <ul className="page-links" role="list">
            {links.map(({ path, label }) => (
              <li key={path}><Link to={path}>{label}</Link></li>
            ))}
          </ul>}
    </>
  )
}

export function PendingPage({ title, back }: { title: string; back: PageLink }) {
  return (
    <>
      <Link className="back-link" to={back.path}>{back.label}</Link>
      <h1>{title}</h1>
      <Alert>This feature is in development.</Alert>
    </>
  )
}
