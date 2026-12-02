import type { ComponentProps } from 'react'

type CardProps = ComponentProps<'article'> & { padded?: boolean }

export function Card({ padded = true, className = '', ...props }: CardProps) {
  return <article {...props} className={`ui-card ${className}`} data-padded={padded} />
}
