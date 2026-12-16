---
'@artisanpack-ui/tokens': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Glass levels, a scrim and photo-safe swaps as tokens, so glass over any photo passes WCAG AA by default (#145, D-089).

- `tokens`: `--apui-surface-glass-subtle`, `--apui-surface-glass-strong`, `--apui-surface-glass-blur-lg` (32px), `--apui-surface-glass-inset` and `--apui-backdrop-scrim`, in light, dark and high contrast (opaque levels and no scrim). The glass swaps: `--apui-border-default-glass`, `--apui-color-{c}-text-glass`, `--apui-color-{accent,success,warning,error,info}-text-glass-subtle` and `--apui-chart-{1–6}-glass`. Harbor, Ledger and Forest follow. The contrast check now measures every level over white, black, yellow, cyan, red and green spots under the scrim.
- `css`: `data-surface` takes `glass-subtle` and `glass-strong` on Card, Dialog, Drawer, DropdownMenu, Navbar, Alert, Table and Toast; `glass-strong` blurs harder. Inside any level the glass rule swaps in muted text, control edges, wells (the inset instead of the sunken surface), role text, stepped-up status and accent text on the subtle level, and chart series.
- `manifest`: the `surface` prop of those components and UserMenu accepts the two new levels in Livewire, React and Vue; `testing`: their fixtures.
