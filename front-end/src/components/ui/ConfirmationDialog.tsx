import { Button } from './Button'
import { Dialog } from './Dialog'
import { MutationFeedback } from './AsyncState'

type ConfirmationDialogProps = {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  confirmVariant?: 'danger' | 'primary'
  pending?: boolean
  error?: unknown
  successMessage?: string
  /** Supply only when retrying is safe and reuses the same idempotency key or operation token. */
  onRetry?: () => unknown
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmationDialog({
  open, title, description, confirmLabel, cancelLabel = 'Cancel', confirmVariant = 'danger',
  pending = false, error, successMessage, onRetry, onConfirm, onCancel,
}: ConfirmationDialogProps) {
  const completed = Boolean(successMessage) && !pending && error === undefined

  return (
    <Dialog open={open} role="alertdialog" title={title} description={description}
      onDismiss={() => { if (!pending) onCancel() }}>
      <MutationFeedback
        status={pending ? 'pending' : error !== undefined ? 'error' : successMessage ? 'success' : 'idle'}
        label="Processing…"
        error={error}
        successMessage={successMessage}
        onRetry={onRetry}
      />
      <div className="ui-dialog-actions">
        <Button variant="secondary" disabled={pending} onClick={onCancel}>{cancelLabel}</Button>
        <Button variant={confirmVariant} disabled={pending || completed} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Dialog>
  )
}
