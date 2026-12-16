# Stat

A single headline number with label, change and context.

## Anatomy

Root class `.apui-stat`. Each part carries `data-part`, scoped by `data-scope` so nested components never collide, and each package also exposes it through `classes` and slots. Parts: root, label, icon, value, unit, delta, foot. A live value's controller adds a `valueGhost` part (the old value, fading out) while it crossfades.

## Props

| Prop | Values | Default |
|---|---|---|
| `size` | sm · md · lg | md |
| `trend` | up · down · flat: the arrow | — |
| `sentiment` | positive · negative · neutral: the color, apart from the arrow | follows trend |
| `deltaState` | value · new · missing | value |
| `live` | boolean: the value changes in place | false |
| `emphasis` | boolean: soft color fill for the one stat that matters | false |
| `color` | tints the icon tile and the emphasis fill | neutral |
| `bare` | boolean: no container | false |

Livewire, React and Vue packages expose the same props; each maps to a `data-*` attribute, so `bundle.css` styles all three.

## Tokens

stat-sm / stat-md / stat-lg type styles, --apui-card-radius, --apui-card-padding, --apui-color-{c}-soft, --apui-color-success-text, --apui-color-error-text, --apui-text-muted (neutral and missing deltas), --apui-color-neutral-soft and -foreground (the New pill), --apui-radius-full, --apui-motion-duration-fast (the crossfade)

## Accessibility

- Delta has visible text and an arrow; color is never the only signal.
- Value uses tabular figures.
- Sentiment is color, so it has hidden text too: "Decrease, Better" before "2.6 pp".
- A live value has no live region; the page announces meaningful changes once (G15). The crossfade is instant under reduced motion, and the ghost is hidden from assistive technology.

## Sentiment (G12)

Direction and sentiment are set separately (D-068). `trend` is the arrow; `sentiment` is the color: success text for positive, error text for negative, muted for neutral. Bounce rate falling is `trend="down"` with `sentiment="positive"`. Unset, the color follows the trend. `formatDelta` (D-067) returns the text, trend, sentiment and state together.

## New and missing

`deltaState="new"` when a relative (percent) change starts from 0 and the current value isn't 0: a neutral "New" pill, no arrow, never "+∞%". `deltaState="missing"` when comparison is off or the previous period wasn't measured: a muted "—" read as "No data to compare"; put the reason in a Tooltip.

## Live (G25)

`live` for values that change in place, such as visitors right now. Digits are tabular and the box keeps the width of the widest value, so nothing beside it moves. A new value crossfades over the old one in 150 ms, instantly under reduced motion. No count-up animation.

## Do

- Emphasize at most one Stat per row.
- Set `sentiment` for metrics where down is good (bounce rate, load time, errors).

## Don’t

- Don’t bold the value; size carries the hierarchy.
- Don’t write "+∞%" or "0%" for a new metric; use `deltaState`.
- Don’t put a live value in a live region.
