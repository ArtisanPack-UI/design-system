# KpiCard

A headline metric with change, trend and target, built from Stat.

Built from **Stat**.

## Anatomy

Root `.apui-card .apui-kpi-card`. Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes` and slots. Parts: card, label, icon, value, delta, sparkline, target, period select.

## Props

| Prop | Values | Default |
|---|---|---|
| `stat` | StatProps, including `sentiment`, `deltaState` and `live` (D-068) | — |
| `trend` | number[] | — |
| `target` | {value, label} | — |
| `period` | string | — |

## Accessibility

- Sparkline and progress have text equivalents.
- The delta follows Stat: `sentiment` colors it apart from the arrow, with hidden text; `deltaState` shows New or a dash; a `live` value crossfades in a box that only grows and announces nothing.

## Do

- Show a target only when one exists.

## Don’t

- Don’t put more than one sparkline in a card.
