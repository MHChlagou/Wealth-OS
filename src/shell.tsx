import { use, type ReactNode } from 'react'
import { Eye, EyeOff, Plus, ShieldCheck } from 'lucide-react'
import { I18nContext } from './i18n-context'
import { LAB_SECTION, MAIN_SECTIONS, sectionOf, tabsOf, TITLES, type Page, type Section } from './navigation'
import { Button, IconButton, Tabs, useIndicator } from './ui/controls'

function Brand() {
  return (
    <div className="brand">
      <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" />
        <path d="M7 10l4.5 12L16 13l4.5 9L25 8" />
      </svg>
      <b>Wealth OS</b>
    </div>
  )
}

const placeMarker = (item: HTMLElement, marker: HTMLElement) => {
  marker.style.transform = `translateY(${item.offsetTop}px)`
}
function SideNav({
  sections,
  current,
  onNavigate,
}: {
  sections: Section[]
  current: Page
  onNavigate: (page: Page) => void
}) {
  const { tr } = use(I18nContext)
  const { container, indicator } = useIndicator<HTMLElement>(current, placeMarker)
  return (
    <nav className="nav" aria-label={tr('Main navigation')} ref={container}>
      <span className="nav-marker" ref={indicator} aria-hidden="true" />
      {sections.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className="nav-item"
          data-selected={current === id}
          aria-current={current === id ? 'page' : undefined}
          onClick={() => onNavigate(id)}
        >
          <Icon size={20} />
          {tr(label)}
        </button>
      ))}
    </nav>
  )
}

export function Shell({
  page,
  initial,
  today,
  hideAmounts,
  hasLab,
  isExample,
  onNavigate,
  onAdd,
  onToggleAmounts,
  onLeaveExample,
  children,
}: {
  page: Page
  initial: string
  /** YYYY-MM-DD */
  today: string
  hideAmounts: boolean
  hasLab: boolean
  isExample: boolean
  onNavigate: (page: Page) => void
  onAdd: () => void
  onToggleAmounts: () => void
  onLeaveExample: () => void
  children: ReactNode
}) {
  const { tr, day } = use(I18nContext)
  const current = sectionOf(page)
  const title = TITLES[page]
  const tabs = tabsOf(page)
  const TabIcon = (section: Section) => (
    <button
      key={section.id}
      type="button"
      aria-current={current === section.id ? 'page' : undefined}
      onClick={() => onNavigate(section.id)}
    >
      <section.icon size={22} />
      {tr(section.label)}
    </button>
  )
  return (
    <div className="app">
      <a className="skip-link" href="#content">
        {tr('Skip to content')}
      </a>
      <aside className="sidebar">
        <Brand />
        <Button variant="primary" onClick={onAdd}>
          <Plus size={20} /> {tr('Add')}
        </Button>
        <SideNav
          sections={hasLab ? [...MAIN_SECTIONS, LAB_SECTION] : MAIN_SECTIONS}
          current={current}
          onNavigate={onNavigate}
        />
        <p className="storage-note">
          <ShieldCheck size={18} />
          {tr('Kept on this device. No bank connection.')}
        </p>
      </aside>
      <header className="topbar">
        <Brand />
        <time dateTime={today}>{day(today)}</time>
        <IconButton
          label={tr(hideAmounts ? 'Show amounts' : 'Hide amounts')}
          aria-pressed={hideAmounts}
          onClick={onToggleAmounts}
        >
          {hideAmounts ? <EyeOff size={20} /> : <Eye size={20} />}
        </IconButton>
        <button
          type="button"
          className="avatar"
          aria-label={tr('My account')}
          onClick={() => onNavigate('account')}
        >
          <span>{initial}</span>
        </button>
      </header>
      <main id="content" tabIndex={-1}>
        {isExample && (
          <div className="alert example-note">
            <p>{tr('This is an example with invented figures. Nothing you do here is saved.')}</p>
            <Button variant="ghost" onClick={onLeaveExample}>
              {tr('Use my own figures')}
            </Button>
          </div>
        )}
        {title && <h1 className="page-title">{tr(title)}</h1>}
        {tabs && (
          <div className="page-tabs">
            <Tabs
              label={title ? tr(title) : ''}
              tabs={tabs.pages.map(item => ({ id: item.id, label: tr(item.label) }))}
              selected={page}
              onSelect={onNavigate}
            />
          </div>
        )}
        {children}
      </main>
      <nav className="tabbar" aria-label={tr('Shortcuts')}>
        {MAIN_SECTIONS.slice(0, 2).map(TabIcon)}
        <button type="button" className="tabbar-add" onClick={onAdd}>
          <Plus size={24} />
          {tr('Add')}
        </button>
        {MAIN_SECTIONS.slice(2).map(TabIcon)}
      </nav>
    </div>
  )
}
