import { flushSync } from 'react-dom'

/**
 * Runs a state update inside a view transition. Falls back to a plain update when the browser has no support
 * or the user asked for reduced motion, and when the change came from the keyboard. A new call replaces a running transition, so input never waits.
 */
export function withViewTransition(kind: 'page' | 'theme', update: () => void) {
  const root = document.documentElement
  // Browsers match :focus-visible on a pressed button only when the keyboard is in use.
  const fromKeyboard = document.activeElement?.matches(':focus-visible')
  if (
    !('startViewTransition' in document) ||
    fromKeyboard ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    update()
    return
  }
  root.dataset.transition = kind
  const scrolledBy = window.scrollY
  const transition = document.startViewTransition(() => flushSync(update))
  current = transition
  // `ready` rejects when a newer transition takes over, which is expected.
  transition.ready.then(
    () => {
      if (kind !== 'page' || !scrolledBy) return
      // The outgoing page keeps its scroll position while the new page starts at the top.
      // It ends at once and stays applied, so it does not make the transition longer.
      root.animate(
        { translate: `0 ${-scrolledBy}px` },
        { duration: 0, fill: 'forwards', pseudoElement: '::view-transition-old(page)' },
      )
    },
    () => undefined,
  )
  void transition.finished.finally(() => {
    if (current === transition) delete root.dataset.transition
  })
}
let current: ViewTransition | undefined
