import { useState, type PointerEvent } from 'react'

export type DonutItem = { id: string; label: string; value: number; amount: string; share: string }

/** Slices after these share a neutral color. The list next to the ring names every one. */
const COLORS = 5
/** Space between two slices, in percent of the ring. */
const GAP = 0.8
/** Longer amounts are set smaller, so a number never breaks across two lines. */
const LONG_AMOUNT = 14

/** Start and length of each slice, in percent of the ring. A tiny slice gives up part of its gap. */
export function donutSlices(values: number[]): { start: number; length: number }[] {
  const total = values.reduce((sum, value) => sum + value, 0)
  if (total <= 0) return values.map(() => ({ start: 0, length: 0 }))
  let start = 0
  return values.map(value => {
    const share = (value / total) * 100
    const slice = { start, length: share === 100 ? 100 : share - Math.min(GAP, share / 2) }
    start += share
    return slice
  })
}

/** Parts of one total, largest first. Pointing at a slice or its row shows that part in the middle. */
export function Donut({
  items,
  totalLabel,
  total,
}: {
  items: DonutItem[]
  totalLabel: string
  total: string
}) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const slices = donutSlices(items.map(item => item.value))
  const active = items.find(item => item.id === activeId)
  const amount = active?.amount ?? total
  const color = (index: number) => (index < COLORS ? index + 1 : 'rest')
  const handlers = (id: string) => ({
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') setActiveId(id)
    },
    // A finger has no hover: a tap selects, and a second tap returns to the total.
    onPointerDown: (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') setActiveId(current => (current === id ? null : id))
    },
  })
  return (
    <div
      className="donut"
      onPointerLeave={event => {
        if (event.pointerType === 'mouse') setActiveId(null)
      }}
    >
      <div className="donut-ring" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          {items.map((item, index) => (
            <circle
              key={item.id}
              cx="50"
              cy="50"
              r="42"
              pathLength="100"
              data-color={color(index)}
              data-dimmed={(active && active !== item) || undefined}
              strokeDasharray={`${slices[index].length} 100`}
              strokeDashoffset={-slices[index].start}
              {...handlers(item.id)}
            />
          ))}
        </svg>
        <p className="numeric">
          <span>{active?.label ?? totalLabel}</span>
          <b data-long={amount.length > LONG_AMOUNT || undefined}>{amount}</b>
          {active && <span>{active.share}</span>}
        </p>
      </div>
      <ul className="donut-list numeric">
        {items.map((item, index) => (
          <li key={item.id} data-active={active === item || undefined} {...handlers(item.id)}>
            <i data-color={color(index)} aria-hidden="true" />
            <span>{item.label}</span>
            <small>{item.share}</small>
            <strong>{item.amount}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
