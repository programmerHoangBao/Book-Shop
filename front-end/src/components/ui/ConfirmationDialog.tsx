import { Button } from './Button'
import { Dialog } from './Dialog'
import { Alert, LoadingIndicator } from './Feedback'

type ConfirmationDialogProps = {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  confirmVariant?: 'danger' | 'primary'
  pending?: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmationDialog({
  open, title, description, confirmLabel, cancelLabel = 'Cancel', confirmVariant = 'danger',
  pending = false, error, onConfirm, onCancel,
}: ConfirmationDialogProps) {
  return (
    <Dialog open={open} role="alertdialog" title={title} description={description}
      onDismiss={() => { if (!pending) onCancel() }}>
      {pending && <LoadingIndicator label="Processing…" />}
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="ui-dialog-actions">
        <Button variant="secondary" disabled={pending} onClick={onCancel}>{cancelLabel}</Button>
        <Button variant={confirmVariant} disabled={pending} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Dialog>
  )
}
