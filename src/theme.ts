import { useSyncExternalStore } from 'react'
import type { ThemePreference } from './domain'

const THEME_COLORS = { light: '#f6f8f7', dark: '#0a0f0d' }

export function resolveTheme(preference: ThemePreference, systemPrefersLight: boolean): 'light' | 'dark' {
  if (preference !== 'system') return preference
  return systemPrefersLight ? 'light' : 'dark'
}

/** Applies the theme and follows system changes until the returned function is called. */
export function followTheme(preference: ThemePreference): () => void {
  const system = matchMedia('(prefers-color-scheme: light)')
  const apply = () => {
    const theme = resolveTheme(preference, system.matches)
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
  }
  apply()
  system.addEventListener('change', apply)
  return () => system.removeEventListener('change', apply)
}

const lightQuery = () => matchMedia('(prefers-color-scheme: light)')
const subscribe = (onChange: () => void) => {
  const query = lightQuery()
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
export const usePrefersLight = () => useSyncExternalStore(subscribe, () => lightQuery().matches)
