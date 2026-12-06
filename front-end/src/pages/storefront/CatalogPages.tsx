import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { apiFetch, normalizeApiResponse } from '../../api/httpClient'
import { subscribeToQueryInvalidation } from '../../api/queryInvalidation'
import type { ItemsResponse } from '../../api/types'
import { currencyCode } from '../../config/env'
import { AsyncState, Button } from '../../components/ui'
import { CatalogBookCard } from '../../features/books/CatalogBookCard'
import type { PublicBook } from '../../features/books/PublicBook'
import { readingShelf } from '../../features/books/readingShelf'
import { formatCurrency, formatQuantity, formatUtcDateTime } from '../../formatters/format'
import { NotFoundPage } from '../ErrorPages'

const catalogPageSize = 10
const pageSizeOptions = [10, 20, 50]

interface CursorPage {
  items: PublicBook[]
  nextCursor: string | null
}

interface CursorPageCache {
  pageSize: number
  pages: CursorPage[]
}

function readPositiveInteger(value: string | null, max?: number) {
  if (value === null || !/^\d+$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 && (max === undefined || parsed <= max) ? parsed : null
}

function flattenPages(pages: CursorPage[]) {
  const ids = new Set<string>()
  return pages.flatMap(({ items }) => items.filter((book) => {
    if (ids.has(book.id)) return false
    ids.add(book.id)
    return true
  }))
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const pageNumberParam = searchParams.get('pageNumber')
  const pageSizeParam = searchParams.get('pageSize')
  const parsedPageNumber = readPositiveInteger(pageNumberParam)
  const parsedPageSize = readPositiveInteger(pageSizeParam, 100)
  const pageNumber = parsedPageNumber ?? 1
  const pageSize = parsedPageSize ?? catalogPageSize
  const invalidPageNumber = pageNumberParam !== null && parsedPageNumber === null
  const invalidPageSize = pageSizeParam !== null && parsedPageSize === null
  const [books, setBooks] = useState<PublicBook[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [refreshCount, setRefreshCount] = useState(0)
  const pageCache = useRef<CursorPageCache>({ pageSize: catalogPageSize, pages: [] })

  useEffect(() => subscribeToQueryInvalidation('books', () => {
    pageCache.current = { pageSize: pageCache.current.pageSize, pages: [] }
    setRefreshCount((count) => count + 1)
  }), [])

  useEffect(() => {
    if (invalidPageNumber || invalidPageSize) {
      const normalizedParams = new URLSearchParams(searchParams)
      if (invalidPageNumber) normalizedParams.delete('pageNumber')
      if (invalidPageSize) normalizedParams.delete('pageSize')
      setSearchParams(normalizedParams, { replace: true, preventScrollReset: true })
      return
    }

    let cache = pageCache.current
    if (cache.pageSize !== pageSize) {
      cache = { pageSize, pages: [] }
      pageCache.current = cache
    }

    const visiblePages = cache.pages.slice(0, pageNumber)
    setBooks(flattenPages(visiblePages))
    setNextCursor(visiblePages[visiblePages.length - 1]?.nextCursor ?? null)
    setError(null)

    const isAlreadyLoaded = cache.pages.length >= pageNumber
    const isBeyondEnd = cache.pages.length > 0 && cache.pages[cache.pages.length - 1].nextCursor === null
    if (isAlreadyLoaded || isBeyondEnd) {
      setLoading(false)
      if (isBeyondEnd && cache.pages.length < pageNumber) {
        const normalizedParams = new URLSearchParams(searchParams)
        if (cache.pages.length === 1) normalizedParams.delete('pageNumber')
        else normalizedParams.set('pageNumber', String(cache.pages.length))
        setSearchParams(normalizedParams, { replace: true, preventScrollReset: true })
      }
      return
    }

    const controller = new AbortController()
    setLoading(true)

    async function loadPages() {
      try {
        while (cache.pages.length < pageNumber) {
          const cursor = cache.pages.length === 0 ? null : cache.pages[cache.pages.length - 1].nextCursor
          if (cache.pages.length > 0 && !cursor) break

          const response = await apiFetch('books', {
            query: { cursor: cursor ?? undefined, pageSize },
            signal: controller.signal,
          })
          const result = await normalizeApiResponse<ItemsResponse<PublicBook>>(response)
          if (controller.signal.aborted) return
          if (!result.isSuccess) throw result
          if (!result.data || !Array.isArray(result.data.items)) {
            throw 'The catalog response was invalid. Please try again.'
          }

          const receivedCursor = result.data.nextCursor
          cache.pages.push({
            items: result.data.items,
            nextCursor: typeof receivedCursor === 'string' && receivedCursor.length > 0 ? receivedCursor : null,
          })
          const currentPages = cache.pages.slice(0, pageNumber)
          setBooks(flattenPages(currentPages))
          setNextCursor(currentPages[currentPages.length - 1]?.nextCursor ?? null)
        }

        if (controller.signal.aborted) return
        setLoading(false)
        if (cache.pages.length > 0 && cache.pages.length < pageNumber) {
          const normalizedParams = new URLSearchParams(searchParams)
          if (cache.pages.length === 1) normalizedParams.delete('pageNumber')
          else normalizedParams.set('pageNumber', String(cache.pages.length))
          setSearchParams(normalizedParams, { replace: true, preventScrollReset: true })
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError)
          setLoading(false)
        }
      }
    }

    void loadPages()
    return () => controller.abort()
  }, [invalidPageNumber, invalidPageSize, pageNumber, pageSize, refreshCount, retryCount, searchParams, setSearchParams])

  function loadMore() {
    if (loading || error || !nextCursor) return
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('pageNumber', String(pageNumber + 1))
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  function changePageSize(value: number) {
    const nextParams = new URLSearchParams(searchParams)
    if (value === catalogPageSize) nextParams.delete('pageSize')
    else nextParams.set('pageSize', String(value))
    nextParams.delete('pageNumber')
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  return (
    <>
      <h1>Catalog</h1>
      <p className="introduction">Browse the books available in our catalog.</p>
      <div className="catalog-controls">
        <label htmlFor="catalog-page-size">Books per batch</label>
        <select id="catalog-page-size" value={pageSize} onChange={(event) => changePageSize(Number(event.target.value))}>
          {[...new Set([...pageSizeOptions, pageSize])].sort((left, right) => left - right).map((size) => (
            <option key={size} value={size}>{formatQuantity(size)}</option>
          ))}
        </select>
      </div>
      {loading && books.length === 0
        ? <AsyncState status="loading" label="Loading books…" />
        : error && books.length === 0
          ? <AsyncState status="error" error={error} onRetry={() => setRetryCount((count) => count + 1)} retryLabel="Reload catalog" />
          : <>
              {books.length === 0
                ? <AsyncState status="empty" title="No books available" message="There are no books to show right now." />
                : <ul className="shelf" role="list" aria-label="Books in the catalog">
                    {books.map((book) => (
                      <li key={book.id}><CatalogBookCard book={book} /></li>
                    ))}
                  </ul>}
              {loading
                ? <AsyncState status="loading" label="Loading more books…" />
                : error
                  ? <AsyncState status="error" error={error} onRetry={() => setRetryCount((count) => count + 1)} retryLabel="Load more books" />
                  : nextCursor
                    ? <div className="catalog-load-more"><Button variant="secondary" onClick={loadMore}>Load more books</Button></div>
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
  const [refreshCount, setRefreshCount] = useState(0)

  useEffect(() => subscribeToQueryInvalidation('books', () => setRefreshCount((count) => count + 1)), [])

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
  }, [bookId, localBook, refreshCount, retryCount])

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

  if (loading) {
    return (
      <>
        <Link className="back-link" to="/catalog">Catalog</Link>
        <h1>Book details</h1>
        <AsyncState status="loading" label="Loading book…" />
      </>
    )
  }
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
      {typeof book.price === 'number' && <p className="book-price">{formatCurrency(book.price, currencyCode)}</p>}
      {book.imageUrls?.[0] && <img className="book-detail-cover" src={book.imageUrls[0]} alt={`${book.name} cover`} />}
      {book.description && <p className="reading-passage">{book.description}</p>}
      {book.publisher && <p>Publisher: {book.publisher}</p>}
      {book.category?.name && <p>Category: {book.category.name}</p>}
      {book.createdAt && <p className="book-created-at">Added <time dateTime={book.createdAt}>{formatUtcDateTime(book.createdAt)}</time></p>}
    </>
  )
}
