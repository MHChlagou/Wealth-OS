import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import type { DaySummary } from '../weekly'

/** Keeps a small expense visible next to a large one. */
const MIN_HEIGHT = 6

/**
 * One bar per day of the month. Days are too narrow to press one by one on a phone, so the strip works as a
 * single slider: press or drag anywhere on it, or use the arrow keys.
 */
export function MonthStrip({
  days,
  today,
  selected,
  label,
  describe,
  onSelect,
}: {
  days: DaySummary[]
  /** YYYY-MM-DD */
  today: string
  selected: string
  label: string
  describe: (day: DaySummary) => string
  onSelect: (date: string) => void
}) {
  const strip = useRef<HTMLDivElement>(null)
  const highest = Math.max(1, ...days.map(day => day.spent))
  const index = Math.max(
    0,
    days.findIndex(day => day.date === selected),
  )
  const pick = (next: number) => onSelect(days[Math.max(0, Math.min(days.length - 1, next))].date)
  const track = (event: PointerEvent) => {
    if (event.type === 'pointermove' && !event.buttons) return
    const box = strip.current?.getBoundingClientRect()
    if (box) pick(Math.floor(((event.clientX - box.left) / box.width) * days.length))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7 }[
      event.key
    ]
    const next = step ? index + step : event.key === 'Home' ? 0 : event.key === 'End' ? days.length - 1 : null
    if (next === null) return
    event.preventDefault()
    pick(next)
  }
  return (
    <div
      className="month-strip"
      dir="ltr"
      ref={strip}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={days.length}
      aria-valuenow={index + 1}
      aria-valuetext={describe(days[index])}
      onPointerDown={track}
      onPointerMove={track}
      onKeyDown={onKeyDown}
    >
      {days.map((day, position) => (
        <span
          key={day.date}
          data-when={day.date === today ? 'today' : day.date > today ? 'later' : undefined}
          data-selected={position === index || undefined}
        >
          <i
            style={{ blockSize: day.spent ? Math.max(MIN_HEIGHT, (day.spent / highest) * 100) + '%' : '2px' }}
          />
          <u data-bill={day.bills.length > 0 || undefined} />
          <small data-key={position === 0 || position === days.length - 1 || day.date === today || undefined}>
            {position + 1}
          </small>
        </span>
      ))}
    </div>
  )
}
