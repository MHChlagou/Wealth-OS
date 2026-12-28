import { useEffect, useState, type ReactNode } from 'react'

const seen = new Set<string>()

/** Charts inside draw themselves the first time a screen is opened after loading, and never again. */
export function ChartReveal({ screen, children }: { screen: string; children: ReactNode }) {
  const [isFirstView] = useState(() => !seen.has(screen))
  useEffect(() => {
    seen.add(screen)
  }, [screen])
  return (
    <div className="chart-reveal" data-reveal={isFirstView || undefined}>
      {children}
    </div>
  )
}
