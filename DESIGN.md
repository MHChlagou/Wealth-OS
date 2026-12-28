# Design

## Direction

One figure, on one field of color. The amount left this week sits large on a flat pink field, in deep green. Everything else is plain: text and lines on the page, set apart by space, without boxes. Red-orange marks today, the add button and progress. Going over a limit is orange, not red: it is information, not a fault. Red is kept for deleting and for failures.

## Type

Funnel Display sets headings and key figures. Funnel Sans sets everything else. Both are variable, self-hosted and preloaded. All amounts use tabular figures. The heading and figure sizes are fluid. Text sizes from 12 to 17px are fixed so tables stay predictable.

## Color

Tokens are in OKLCH in `src/styles/tokens.css`, once for dark and once for light. Components use only these names:

- `field`, `on-field`, `field-2`: the pink field, what is written on it, and its quieter tone. The same in both themes
- `hot`, `on-hot`: today, the add button, steps
- `canvas`, `surface`, `surface-2`, `surface-hover`: page, dialog, filled panel, hovered panel
- `border`, `control-border`: separators, form control edges
- `ink`, `ink-2`, `ink-3`: main, secondary and supporting text
- `accent`, `accent-hover`, `on-accent`, `accent-soft`, `accent-ink`: the single accent
- `warning-*`, `danger-*`: states only
- `chart-1` to `chart-5`: donut slices only, largest first. Further slices are neutral. Check changes for color blindness and 3:1 contrast in both themes.

## Shape and depth

Radii are 6, 12 and 20px. Sections have no border and no shadow. A fill is used only for what must stand out: the pink field once per page, the weekly check, a step. Only dialogs and messages cast a shadow. Spacing follows a 4px scale.

## Layout

Four destinations and one add button: Today, Spending, Wealth, Settings. A bottom bar on phones, a 232px sidebar from 896px. Related pages are tabs at the top of a section. The trading lab is a fifth entry in the sidebar once it is switched on; on a phone it opens from Settings. Content is at most 1120px wide and responds to its own width through container queries.

The month strip is one control. Days are too narrow to press on a phone, so a press or drag anywhere picks a day, and the arrow keys move it.

## Motion

Durations and easings are tokens. Each movement has one job:

- Page change: the old page fades out in 120ms, the new one fades in and rises 8px in 200ms. The navigation does not move. Changes made with the keyboard are instant.
- Navigation highlight and tabs: the marker slides to the new selection.
- Dialogs scale from 0.96. Drawers slide from the start edge. Both leave faster than they enter.
- Charts draw once, the first time a screen is opened after loading: lines from the left, bars and slices from their start, in 450ms. Drawing uses `clip-path` and `stroke-dasharray`, the only exceptions to animating `transform` and `opacity`.
- Amounts never animate.

With reduced motion, movement is removed, fades stay under 150ms and view transitions are off.

## Components

Primitives are in `src/ui`: button, icon button with tooltip, file button, fields, checkbox, switch, tabs, card, key figures, callout, badge, meter, empty state, skeleton, table with editable rows, dialog, confirmation, toast with undo, line chart, donut and month strip. Tables become one compact block per row when their container is narrow. Icons are Lucide at a 1.75 stroke.
