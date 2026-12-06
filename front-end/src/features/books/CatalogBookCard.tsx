import { Link } from 'react-router'
import { Card } from '../../components/ui'
import { currencyCode } from '../../config/env'
import { formatCurrency } from '../../formatters/format'
import type { PublicBook } from './PublicBook'
import './CatalogBookCard.css'

export function CatalogBookCard({ book }: { book: PublicBook }) {
  const coverUrl = book.imageUrls?.find((url) => url.trim())

  return (
    <Card padded={false} className="catalog-book-card">
      <div className="catalog-book-artwork">
        {coverUrl
          ? <img src={coverUrl} alt={`${book.name} cover`} loading="lazy" />
          : <span>No cover image</span>}
      </div>
      <div className="catalog-book-details">
        <h2><Link to={`/books/${encodeURIComponent(book.id)}`}>{book.name}</Link></h2>
        {book.author && <p className="catalog-book-author">{book.author}</p>}
        {typeof book.price === 'number' && <p className="catalog-book-price">{formatCurrency(book.price, currencyCode)}</p>}
        {book.description && <p className="catalog-book-description">{book.description}</p>}
      </div>
    </Card>
  )
}
