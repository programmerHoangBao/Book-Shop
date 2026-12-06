import { Link } from 'react-router'

const homeLabel = 'Return to the reading shelf'

export function NotFoundPage({ missingBook = false }: { missingBook?: boolean }) {
  return (
    <>
      <h1>{missingBook ? 'Book not found' : 'Page not found'}</h1>
      <p className="introduction">
        {missingBook ? 'This title is unavailable in the catalog.' : 'Check the address or browse the catalog to find a book.'}
      </p>
      <div className="recovery-actions">
        <Link to="/catalog">Browse the catalog</Link>
        <Link to="/">{homeLabel}</Link>
      </div>
    </>
  )
}

export function ForbiddenPage() {
  return (
    <>
      <h1>Access denied</h1>
      <p className="introduction" role="alert">
        Your account does not have permission to view this page.
      </p>
      <div className="recovery-actions">
        <Link to="/catalog">Browse the catalog</Link>
        <Link to="/">Return to the reading shelf</Link>
      </div>
    </>
  )
}

export function ErrorFallback({ application = false }: { application?: boolean }) {
  const content = (
    <>
      <h1>{application ? 'Book Shop couldn’t load' : 'This page couldn’t load'}</h1>
      <p className="introduction" role="alert">An unexpected error occurred. Reload the page to try again.</p>
      <div className="recovery-actions">
        <button type="button" className="ui-button" onClick={() => window.location.reload()}>Reload page</button>
        {application ? <a href="/">{homeLabel}</a> : <Link to="/">{homeLabel}</Link>}
      </div>
    </>
  )

  return application ? <main className="application-fallback">{content}</main> : content
}
