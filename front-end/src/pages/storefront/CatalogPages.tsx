import { Link, useParams } from 'react-router'
import { readingShelf } from '../../features/books/readingShelf'
import { NotFoundPage } from '../ErrorPages'
import { DirectoryPage } from '../RoutePages'

export function CatalogPage() {
  const links = readingShelf.map((book) => ({
    path: `/books/${book.id}`,
    label: `${book.title} — ${book.author}`,
  }))
  return <DirectoryPage title="Catalog" links={links} />
}

export function BookPage() {
  const { bookId } = useParams()
  const book = readingShelf.find((item) => item.id === bookId)
  if (!book) return <NotFoundPage missingBook />

  return (
    <>
      <Link className="back-link" to="/catalog">Catalog</Link>
      <h1>{book.title}</h1>
      <p className="introduction">{book.author}</p>
      <h2>Opening lines</h2>
      <blockquote className="reading-passage">{book.opening}</blockquote>
    </>
  )
}
