import type { ReactNode } from 'react'

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={'card ' + className}>{children}</section>
}
export function CardHead({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <div className="card-head">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  )
}
export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'positive' | 'warning' | 'negative'
  children: ReactNode
}) {
  return <span className={'badge badge-' + tone}>{children}</span>
}
/** Decorative bar: always show the value as text next to it. */
export function Meter({
  ratio,
  tone = 'accent',
}: {
  ratio: number
  tone?: 'accent' | 'neutral' | 'warning' | 'field'
}) {
  const share = Math.max(0, Math.min(1, ratio))
  return (
    <span className={'meter meter-' + tone} aria-hidden="true">
      <span style={{ transform: `translateX(${(share - 1) * 100}%)` }} />
    </span>
  )
}
/** Key amounts side by side, or one per line when the card is narrow. */
export function Figures({ items }: { items: { label: string; value: string }[] }) {
  return (
    <Card className="figures-card">
      <dl className="figures numeric">
        {items.map(item => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
/** States what a screen does and does not do. */
export function Callout({ title, text, tag }: { title: string; text: string; tag: string }) {
  return (
    <div className="callout">
      <p>
        <b>{title}</b> {text}
      </p>
      <Badge>{tag}</Badge>
    </div>
  )
}
export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  )
}
export function Skeleton({ height, width = '100%' }: { height: string; width?: string }) {
  return (
    <span
      className="skeleton"
      style={{ display: 'block', blockSize: height, inlineSize: width }}
      aria-hidden="true"
    />
  )
}
