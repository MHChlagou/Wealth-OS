# Design

## Direction

A quiet ledger. Large, confident figures on calm surfaces, with everything else stepping back. Neutrals carry a slight green cast, and one green accent marks the current place, money coming in and the primary action. Expenses are neutral, because spending is not an error. Red is kept for destructive actions and failures.

## Type

Funnel Display sets headings and key figures. Funnel Sans sets everything else. Both are variable, self-hosted and preloaded. All amounts use tabular figures. The heading and figure sizes are fluid. Text sizes from 12 to 17px are fixed so tables stay predictable.

## Color

Tokens are in OKLCH in `src/styles/tokens.css`, once for dark and once for light. Components use only these names:

- `canvas`, `surface`, `surface-2`, `surface-hover`: page, card, inset, hovered inset
- `border`, `control-border`: separators, form control edges
- `ink`, `ink-2`, `ink-3`: main, secondary and supporting text
- `accent`, `accent-hover`, `on-accent`, `accent-soft`, `accent-ink`: the single accent
- `warning-*`, `danger-*`: states only
- `chart-1` to `chart-5`: donut slices only, largest first. Further slices are neutral. Check changes for color blindness and 3:1 contrast in both themes.

## Shape and depth

Radii are 6, 10 and 16px. Cards have a 1px border and a soft two-layer shadow. Cards are never nested. Spacing follows a 4px scale.

## Layout

A 248px sidebar from 896px up. Below that, a bottom bar with four destinations and a menu drawer that holds the full navigation. Content is at most 1184px wide. Cards respond to their own width through container queries.

## Motion

Durations and easings are tokens. Each movement has one job:

- Page change: the old page fades out in 120ms, the new one fades in and rises 8px in 200ms. The navigation does not move. Changes made with the keyboard are instant.
- Navigation highlight and tabs: the marker slides to the new selection.
- Dialogs scale from 0.96. Drawers slide from the start edge. Both leave faster than they enter.
- The Overview cards below net worth rise once, on the first visit after loading. Net worth is there at once.
- Charts draw once, the first time a screen is opened after loading: lines from the left, bars and slices from their start, in 450ms. Drawing uses `clip-path` and `stroke-dasharray`, the only exceptions to animating `transform` and `opacity`.
- Amounts never animate.

With reduced motion, movement is removed, fades stay under 150ms and view transitions are off.

## Components

Primitives are in `src/ui`: button, icon button with tooltip, file button, fields, checkbox, switch, tabs, card, key figures, callout, badge, meter, empty state, skeleton, table, dialog, drawer, confirmation, toast, line chart and donut. Tables become one compact block per row when their container is narrow. Icons are Lucide at a 1.75 stroke.
