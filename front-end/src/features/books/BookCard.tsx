import { Card } from '../../components/ui'
import type { ShelfBook } from './readingShelf'
import './BookCard.css'

export function BookCard({ book }: { book: ShelfBook }) {
  return (
    <Card padded={false} className="book-card">
      <div className={`cover-stage cover-stage--${book.cover}`}>
        <div className="book-cover">
          <h2>{book.title}</h2>
          <p>{book.author}</p>
        </div>
      </div>
      <details className="book-opening">
        <summary>
          Read opening<span className="visually-hidden"> of {book.title}</span>
        </summary>
        <blockquote className="reading-passage">{book.opening}</blockquote>
      </details>
    </Card>
  )
}
