import { BookCard } from '../../features/books/BookCard'
import { readingShelf } from '../../features/books/readingShelf'

export function HomePage() {
  return (
    <>
      <h1>The reading shelf</h1>
      <p className="introduction">Pick a book and read its opening lines.</p>
      <ul className="shelf" role="list" aria-label="Featured books">
        {readingShelf.map((book) => (
          <li key={book.id}>
            <BookCard book={book} />
          </li>
        ))}
      </ul>
    </>
  )
}
