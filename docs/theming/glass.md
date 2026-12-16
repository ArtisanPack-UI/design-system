---
title: Glass
menu_order: 50
---

# Glass

Glass is a translucent, blurred surface for containers that float over imagery or rich backgrounds. It's an option on a component, never a theme, so it appears only where it helps.

## Which components

Set `surface` to a glass level on any of these:

| Component | |
|---|---|
| [Alert](https://docs.artisanpackui.dev/documentation/design-system/components/alert) | [Drawer](https://docs.artisanpackui.dev/documentation/design-system/components/drawer) |
| [Card](https://docs.artisanpackui.dev/documentation/design-system/components/card) | [DropdownMenu](https://docs.artisanpackui.dev/documentation/design-system/components/dropdown-menu) (and [UserMenu](https://docs.artisanpackui.dev/documentation/design-system/components/user-menu)) |
| [Dialog](https://docs.artisanpackui.dev/documentation/design-system/components/dialog) | [Navbar](https://docs.artisanpackui.dev/documentation/design-system/components/navbar) |
| [Table](https://docs.artisanpackui.dev/documentation/design-system/components/table) | [Toast](https://docs.artisanpackui.dev/documentation/design-system/components/toast) |

```html
<!-- Blade -->
<x-artisanpack-card surface="glass" title="Now playing">…</x-artisanpack-card>
```

```tsx
// React and Vue
<Card surface="glass" title="Now playing">…</Card>
```

On bare markup, the attribute is `data-surface="glass"`.

## Levels

Glass comes in three levels, from the most see-through to the least:

| Level | For | Pane | Blur |
|---|---|---|---|
| `glass-subtle` | Chrome over imagery: sidebar, header, tab bar | `--apui-surface-glass-subtle` | `--apui-surface-glass-blur` |
| `glass` | Content | `--apui-surface-glass` | `--apui-surface-glass-blur` |
| `glass-strong` | Overlays: menus, dialogs, sheets, Spotlight | `--apui-surface-glass-strong` | `--apui-surface-glass-blur-lg` |

```html
<!-- Blade -->
<x-artisanpack-navbar surface="glass-subtle">…</x-artisanpack-navbar>
<x-artisanpack-dialog surface="glass-strong">…</x-artisanpack-dialog>
```

## Over a photo

Lay `--apui-backdrop-scrim` over the photo, under the glass. It dims the picture just enough that every level holds WCAG AA over any spot in it, white, black or a saturated color. 45% is the floor; for very busy imagery you can go up to about 58%.

```html
<div class="hero" style="position: relative; background-image: url(…)">
  <div style="position: absolute; inset: 0; background: var(--apui-backdrop-scrim)"></div>
  <!-- glass panes here, above the scrim -->
  <div style="position: relative">…</div>
</div>
```

Inside any glass level, these tokens are swapped in for you:

| Inside glass | Becomes |
|---|---|
| `--apui-text-muted`, `--apui-text-subtle` | `--apui-text-muted-glass` |
| `--apui-border-default` (control edges) | `--apui-border-default-glass` |
| `--apui-surface-sunken` (inputs' wells, search, segmented tracks) | `--apui-surface-glass-inset` |
| `--apui-color-{color}-text` | `--apui-color-{color}-text-glass` |
| Status and accent text on `glass-subtle` | `--apui-color-{color}-text-glass-subtle` |
| `--apui-chart-1` to `--apui-chart-6`, `--apui-chart-other`, `--apui-chart-hatch` | `--apui-chart-{mark}-glass` |

Each comes from the theme, so light, dark and high contrast keep their own values.

Worst case in the dark theme, over white, black, yellow, cyan, red and green spots under the scrim:

| Level | Text | Muted text | Control edges |
|---|---|---|---|
| Subtle | 8.5:1 | 4.9:1 | 3.4:1 |
| Glass | 11.7:1 | 6.7:1 | 4.7:1 |
| Strong | 13.3:1 | 7.6:1 | 5.4:1 |

## The recipe

| Token | Use |
|---|---|
| `--apui-surface-glass` | The pane color, at 80% opacity |
| `--apui-surface-glass-subtle`, `--apui-surface-glass-strong` | The other levels (62% and 88% in dark; 72% and 88% in light) |
| `--apui-surface-glass-inset` | Wells on glass |
| `--apui-backdrop-scrim` | Laid over a photo behind glass |
| `--apui-surface-glass-border` | Its edge |
| `--apui-elevation-glass` | Its shadow |
| `--apui-text-muted-glass` | Secondary text on glass |

| Token | Value |
|---|---|
| `--apui-surface-glass-blur` | `20px` |
| `--apui-surface-glass-blur-sm` | `12px` |
| `--apui-surface-glass-blur-lg` | `32px` |
| `--apui-surface-glass-saturation` | `1.4` |

The 80% opacity floor was checked over black, white, saturated red and saturated blue backdrops: body text stays above 9:1 and muted text above 4.5:1.

## When glass turns opaque

Glass falls back to the opaque `--apui-surface-raised`:

- under `prefers-reduced-transparency: reduce`,
- in browsers without `backdrop-filter`,
- in the high-contrast theme, where every level is opaque and the scrim is none.

## Using it well

- Pair it with a background worth seeing through. Over a flat canvas, glass does nothing.
- Don't stack glass on glass.
- Keep long tables and forms on opaque surfaces, where reading matters most.
