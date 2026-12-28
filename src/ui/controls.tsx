import {
  useId,
  useLayoutEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  loading?: boolean
}
export function Button({
  variant = 'secondary',
  loading = false,
  className = '',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={'button button-' + variant + ' ' + className}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  )
}

/** Icon-only button. The label is its accessible name and its tooltip. */
export function IconButton({ label, children, variant = 'ghost', ...rest }: ButtonProps & { label: string }) {
  return (
    <Button {...rest} variant={variant} className="button-icon" aria-label={label}>
      {children}
      <span className="tooltip" aria-hidden="true">
        {label}
      </span>
    </Button>
  )
}

type FieldControl = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }
/** Labels one control. Spread the given props on an input, select or textarea with the `input` class. */
export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: (control: FieldControl) => ReactNode
}) {
  const id = useId()
  const messageId = id + '-message'
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children({
        id,
        'aria-describedby': error || hint ? messageId : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {(error || hint) && (
        <p id={messageId} className={error ? 'field-error' : 'field-hint'} role={error ? 'alert' : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string }
export function Checkbox({ label, ...rest }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...rest} type="checkbox" />
      {label}
    </label>
  )
}
export function Switch({ label, ...rest }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...rest} type="checkbox" role="switch" className="switch" />
      {label}
    </label>
  )
}

/** Moves one indicator element to the selected item, so the browser animates between positions. */
export function useIndicator<T extends HTMLElement>(
  selected: string,
  place: (item: HTMLElement, indicator: HTMLElement) => void,
) {
  const container = useRef<T>(null)
  const indicator = useRef<HTMLSpanElement>(null)
  const placed = useRef('')
  useLayoutEffect(() => {
    const move = (animate: boolean) => {
      const item = container.current?.querySelector<HTMLElement>('[data-selected="true"]')
      if (!item || !indicator.current) return
      // Only a new selection moves smoothly. First placement and resizes jump.
      indicator.current.toggleAttribute('data-animate', animate)
      place(item, indicator.current)
    }
    move(placed.current !== '' && placed.current !== selected)
    placed.current = selected
    let first = true
    const observer = new ResizeObserver(() => {
      // The observer always reports once on start; that must not cut the movement short.
      if (!first) move(false)
      first = false
    })
    if (container.current) observer.observe(container.current)
    return () => observer.disconnect()
  }, [selected, place])
  return { container, indicator }
}

const placeUnderline = (item: HTMLElement, indicator: HTMLElement) => {
  indicator.style.transform = `translateX(${item.offsetLeft}px) scaleX(${item.offsetWidth})`
}
export function Tabs<Id extends string>({
  label,
  tabs,
  selected,
  onSelect,
}: {
  label: string
  tabs: { id: Id; label: string }[]
  selected: Id
  onSelect: (id: Id) => void
}) {
  const { container, indicator } = useIndicator<HTMLDivElement>(selected, placeUnderline)
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const direction = getComputedStyle(event.currentTarget).direction === 'rtl' ? -step : step
    const index = tabs.findIndex(tab => tab.id === selected)
    const next = (index + direction + tabs.length) % tabs.length
    onSelect(tabs[next].id)
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus()
  }
  return (
    <div className="tabs" role="tablist" aria-label={label} ref={container} onKeyDown={onKeyDown}>
      {tabs.map(tab => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          className="tab"
          aria-selected={tab.id === selected}
          data-selected={tab.id === selected}
          tabIndex={tab.id === selected ? 0 : -1}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
        </button>
      ))}
      <span className="tab-indicator" ref={indicator} aria-hidden="true" />
    </div>
  )
}
