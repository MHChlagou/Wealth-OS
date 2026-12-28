import { readdirSync, readFileSync } from 'node:fs'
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
    const tokensCss = read('../src/styles/tokens.css')
    const block = (theme: string) => {
      const start = tokensCss.indexOf(":root[data-theme='" + theme + "'] {")
      return tokensCss.slice(start, tokensCss.indexOf('}', start))
    }
    const tokens = (text: string) => [...text.matchAll(/^\s*(--[\w-]+):/gm)].map(match => match[1])
    expect(tokens(block('light')).length).toBeGreaterThan(20)
    expect(tokens(block('light'))).toEqual(tokens(block('dark')))
    const files = (folder: string, extension: string) =>
      readdirSync(new URL(folder, import.meta.url), { recursive: true, encoding: 'utf8' })
        .filter(name => name.endsWith(extension))
        .map(name => folder + name)
    const styles = files('../src/styles/', '.css').filter(name => !name.endsWith('tokens.css'))
    // Set from script or from an inline style, not design values.
    const defined = new Set([...tokens(tokensCss), '--tone', '--page-scroll'])
    for (const file of [...styles, ...files('../src/', '.tsx')]) {
      const text = read(file)
      for (const [, name] of text.matchAll(/var\((--[\w-]+)\)/g)) expect(defined, file).toContain(name)
      if (file.endsWith('.css')) expect(text, file).not.toMatch(/#[0-9a-f]{3,8}\b|(?:rgb|hsl|oklch)a?\(/i)
      else expect(text, file).not.toMatch(/"#[0-9a-f]{3,8}"/i)
    }
  })
})
