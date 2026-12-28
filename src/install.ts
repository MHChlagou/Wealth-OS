import { useSyncExternalStore } from 'react'

/** Chrome and Edge send this event when the app can be installed. It is not in the DOM types yet. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}
/**
 * `prompt`: the browser can ask at once. `ios`: only the Share menu installs. `manual`: the browser menu may
 * install, but gives no way to ask.
 */
export type InstallWay = 'installed' | 'prompt' | 'ios' | 'manual'

/** An iPad presents itself as a Mac, but no Mac has a touch screen. */
export const isAppleMobile = (userAgent: string, touchPoints: number) =>
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)

let promptEvent: InstallPromptEvent | null = null
let wasInstalled = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach(listener => listener())

/** The browser may send its event before the first render, so this runs before the app starts. */
export function watchInstall() {
  window.addEventListener('beforeinstallprompt', event => {
    // The app shows its own button instead of the banner of the browser.
    event.preventDefault()
    promptEvent = event as InstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    promptEvent = null
    wasInstalled = true
    notify()
  })
}
function currentWay(): InstallWay {
  const isStandalone =
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (isStandalone || wasInstalled) return 'installed'
  if (promptEvent) return 'prompt'
  return isAppleMobile(navigator.userAgent, navigator.maxTouchPoints) ? 'ios' : 'manual'
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export const useInstallWay = () => useSyncExternalStore(subscribe, currentWay, () => 'manual' as const)

/** Opens the question of the browser. The event works once, and the browser sends a new one if it can ask again. */
export async function askToInstall() {
  const event = promptEvent
  promptEvent = null
  try {
    await event?.prompt()
  } finally {
    notify()
  }
}

const DISMISSED_KEY = 'wealth-os:install-dismissed'
/** Kept apart from the financial data: it is about this browser and does not belong in a backup. */
export function isInstallDismissed() {
  try {
    return localStorage.getItem(DISMISSED_KEY) !== null
  } catch {
    return false
  }
}
export function dismissInstall() {
  try {
    localStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    // Without storage the offer comes back at the next opening.
  }
}
