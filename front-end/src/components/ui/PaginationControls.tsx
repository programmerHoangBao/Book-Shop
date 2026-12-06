import { Button } from './Button'
import { formatQuantity } from '../../formatters/format'

type PaginationControlsProps = {
  currentPage: number
  onPageChange: (page: number) => void
  totalPages?: number
  totalItems?: number
  pageSize?: number
  disabled?: boolean
  ariaLabel?: string
}

function getPageNumbers(currentPage: number, totalPages: number) {
  const pages = new Set<number>([1, totalPages])
  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) {
    if (page > 1 && page < totalPages) pages.add(page)
  }

  return [...pages].sort((left, right) => left - right)
}

export function PaginationControls({
  currentPage,
  onPageChange,
  totalPages,
  totalItems,
  pageSize,
  disabled = false,
  ariaLabel = 'Pagination',
}: PaginationControlsProps) {
  const pageCount = Number.isFinite(totalPages)
    ? Math.max(0, Math.floor(totalPages!))
    : Number.isFinite(totalItems) && Number.isFinite(pageSize) && pageSize! > 0
      ? Math.ceil(totalItems! / pageSize!)
      : 0

  if (pageCount <= 1) return null

  const requestedPage = Number.isFinite(currentPage) ? Math.floor(currentPage) : 1
  const page = Math.min(pageCount, Math.max(1, requestedPage))
  const pages = getPageNumbers(page, pageCount)
  const hasItemCount = Number.isFinite(totalItems) && Number.isFinite(pageSize) && pageSize! > 0
  const firstItem = hasItemCount && totalItems! > 0 ? Math.min(totalItems!, (page - 1) * pageSize! + 1) : 0
  const lastItem = hasItemCount ? Math.min(totalItems!, page * pageSize!) : undefined

  function changePage(nextPage: number) {
    if (!disabled && nextPage !== page && nextPage >= 1 && nextPage <= pageCount) onPageChange(nextPage)
  }

  return (
    <div className="ui-pagination">
      <p className="ui-pagination-summary" aria-live="polite">
        {hasItemCount
          ? `Showing ${formatQuantity(firstItem)}–${formatQuantity(lastItem)} of ${formatQuantity(totalItems)} · Page ${formatQuantity(page)} of ${formatQuantity(pageCount)}`
          : `Page ${formatQuantity(page)} of ${formatQuantity(pageCount)}`}
      </p>
      <nav className="ui-pagination-nav" aria-label={ariaLabel}>
        <Button
          variant="secondary"
          className="ui-pagination-step"
          aria-label="Previous page"
          onClick={() => changePage(page - 1)}
          disabled={disabled || page <= 1}
        >
          Previous
        </Button>
        <ol className="ui-pagination-pages">
          {pages.map((pageNumber, index) => {
            const previousPage = pages[index - 1]
            return (
              <li className="ui-pagination-item" key={pageNumber}>
                {previousPage !== undefined && pageNumber - previousPage > 1 && (
                  <span className="ui-pagination-ellipsis" aria-hidden="true">…</span>
                )}
                <Button
                  variant="secondary"
                  className="ui-pagination-page"
                  aria-label={`Page ${formatQuantity(pageNumber)}`}
                  aria-current={pageNumber === page ? 'page' : undefined}
                  data-current={pageNumber === page}
                  onClick={() => changePage(pageNumber)}
                  disabled={disabled}
                >
                  {formatQuantity(pageNumber)}
                </Button>
              </li>
            )
          })}
        </ol>
        <Button
          variant="secondary"
          className="ui-pagination-step"
          aria-label="Next page"
          onClick={() => changePage(page + 1)}
          disabled={disabled || page >= pageCount}
        >
          Next
        </Button>
      </nav>
    </div>
  )
}
