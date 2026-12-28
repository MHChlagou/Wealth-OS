import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './controls'

/** Modal dialog, or a drawer from the inline start edge. Escape and a press on the backdrop close it. */
export function Dialog({
  open,
  onClose,
  title,
  closeLabel,
  drawer = false,
  footer,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  closeLabel: string
  drawer?: boolean
  footer?: ReactNode
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open === open) return
    if (!open) {
      dialog.close()
      return
    }
    dialog.showModal()
    // Start in the first field. A question has none, so it starts on Cancel.
    if (!drawer)
      dialog
        .querySelector<HTMLElement>('.dialog-body :is(input, select, textarea), .dialog-foot button')
        ?.focus()
  }, [open, drawer])
  return (
    <dialog
      ref={ref}
      className={drawer ? 'drawer' : 'dialog'}
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div>
        <div className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <IconButton label={closeLabel} onClick={onClose}>
            <X size={20} />
          </IconButton>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </dialog>
  )
}

/** One message at a time. The text stays in place while it fades out. */
export function Toast({
  message,
  closeLabel,
  onClose,
}: {
  message: string
  closeLabel: string
  onClose: () => void
}) {
  const last = useRef(message)
  useEffect(() => {
    if (message) last.current = message
  }, [message])
  return (
    <div className="toast" data-open={message ? '' : undefined}>
      <p role="status">{message || last.current}</p>
      <IconButton label={closeLabel} onClick={onClose}>
        <X size={18} />
      </IconButton>
    </div>
  )
}
