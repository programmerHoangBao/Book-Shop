import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from './Button'

type ToastKind = 'success' | 'error'
type Notice = { id: number; kind: ToastKind; message: string }
type Notify = (kind: ToastKind, message: string) => void

const ToastContext = createContext<Notify | null>(null)
const successDurationMs = 5000

export function useToast() {
  const notify = useContext(ToastContext)
  if (!notify) throw new Error('useToast requires a ToastProvider')
  return notify
}

function Toast({ notice, dismiss }: { notice: Notice; dismiss: (id: number) => void }) {
  const messageId = useId()
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (notice.kind === 'error' || hovered || focused) return
    const timer = window.setTimeout(() => dismiss(notice.id), successDurationMs)
    return () => window.clearTimeout(timer)
  }, [notice, dismiss, hovered, focused])

  return (
    <li className="ui-alert ui-toast" data-tone={notice.kind === 'error' ? 'danger' : 'success'}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
      <div id={messageId} role={notice.kind === 'error' ? 'alert' : 'status'} aria-atomic="true">
        <strong>{notice.kind === 'error' ? 'Error' : 'Success'}</strong>
        <div>{notice.message}</div>
      </div>
      <Button
        variant="secondary"
        aria-label={`Dismiss ${notice.kind} notification`}
        aria-describedby={messageId}
        onClick={() => dismiss(notice.id)}
      >
        Dismiss
      </Button>
    </li>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([])
  const nextId = useRef(0)

  const notify: Notify = useCallback((kind, message) => {
    const notice = { id: nextId.current++, kind, message }
    setNotices((current) => [notice, ...current])
  }, [])

  const dismiss = useCallback((id: number) => {
    setNotices((current) => current.filter((notice) => notice.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div role="region" aria-label="Notifications">
        <ol className="ui-toasts">
          {notices.map((notice) => <Toast key={notice.id} notice={notice} dismiss={dismiss} />)}
        </ol>
      </div>
    </ToastContext.Provider>
  )
}
