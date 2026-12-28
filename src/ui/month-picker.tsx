import { use } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { I18nContext } from '../i18n-context'
import { IconButton } from './controls'

export function MonthPicker({ month, onShift }: { month: string; onShift: (months: number) => void }) {
  const { tr, monthName } = use(I18nContext)
  return (
    <div className="month-picker">
      <IconButton label={tr('Previous month')} onClick={() => onShift(-1)}>
        <ChevronLeft size={20} className="flip-rtl" />
      </IconButton>
      <b aria-live="polite">{monthName(month)}</b>
      <IconButton label={tr('Next month')} onClick={() => onShift(1)}>
        <ChevronRight size={20} className="flip-rtl" />
      </IconButton>
    </div>
  )
}
