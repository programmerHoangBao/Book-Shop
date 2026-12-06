import { useId, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Button } from './Button'

type DialogProps = {
  open: boolean
  title: string
  description?: string
  role?: 'dialog' | 'alertdialog'
  onDismiss: () => void
  children: ReactNode
}

export function Dialog({ open, title, description, role = 'dialog', onDismiss, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog || !open) return
    dialog.showModal()
    const firstFocusable = dialog.querySelector<HTMLElement>(
      '[autofocus], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
    )
    firstFocusable?.focus()
    return () => { if (dialog.open) dialog.close() }
  }, [open])

  return (
    <dialog
      ref={ref}
      className="ui-dialog"
      role={role}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => { event.preventDefault(); onDismiss() }}
      onClose={(event) => { if (open && !event.currentTarget.open) onDismiss() }}
    >
      <header className="ui-dialog-header">
        <h2 id={titleId}>{title}</h2>
        {role === 'dialog' && <Button variant="secondary" onClick={onDismiss}>Close</Button>}
      </header>
      {description && <p id={descriptionId} className="ui-dialog-description">{description}</p>}
      {children}
    </dialog>
  )
}
