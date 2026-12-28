import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { ASSET_CLASSES, CATEGORIES, DEFAULT_STATE, type WealthState } from '../src/domain'
import { FR } from '../src/fr'
import { createI18n } from '../src/i18n'
import { buildFinancialInsights } from '../src/insights'
const en = createI18n('en')
const fr = createI18n('fr')
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()
describe('translations', () => {
  it('keeps every placeholder and leaves no translation empty', () => {
    for (const [source, translation] of Object.entries(FR)) {
      expect(translation.trim(), source).not.toBe('')
      expect(placeholders(translation), source).toEqual(placeholders(source))
    }
  })
  it('fills placeholders in both languages', () => {
    expect(en.tr('{count} {count:record|records}', { count: 0 })).toBe('0 records')
    expect(fr.tr('{count} {count:record|records}', { count: 2 })).toBe('2 lignes')
    expect(fr.tr('{count} {count:record|records}', { count: 1 })).toBe('1 ligne')
    expect(en.tr('{count} {count:record|records}', { count: 1 })).toBe('1 record')
  })
  it('translates every built-in stored value and leaves user values unchanged', () => {
    for (const value of [...CATEGORIES, ...ASSET_CLASSES]) expect(FR).toHaveProperty([value])
    expect(fr.label('Housing')).toBe('Logement')
    expect(en.label('Housing')).toBe('Housing')
    expect(fr.label('Vet bills')).toBe('Vet bills')
    expect(fr.label('constructor')).toBe('constructor')
  })
  it('translates every fixed error thrown by imports and backups', () => {
    for (const file of ['domain', 'storage']) {
      const source = readFileSync(new URL('../src/' + file + '.ts', import.meta.url), 'utf8')
      const messages = [...source.matchAll(/new Error\('([^']+)'\)/g)].map(match => match[1])
      expect(messages.length).toBeGreaterThan(0)
      for (const message of messages)
        if (!message.startsWith('Invalid backup: ')) expect(FR).toHaveProperty([message])
    }
  })
  it('reports errors in the selected language', () => {
    expect(fr.errorText(new Error('Backup exceeds 10 MB'), 'Import failed.')).toBe(
      'La sauvegarde dépasse 10 Mo',
    )
    expect(fr.errorText(new Error('Invalid backup: malformed asset'), 'Import failed.')).toContain(
      'malformed asset',
    )
    expect(fr.errorText(new SyntaxError('Unexpected token'), 'Import failed.')).toContain('JSON')
    expect(fr.errorText('unknown', 'Import failed.')).toBe('Échec de l’import.')
  })
  it('formats numbers, percentages and money for the language', () => {
    expect(en.percent(0.625, 1)).toBe('62.5%')
    expect(fr.percent(0.625, 1)).toMatch(/^62,5\s%$/)
    expect(en.num(1234.5, 2)).toBe('1234.50')
    expect(fr.num(0.5, 0, 8)).toBe('0,5')
    expect(fr.fmt(123450, 'CHF')).toMatch(/^1\s234,50\sCHF$/)
  })
  it('writes observations in French', () => {
    const state: WealthState = structuredClone(DEFAULT_STATE)
    state.preferences.locale = 'fr'
    state.transactions = [
      {
        id: '1',
        date: '2027-01-04',
        kind: 'expense',
        amountMinor: 80000,
        currency: 'EUR',
        category: 'Housing',
        description: 'rent',
        account: 'main',
        createdAt: '',
      },
    ]
    const text = buildFinancialInsights(state, 'EUR', new Date('2027-01-15')).observations.join(' ')
    expect(text).toContain('Logement')
    expect(text).not.toMatch(/recorded|expense|Housing/)
  })
})
