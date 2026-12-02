import { useId, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Button } from './Button'

type DialogProps = {
  open: boolean
  title: string
  onDismiss: () => void
  children: ReactNode
}

export function Dialog({ open, title, onDismiss, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog || !open) return
    dialog.showModal()
    return () => { if (dialog.open) dialog.close() }
  }, [open])

  return (
    <dialog
      ref={ref}
      className="ui-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onDismiss() }}
      onClose={(event) => { if (open && !event.currentTarget.open) onDismiss() }}
    >
      <header className="ui-dialog-header">
        <h2 id={titleId}>{title}</h2>
        <Button variant="secondary" onClick={onDismiss}>Close</Button>
      </header>
      {children}
    </dialog>
  )
}
