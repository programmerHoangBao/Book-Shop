import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { mapApiError } from '../../api/errors'
import { Alert, LoadingIndicator } from './Feedback'
import { Button } from './Button'

type RetryHandler = () => unknown

type AsyncStateProps =
  | { status: 'loading'; label?: string }
  | { status: 'empty'; title?: string; message?: string; action?: ReactNode }
  | { status: 'error'; error: unknown; onRetry?: RetryHandler; retryLabel?: string }
  | { status: 'success'; message?: string; children?: ReactNode }

function RetryAction({ onRetry, seconds, label }: { onRetry: RetryHandler; seconds: number; label: string }) {
  const [remaining, setRemaining] = useState(seconds)

  useEffect(() => {
    if (remaining <= 0) return
    const timer = window.setTimeout(() => setRemaining((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [remaining])

  const countdown = remaining < 60
    ? `${remaining} second${remaining === 1 ? '' : 's'}`
    : `${Math.floor(remaining / 60)} minute${Math.floor(remaining / 60) === 1 ? '' : 's'}${remaining % 60 ? ` ${remaining % 60} seconds` : ''}`

  return (
    <Button variant="secondary" disabled={remaining > 0} onClick={() => void onRetry()}>
      {remaining > 0 ? `Retry available in ${countdown}` : label}
    </Button>
  )
}

function ErrorFeedback({ error, onRetry, retryLabel = 'Try again' }: {
  error: unknown
  onRetry?: RetryHandler
  retryLabel?: string
}) {
  const mapped = mapApiError(error)
  const message = typeof error === 'string' ? error : mapped.message

  return (
    <div className="ui-async-error">
      <Alert tone="danger">{message}</Alert>
      {onRetry && (
        <RetryAction
          key={`${message}:${mapped.retryAfterSeconds ?? ''}`}
          onRetry={onRetry}
          seconds={Math.max(0, mapped.retryAfterSeconds ?? 0)}
          label={retryLabel}
        />
      )}
    </div>
  )
}

/** Present query states consistently. Retry is always an explicit user action. */
export function AsyncState(props: AsyncStateProps) {
  if (props.status === 'loading') {
    return <div className="ui-async-state" aria-busy="true"><LoadingIndicator label={props.label ?? 'Loading…'} /></div>
  }

  if (props.status === 'empty') {
    return (
      <section className="ui-async-state ui-empty-state" aria-live="polite">
        <h2>{props.title ?? 'Nothing here yet'}</h2>
        <p>{props.message ?? 'There are no items to show right now.'}</p>
        {props.action}
      </section>
    )
  }

  if (props.status === 'error') {
    return <div className="ui-async-state"><ErrorFeedback error={props.error} onRetry={props.onRetry} retryLabel={props.retryLabel} /></div>
  }

  return (
    <>
      {(props.message || !props.children) && <Alert tone="success">{props.message ?? 'Loaded successfully.'}</Alert>}
      {props.children}
    </>
  )
}

type MutationFeedbackProps = {
  status: 'idle' | 'pending' | 'error' | 'success'
  error?: unknown
  label?: string
  successMessage?: string
  onRetry?: RetryHandler
  retryLabel?: string
}

/** Present mutation feedback; retries appear only when the caller supplies a safe retry action. */
export function MutationFeedback({ status, error, label = 'Saving…', successMessage = 'Completed successfully.', onRetry, retryLabel }: MutationFeedbackProps) {
  if (status === 'idle') return null
  if (status === 'pending') {
    return <div className="ui-mutation-feedback" aria-busy="true"><LoadingIndicator label={label} /></div>
  }
  if (status === 'error') {
    return <div className="ui-mutation-feedback"><ErrorFeedback error={error} onRetry={onRetry} retryLabel={retryLabel} /></div>
  }
  return <div className="ui-mutation-feedback"><Alert tone="success">{successMessage}</Alert></div>
}
