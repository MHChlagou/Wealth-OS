import { use } from 'react'
import { Trash2 } from 'lucide-react'
import { I18nContext } from '../i18n-context'
import { IconButton } from './controls'

/** The name tells screen reader users which record the button deletes. */
export function DeleteButton({ name, onClick }: { name: string; onClick: () => void }) {
  const { tr } = use(I18nContext)
  return (
    <IconButton label={tr('Delete {name}', { name })} onClick={onClick}>
      <Trash2 size={18} />
    </IconButton>
  )
}
