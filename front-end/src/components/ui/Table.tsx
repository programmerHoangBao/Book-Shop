import { useId } from 'react'
import type { ComponentProps } from 'react'

type TableProps = ComponentProps<'table'> & { caption: string }

export function Table({ caption, className = '', children, ...props }: TableProps) {
  const captionId = useId()
  return (
    <div className="ui-table-scroll" role="region" aria-labelledby={captionId} tabIndex={0}>
      <table {...props} className={`ui-table ${className}`}>
        <caption id={captionId}>{caption}</caption>
        {children}
      </table>
    </div>
  )
}
