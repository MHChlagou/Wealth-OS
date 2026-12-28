import { useState, type PointerEvent } from 'react'

/** Above this, dots merge into the line, so only the active one is drawn. */
const MAX_DOTS = 40

export type ChartPoint = { id: string; label: string; value: number }

/** Three to five round axis values that cover the range and always include zero. */
export function axisTicks(low: number, high: number): number[] {
  const min = Math.min(low, 0)
  const max = Math.max(high, 0)
  const rough = Math.max(1, max - min) / 3
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map(factor => factor * power).find(value => value >= rough) ?? rough
  const first = Math.floor(min / step)
  const last = Math.max(first + 1, Math.ceil(max / step))
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step)
}

export function LineChart({
  points,
  label,
  format,
  formatAxis,
}: {
  points: ChartPoint[]
  label: string
  format: (value: number) => string
  formatAxis: (value: number) => string
}) {
  const [active, setActive] = useState<number | null>(null)
  const values = points.map(point => point.value)
  const ticks = axisTicks(Math.min(...values), Math.max(...values))
  const [bottom, top] = [ticks[0], ticks[ticks.length - 1]]
  const x = (index: number) => (points.length === 1 ? 50 : (index / (points.length - 1)) * 100)
  const y = (value: number) => ((top - value) / (top - bottom)) * 100
  const line = points.map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point.value)}`).join('')
  const track = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - box.left) / box.width
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))))
  }
  const shown = active === null ? undefined : points[active]
  return (
    <figure className="line-chart" dir="ltr" role="img" aria-label={label}>
      <div className="line-chart-axis numeric" aria-hidden="true">
        {ticks.map(tick => (
          <span key={tick} style={{ insetBlockStart: y(tick) + '%' }}>
            {formatAxis(tick)}
          </span>
        ))}
      </div>
      <div
        className="line-chart-plot"
        onPointerMove={track}
        onPointerDown={track}
        onPointerLeave={() => setActive(null)}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {ticks.map(tick => (
            <path key={tick} className={tick === 0 ? 'baseline' : 'gridline'} d={`M0,${y(tick)}H100`} />
          ))}
        </svg>
        <svg className="line-chart-data" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {points.length > 1 && <path className="area" d={`${line}V${y(0)}H0Z`} />}
          {points.length > 1 && <path className="line" d={line} />}
        </svg>
        {points.map((point, index) => {
          const isActive = index === (active ?? points.length - 1)
          if (!isActive && points.length > MAX_DOTS) return null
          return (
            <i
              key={point.id}
              data-active={isActive || undefined}
              style={{ left: x(index) + '%', top: y(point.value) + '%' }}
            />
          )
        })}
        {shown && active !== null && (
          <div
            className="line-chart-tip numeric"
            data-side={x(active) > 60 ? 'left' : 'right'}
            style={{ left: x(active) + '%', top: y(shown.value) + '%' }}
          >
            {shown.label}
            <b>{format(shown.value)}</b>
          </div>
        )}
      </div>
      <figcaption className="line-chart-range" aria-hidden="true">
        <span>{points[0].label}</span>
        {points.length > 1 && <span>{points[points.length - 1].label}</span>}
      </figcaption>
    </figure>
  )
}
