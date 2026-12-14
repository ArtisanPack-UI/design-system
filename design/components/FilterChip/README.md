# FilterChip

A compact pill in a filter bar over a table, board or list: it names a filter, shows its value and whether it's applied, and opens a panel with the filter's control.

## Anatomy

Root `.apui-filter-chip`: the pill. Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes`. Parts: trigger (a button holding icon, label, separator, value, more and indicator) and clear (a button beside the trigger, only while active). The panel is a Popover (`.apui-popover`, Popover's parts and scope), labelled by the chip's label (the separator sits outside it, so the panel is named "Label").

## Props

| Prop | Values | Default |
|---|---|---|
| `label` | string — The filter's name | — |
| `value` | string or list — What it's set to; up to `maxValues` are spelled out | — |
| `active` | boolean — Overrides "active when there's a value" | — |
| `maxValues` | number | 2 |
| `clearable` | boolean | true |
| `open` | boolean | false |
| `placement` | top · bottom · start · end | bottom |
| `icon` | icon name | — |
| `size` | sm · md | md |
| `disabled` | boolean | false |

## States

| State | Look |
|---|---|
| resting | Transparent fill, `--apui-border-default` edge, default text, muted chevron |
| hover | `--apui-state-hover` over the trigger, or over the clear button's circle |
| open (`aria-expanded="true"`) | Hover fill on the trigger, chevron turned 180°, and a resting chip's edge becomes `--apui-border-strong` (an active chip keeps its primary edge) |
| active (`data-active`) | "Label: Bug, Docs +1": primary soft fill, soft-foreground text, primary edge, a clear button in the end cap |
| focus | The focus ring around the trigger or the clear button |
| disabled (`data-disabled`) | Sunken fill, disabled text, muted edge, on any surface |

Sizes: md is 36px, beside a search Input; sm is 28px. In comfortable density both grow to at least 44px, whatever the preset's control heights. The value truncates at 24ch with an ellipsis; the label never does.

## Surfaces

On a solid surface a resting chip is transparent. Inside a glass container (`data-surface="glass"`, and the glass levels of #145) a resting chip takes `--apui-surface-default`, so its text and edge hold over any picture; an active chip keeps its opaque soft fill.

## Accessibility

- The trigger is a button with `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`. Its name is its text: "Label: Bug, Docs and 1 more" (the "+1" is hidden and read as "and 1 more").
- Active isn't carried by color: the value shows, and the tint, edge and clear button reinforce it.
- The clear button is its own button, never inside the trigger, named "Clear Label filter". After clearing, focus moves to the trigger.
- The panel is Popover's non-modal `role=dialog`, labelled by the chip's label. Focus moves in when it opens and returns to the trigger on Escape.
- Trigger and clear button are at least 24px; the chip is at least 44px in comfortable density.
- Text 4.5:1 and edges 3:1 against the chip's fill in every theme. In forced colors an active chip's edge is Highlight.

## Do

- Put one chip per filter in a row above the content, in the order people narrow things down.
- Use the panel for the control that sets the filter: CheckboxGroup for several values, RadioGroup for one, Combobox when the list is long.
- Turn off `clearable` for a filter that always has a value, such as a sort order.

## Don’t

- Don't use a chip as a toggle with no panel: use a Button with `aria-pressed`, or a selectable Tags chip.
- Don't use a Badge for a filter: badges aren't interactive.
