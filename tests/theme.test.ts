import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { DEFAULT_STATE, validateState } from '../src/domain'
import { resolveTheme } from '../src/theme'
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
describe('theme', () => {
  it('follows the system unless a theme is chosen', () => {
    expect(resolveTheme('system', true)).toBe('light')
    expect(resolveTheme('system', false)).toBe('dark')
    expect(resolveTheme('dark', true)).toBe('dark')
    expect(resolveTheme('light', false)).toBe('light')
  })
  it('loads data saved before the theme setting existed and rejects unknown themes', () => {
    const { theme, ...preferences } = structuredClone(DEFAULT_STATE.preferences)
    expect(theme).toBe('system')
    expect(validateState({ ...DEFAULT_STATE, preferences }).preferences).toEqual({ ...preferences, theme })
    expect(() =>
      validateState({ ...DEFAULT_STATE, preferences: { ...preferences, theme: 'sepia' } }),
    ).toThrow('malformed preferences')
  })
  it('defines every color in both themes and hardcodes none elsewhere', () => {
    const css = read('../src/styles.css')
    const block = (theme: string) => {
      const start = css.indexOf(":root[data-theme='" + theme + "'] {")
      return css.slice(start, css.indexOf('}', start))
    }
    const tokens = (text: string) => [...text.matchAll(/^\s*(--[\w-]+):/gm)].map(match => match[1])
    expect(tokens(block('light'))).toEqual(tokens(block('dark')))
    const rules = css.slice(css.indexOf('}', css.indexOf(":root[data-theme='light'] {")))
    const defined = new Set(tokens(css))
    for (const [, name] of (rules + read('../src/App.tsx')).matchAll(/var\((--[\w-]+)\)/g))
      expect(defined).toContain(name)
    expect(rules).not.toMatch(/#[0-9a-f]{3,8}\b/i)
    expect(read('../src/App.tsx')).not.toMatch(/"#[0-9a-f]{3,8}"/i)
  })
})
