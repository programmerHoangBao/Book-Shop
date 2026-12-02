import type { ReactNode } from 'react'

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'
type FeedbackProps = { children: ReactNode; tone?: Tone }

export function Badge({ children, tone = 'neutral' }: FeedbackProps) {
  return <span className="ui-badge" data-tone={tone}>{children}</span>
}

export function Alert({ children, tone = 'info' }: FeedbackProps) {
  return <div className="ui-alert" data-tone={tone} role={tone === 'danger' ? 'alert' : 'status'}>{children}</div>
}

export function LoadingIndicator({ label = 'Loading…' }: { label?: string }) {
  return (
    <span className="ui-loading" role="status">
      <span className="ui-spinner" aria-hidden="true" />
      {label}
    </span>
  )
}
