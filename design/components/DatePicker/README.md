# DatePicker

A text field with a calendar popover for a single date or a range. A comparison range can sit on the same calendar beside the range (D-072).

## Anatomy

Root class `.apui-input / .apui-date-picker`. Each part carries `data-part`, scoped by `data-scope` so nested components never collide, and each package also exposes it through `classes` and slots. Parts: field, label, control, icon, popover, header, month, nav buttons, grid, weekday, day, footer.

## Props

| Prop | Values | Default |
|---|---|---|
| `mode` | single · range | single |
| `min · max · disabledDates` | dates | — |
| `weekStartsOn` | 0–6, follows locale | locale |
| `format` | locale pattern | locale |
| `comparison` | two ISO dates (one while it's being picked) | — |
| `selecting` | range · comparison | range |
| `matchLength` | boolean — one picked day makes a comparison as long as the range | false |
| `comparisonLabel` | string | comparison range |

Livewire, React and Vue packages expose the same props; each maps to a `data-*` attribute, so `bundle.css` styles all three.

## Comparison range

Report filters compare one period with another, and a custom comparison is picked on the same calendar as the range, so both show at once.

| State | Look |
|---|---|
| in the comparison (`data-comparison`) | A 1.5px dashed edge in `--apui-chart-comparison` on the block sides, over a 135° hatch of the same color at 28% |
| comparison start and end (`data-comparison-start`, `data-comparison-end`) | The dashed edge closes with a round cap at the inline start and end; the caps follow the reading direction in RTL |
| in the range and the comparison | The range's soft fill (or the selected fill at its ends) inside the dashed edge, without the hatch, so its text keeps 4.5:1 |
| picking (`data-selecting="comparison"` on the root and the grid) | A picked day sets the comparison, not the range, and the calendar stays open. The footer says what to pick: "Pick the first day · 7 days, as long as the range" with `matchLength`, or the first and last day without it |

The edge is 3:1 against the popover and the hatch keeps day text at 4.5:1 in light, dark and high contrast. In forced colors the edge is CanvasText and the hatch is dropped. A comparison that crosses a week stays open at the row ends, as the range does.

## Tokens

--apui-input-radius, --apui-menu-radius, --apui-radius-full (day), --apui-color-primary (selected), --apui-color-primary-soft (range), --apui-border-strong (today ring), --apui-chart-comparison (comparison edge and hatch)

## Accessibility

- Typing a date always works; the calendar is an aid.
- Grid uses role=grid with arrow-key navigation; PageUp/PageDown change month.
- Previous and next arrows mirror in RTL.
- A day in the comparison range is named "{date}, comparison range" (`comparisonLabel`), so the range never rests on the dashed edge alone. While `selecting` is comparison, Enter and Space on a day set the comparison; the arrow keys still move through the month.

## Do

- Show the expected format as the hint.
- Show the comparison's dates in the footer or the field that opened the calendar, beside a dashed swatch, so it's clear which range is which.

## Don’t

- Don’t force the calendar for birthdates; let people type.
- Don’t use the comparison range for a second value people choose for its own sake (a check-in and check-out are one range); it's for a period to compare against.
