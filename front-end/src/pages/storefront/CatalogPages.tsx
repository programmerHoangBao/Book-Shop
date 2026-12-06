import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { apiFetch, normalizeApiResponse } from '../../api/httpClient'
import type { ItemsResponse } from '../../api/types'
import { AsyncState, Button } from '../../components/ui'
import { CatalogBookCard } from '../../features/books/CatalogBookCard'
import type { PublicBook } from '../../features/books/PublicBook'
import { readingShelf } from '../../features/books/readingShelf'
import { NotFoundPage } from '../ErrorPages'

const catalogPageSize = 10

export function CatalogPage() {
  const [books, setBooks] = useState<PublicBook[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [initialError, setInitialError] = useState<unknown>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<unknown>(null)
  const activeRequest = useRef<AbortController | null>(null)

  const loadPage = useCallback(async (cursor: string | null, append: boolean) => {
    if (activeRequest.current) return

    const controller = new AbortController()
    activeRequest.current = controller
    if (append) {
      setLoadingMore(true)
      setLoadMoreError(null)
    } else {
      setLoading(true)
      setInitialError(null)
    }

    try {
      const response = await apiFetch('books', {
        query: { cursor: cursor ?? undefined, pageSize: catalogPageSize },
        signal: controller.signal,
      })
      const result = await normalizeApiResponse<ItemsResponse<PublicBook>>(response)
      if (!result.isSuccess) throw result
      if (!result.data || !Array.isArray(result.data.items)) {
        throw 'The catalog response was invalid. Please try again.'
      }

      const pageBooks = result.data.items
      const receivedCursor = result.data.nextCursor
      setBooks((current) => {
        if (!append) return pageBooks
        const existingIds = new Set(current.map((book) => book.id))
        const newBooks = pageBooks.filter((book) => {
          if (existingIds.has(book.id)) return false
          existingIds.add(book.id)
          return true
        })
        return [...current, ...newBooks]
      })
      setNextCursor(typeof receivedCursor === 'string' && receivedCursor.length > 0 ? receivedCursor : null)
    } catch (error) {
      if (controller.signal.aborted) return
      if (append) setLoadMoreError(error)
      else setInitialError(error)
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null
        if (!controller.signal.aborted) {
          if (append) setLoadingMore(false)
          else setLoading(false)
        }
      }
    }
  }, [])

  useEffect(() => {
    void loadPage(null, false)
    return () => {
      activeRequest.current?.abort()
      activeRequest.current = null
    }
  }, [loadPage])

  return (
    <>
      <h1>Catalog</h1>
      <p className="introduction">Browse the books available in our catalog.</p>
      {loading
        ? <AsyncState status="loading" label="Loading books…" />
        : initialError
          ? <AsyncState status="error" error={initialError} onRetry={() => loadPage(null, false)} retryLabel="Reload catalog" />
          : <>
              {books.length === 0
                ? <AsyncState status="empty" title="No books available" message="There are no books to show right now." />
                : <ul className="shelf" aria-label="Books in the catalog">
                    {books.map((book) => (
                      <li key={book.id}><CatalogBookCard book={book} /></li>
                    ))}
                  </ul>}
              {loadingMore
                ? <AsyncState status="loading" label="Loading more books…" />
                : loadMoreError && nextCursor
                  ? <AsyncState status="error" error={loadMoreError} onRetry={() => loadPage(nextCursor, true)} retryLabel="Load more books" />
                  : nextCursor
                    ? <div className="catalog-load-more"><Button variant="secondary" onClick={() => loadPage(nextCursor, true)}>Load more books</Button></div>
                    : books.length > 0 && <p className="catalog-end" role="status">You’ve reached the end of the catalog.</p>}
            </>}
    </>
  )
}

export function BookPage() {
  const { bookId } = useParams()
  const localBook = readingShelf.find((item) => item.id === bookId)
  const [book, setBook] = useState<PublicBook | null>(null)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (!bookId || localBook) return

    const controller = new AbortController()
    setBook(null)
    setLoading(true)
    setMissing(false)
    setError(null)

    async function loadBook() {
      try {
        const response = await apiFetch(`books/${encodeURIComponent(bookId)}`, { signal: controller.signal })
        const result = await normalizeApiResponse<PublicBook>(response)
        if (!result.isSuccess) {
          if (result.httpStatus === 404) setMissing(true)
          else setError(result)
        } else if (result.data && typeof result.data.name === 'string') {
          setBook(result.data)
        } else {
          setError('The book response was invalid. Please try again.')
        }
      } catch (requestError) {
        if (!controller.signal.aborted) setError(requestError)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadBook()
    return () => controller.abort()
  }, [bookId, localBook, retryCount])

  if (localBook) {
    return (
      <>
        <Link className="back-link" to="/catalog">Catalog</Link>
        <h1>{localBook.title}</h1>
        <p className="introduction">{localBook.author}</p>
        <h2>Opening lines</h2>
        <blockquote className="reading-passage">{localBook.opening}</blockquote>
      </>
    )
  }

  if (loading) return <AsyncState status="loading" label="Loading book…" />
  if (missing) return <NotFoundPage missingBook />
  if (error) {
    return (
      <>
        <Link className="back-link" to="/catalog">Catalog</Link>
        <h1>Book details</h1>
        <AsyncState status="error" error={error} onRetry={() => setRetryCount((count) => count + 1)} retryLabel="Reload book" />
      </>
    )
  }
  if (!book) return <NotFoundPage missingBook />

  return (
    <>
      <Link className="back-link" to="/catalog">Catalog</Link>
      <h1>{book.name}</h1>
      {book.author && <p className="introduction">{book.author}</p>}
      {book.imageUrls?.[0] && <img className="book-detail-cover" src={book.imageUrls[0]} alt={`${book.name} cover`} />}
      {book.description && <p className="reading-passage">{book.description}</p>}
      {book.publisher && <p>Publisher: {book.publisher}</p>}
      {book.category?.name && <p>Category: {book.category.name}</p>}
    </>
  )
}
