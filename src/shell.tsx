import { use, useState, type ReactNode } from 'react'
import { Download, Menu, Moon, ShieldCheck, Sun } from 'lucide-react'
import { I18nContext } from './i18n-context'
import type { Text } from './i18n'
import { NAV, NAV_GROUPS, TAB_BAR, type Page } from './navigation'
import { Badge } from './ui/display'
import { Button, IconButton, useIndicator } from './ui/controls'
import { Dialog } from './ui/overlay'

const DESCRIPTIONS: Partial<Record<Page, Text>> = {
  overview: 'A clear view of your money, assets and financial activity.',
  trading: 'Measure system performance. Keep research separate from real capital.',
  account: 'These details identify your local Wealth OS workspace. No online account is created.',
  markets: 'Record hypotheses and evidence, not signals.',
}

function Brand() {
  const { tr } = use(I18nContext)
  return (
    <div className="brand">
      <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" />
        <path d="M7 10l4.5 12L16 13l4.5 9L25 8" />
      </svg>
      <div>
        <b>Wealth OS</b>
        <small>{tr('Private workspace')}</small>
      </div>
    </div>
  )
}

const placeMarker = (item: HTMLElement, marker: HTMLElement) => {
  marker.style.transform = `translateY(${item.offsetTop}px)`
}
function NavList({ page, onNavigate }: { page: Page; onNavigate: (page: Page) => void }) {
  const { tr } = use(I18nContext)
  const { container, indicator } = useIndicator<HTMLElement>(page, placeMarker)
  return (
    <nav className="nav" aria-label={tr('Main navigation')} ref={container}>
      <span className="nav-marker" ref={indicator} aria-hidden="true" />
      {NAV_GROUPS.map(group => (
        <div key={group} role="group" aria-label={tr(group)}>
          <p aria-hidden="true">{tr(group)}</p>
          {NAV.filter(item => item.group === group).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="nav-item"
              data-selected={page === id}
              aria-current={page === id ? 'page' : undefined}
              onClick={() => onNavigate(id)}
            >
              <Icon size={18} />
              {tr(label)}
              {id === 'trading' && <Badge>{tr('LAB')}</Badge>}
            </button>
          ))}
        </div>
      ))}
    </nav>
  )
}

function StorageNote() {
  const { tr } = use(I18nContext)
  return (
    <div className="storage-note">
      <ShieldCheck size={18} />
      <p>
        <b>{tr('Local-first storage')}</b>
        {tr('No bank or broker connection')}
        <small>WEALTH OS · 0.1.0</small>
      </p>
    </div>
  )
}

export function Shell({
  page,
  theme,
  initial,
  today,
  onNavigate,
  onToggleTheme,
  onExport,
  children,
}: {
  page: Page
  theme: 'light' | 'dark'
  initial: string
  /** YYYY-MM-DD */
  today: string
  onNavigate: (page: Page) => void
  onToggleTheme: () => void
  onExport: () => void
  children: ReactNode
}) {
  const { tr, intlLocale } = use(I18nContext)
  const [menuOpen, setMenuOpen] = useState(false)
  const title = NAV.find(item => item.id === page)?.label ?? 'Overview'
  const navigate = (next: Page) => {
    setMenuOpen(false)
    onNavigate(next)
  }
  return (
    <div className="app">
      <a className="skip-link" href="#content">
        {tr('Skip to content')}
      </a>
      <aside className="sidebar">
        <Brand />
        <NavList page={page} onNavigate={navigate} />
        <StorageNote />
      </aside>
      <header className="topbar">
        <Brand />
        <time dateTime={today}>
          {new Date(today).toLocaleDateString(intlLocale, {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          })}
        </time>
        <Button className="topbar-export" aria-label={tr('Export backup')} onClick={onExport}>
          <Download size={18} />
          <span>{tr('Export backup')}</span>
        </Button>
        <IconButton
          label={tr(theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme')}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </IconButton>
        <button
          type="button"
          className="avatar"
          aria-label={tr('My account')}
          onClick={() => navigate('account')}
        >
          <span>{initial}</span>
        </button>
      </header>
      <main id="content" tabIndex={-1}>
        <div className="page-heading">
          <h1>{tr(title)}</h1>
          <p>{tr(DESCRIPTIONS[page] ?? 'Manage your financial data with transparent records.')}</p>
        </div>
        {children}
        <footer className="page-footer">
          <span>{tr('WEALTH OS · LOCAL-FIRST FINANCIAL WORKSPACE')}</span>
          <span>{tr('Educational analytics · Not investment advice')}</span>
        </footer>
      </main>
      <nav className="tabbar" aria-label={tr('Shortcuts')}>
        {TAB_BAR.map(({ id, label }) => {
          const Icon = NAV.find(item => item.id === id)?.icon ?? Menu
          return (
            <button
              key={id}
              type="button"
              aria-current={page === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={22} />
              {tr(label)}
            </button>
          )
        })}
        <button type="button" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
          <Menu size={22} />
          {tr('Menu')}
        </button>
      </nav>
      <Dialog
        drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Wealth OS"
        closeLabel={tr('Close')}
      >
        <NavList page={page} onNavigate={navigate} />
        <StorageNote />
      </Dialog>
    </div>
  )
}
