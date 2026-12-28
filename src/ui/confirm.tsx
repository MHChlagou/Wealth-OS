import { use, useState } from 'react'
import { I18nContext } from '../i18n-context'
import { Button } from './controls'
import { Dialog } from './overlay'

type Request = { title: string; text: string; action: string; danger?: boolean }
type Pending = Request & { resolve: (accepted: boolean) => void }

/** Asks a yes or no question. Resolves to false when the dialog is dismissed. */
export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null)
  const [open, setOpen] = useState(false)
  const confirm = (request: Request) =>
    new Promise<boolean>(resolve => {
      setPending({ ...request, resolve })
      setOpen(true)
    })
  const answer = (accepted: boolean) => {
    setOpen(false)
    pending?.resolve(accepted)
  }
  return { confirm, confirmDialog: <ConfirmDialog request={pending} open={open} onAnswer={answer} /> }
}
export type Confirm = ReturnType<typeof useConfirm>['confirm']

function ConfirmDialog({
  request,
  open,
  onAnswer,
}: {
  request: Request | null
  open: boolean
  onAnswer: (accepted: boolean) => void
}) {
  const { tr } = use(I18nContext)
  return (
    <Dialog
      open={open}
      onClose={() => onAnswer(false)}
      title={request?.title ?? ''}
      closeLabel={tr('Close')}
      footer={
        <>
          <Button onClick={() => onAnswer(false)}>{tr('Cancel')}</Button>
          <Button variant={request?.danger ? 'danger' : 'primary'} onClick={() => onAnswer(true)}>
            {request?.action}
          </Button>
        </>
      }
    >
      <p>{request?.text}</p>
    </Dialog>
  )
}
