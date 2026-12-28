import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, it, expect } from 'vitest'
import { DEFAULT_STATE, validateState, type WealthState } from '../src/domain'
import { createI18n } from '../src/i18n'
import { I18nContext } from '../src/i18n-context'
import { sampleState } from '../src/sample'
import { Budgets } from '../src/screens/budgets'
import { CashFlow } from '../src/screens/cash-flow'
import { Insights } from '../src/screens/insights'
import { Markets } from '../src/screens/markets'
import { Recurring } from '../src/screens/recurring'
import { Review } from '../src/screens/review'
import { SettingsScreen } from '../src/screens/settings'
import { Start } from '../src/screens/start'
import { Today } from '../src/screens/today'
import { Trading } from '../src/screens/trading'
import { Wealth } from '../src/screens/wealth'

const TODAY = '2027-04-15'
const nothing = () => undefined
const empty = (locale: 'en' | 'fr'): WealthState => ({
  ...structuredClone(DEFAULT_STATE),
  preferences: { ...DEFAULT_STATE.preferences, locale, timezone: 'UTC' },
})
const example = (locale: 'en' | 'fr') => sampleState(empty(locale), TODAY)

const screens: Record<string, (state: WealthState) => ReactNode> = {
  start: state => (
    <Start
      state={state}
      today={TODAY}
      isNew
      onFinish={nothing}
      onLocale={nothing}
      onExample={nothing}
      onImport={nothing}
      onLeave={nothing}
    />
  ),
  today: state => (
    <Today
      state={state}
      today={TODAY}
      isExample={false}
      onNavigate={nothing}
      onOpen={nothing}
      onQuickAdd={() => true}
    />
  ),
  review: state => (
    <Review
      state={state}
      today={TODAY}
      onImport={nothing}
      onCategorize={nothing}
      onConfirmValues={nothing}
      onFinish={nothing}
      onExport={nothing}
      onLeave={nothing}
    />
  ),
  finance: state => (
    <CashFlow state={state} month="2027-04" onShiftMonth={nothing} onOpen={nothing} onImport={nothing} />
  ),
  budgets: state => <Budgets state={state} month="2027-04" onShiftMonth={nothing} onOpen={nothing} />,
  recurring: state => <Recurring state={state} today={TODAY} onOpen={nothing} onToggle={nothing} />,
  insights: state => <Insights state={state} />,
  wealth: state => (
    <Wealth
      state={state}
      today={TODAY}
      onOpen={nothing}
      onCapture={nothing}
      onShare={nothing}
      onNavigate={nothing}
    />
  ),
  trading: state => <Trading state={state} onOpen={nothing} onImport={nothing} />,
  markets: state => <Markets state={state} onOpen={nothing} />,
  settings: state => (
    <SettingsScreen
      state={state}
      onUpdate={nothing}
      onNavigate={nothing}
      onReset={nothing}
      backup={{
        onExport: nothing,
        onImport: nothing,
        onImportReserve: nothing,
        onExportEncrypted: nothing,
        onImportEncrypted: nothing,
      }}
    />
  ),
}
const render = (name: string, state: WealthState) => {
  const { locale, hideAmounts } = state.preferences
  const html = renderToStaticMarkup(
    <I18nContext value={createI18n(locale, hideAmounts)}>{screens[name](state)}</I18nContext>,
  )
  return html.replace(/&#x27;/g, "'").replace(/[\u00a0\u202f]/g, ' ')
}

describe('screens', () => {
  it.each(Object.keys(screens))('%s opens empty and filled, in both languages', name => {
    for (const locale of ['en', 'fr'] as const)
      for (const state of [empty(locale), example(locale)]) {
        const html = render(name, state)
        expect(html.length).toBeGreaterThan(200)
        expect(html).not.toMatch(/NaN|undefined|Infinity|\{\w+\}/)
      }
  })
  it('offers an example that is valid and fits the day it is opened', () => {
    for (const today of ['2027-01-01', '2027-02-28', TODAY]) {
      const state = sampleState(empty('fr'), today)
      expect(() => validateState(structuredClone(state))).not.toThrow()
      expect(state.transactions.every(item => item.date <= today)).toBe(true)
    }
  })
  it('puts the weekly amount first and explains it', () => {
    const html = render('today', example('fr'))
    expect(html).toContain('Il te reste cette semaine')
    expect(html).toMatch(/hero-figure numeric">\d+ €</)
    expect(html).toContain('Voyage au Japon')
    expect(html).toContain('role="slider"')
  })
  it('invites to answer the questions when the income is unknown', () => {
    expect(render('today', empty('en'))).toContain('Answer the three questions')
  })
  it('hides every amount on request', () => {
    const state = example('fr')
    state.preferences.hideAmounts = true
    for (const name of ['today', 'finance', 'budgets', 'recurring', 'insights', 'wealth'])
      expect(render(name, state), name).not.toMatch(/\d (?:€|k€)/)
  })
  it('shows live, paper and backtest results apart', () => {
    const state = example('en')
    state.trades = (['live', 'paper', 'backtest'] as const).map((environment, index) => ({
      id: environment,
      date: '2027-04-01',
      symbol: 'EURUSD',
      strategy: 'A',
      side: 'buy',
      pnlMinor: [-9900, 2900, 25000][index],
      feesMinor: 0,
      currency: 'EUR',
      environment,
    }))
    const figures = render('trading', state).split('figures-card')[1].split('</section>')[0]
    expect(figures).toContain('-€99.00')
    expect(figures).not.toContain('€180.00')
  })
})
