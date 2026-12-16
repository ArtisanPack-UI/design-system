# SegmentedControl

Chooses one setting from two to five short options, such as Pinned / Daily / None or a density. The options sit as joined segments on a track, and the checked one is raised.

It isn't Tabs: Tabs switch between panels and carry tab and tabpanel semantics, which are wrong for a setting. SegmentedControl is a radio group, so it also works as a form field.

## Anatomy

Root `.apui-segmented-control`. Each part carries `data-part`, scoped by `data-scope="segmented-control"`, and each package also exposes it through `classes`.

- `label`: names the group. `hideLabel` hides it visually; it still names the group.
- `required`: the required mark after the label.
- `track`: `role="radiogroup"`, labelled by the label. The well the segments sit in.
- `item`: one segment, a `<label>` around its radio, so the whole segment is clickable.
- `control`: the native `<input type="radio">`, invisible over its segment.
- `icon` and `itemText`: an option's icon (decorative) and its text.
- `hint` and `error`: under the track, linked with `aria-describedby`.

## Props

| Prop | Values | Default |
|---|---|---|
| `options` | strings, or `{ value, label, icon, disabled }` | — |
| `value` | string | — |
| `label` | string, names the group | — |
| `hideLabel` | boolean | false |
| `hint` | string | — |
| `error` | string | — |
| `invalid` | boolean | false |
| `disabled` | boolean | false |
| `required` | boolean | false |
| `size` | sm · md · lg | md |
| `fullWidth` | boolean | false |

## States

| State | Look |
|---|---|
| resting | Muted text on the track (`--apui-surface-sunken`) |
| hover | Default text |
| checked | `--apui-surface-raised` with an inset `--apui-border-default` edge (3:1) and default text, so the choice doesn't rest on the fill alone |
| focus | The focus ring around the segment, its 1px gap in the track's color |
| invalid (`data-invalid`) | The track takes the `--apui-color-error-border` edge; the error message shows under it |
| disabled (`data-disabled`, on the root or a segment) | Disabled text and `not-allowed`; a checked disabled segment is `--apui-surface-default` with a muted edge |

Sizes follow the control heights: the track is 28px (sm), 36px (md) or 44px (lg), with the segments 2px inside it, so an sm segment is 24px, the WCAG 2.5.8 minimum; a segment never goes below that, even where a preset shortens sm. In comfortable density every segment grows to at least 44px, whatever the preset's control heights. `fullWidth` stretches the track and shares it equally.

## Surfaces

On a solid surface the track is `--apui-surface-sunken`. Inside any glass level (#145) the glass rule swaps the sunken surface for `--apui-surface-glass-inset`, so the track reads as a well rather than a hole, and the muted text and the checked edge take `--apui-text-muted-glass` and `--apui-border-default-glass`. The checked segment stays opaque.

## Accessibility

- The track is `role="radiogroup"`, named by the label; each segment is a native radio, so it has the radio role, one tab stop and arrow keys from the platform.
- Arrow keys move the choice and follow the text direction: under RTL, ArrowLeft moves to the next segment. Segment order and directional icons mirror.
- A disabled segment is skipped by the arrow keys.
- Hint and error are linked with `aria-describedby`; `invalid` sets `aria-invalid` and `required` sets `aria-required` on the radiogroup.
- Text 4.5:1 on the track and the checked segment, the checked edge 3:1, in every theme and on every glass level.
- In forced colors the track keeps an edge and the checked segment is Highlight.

## Do

- Use it for a setting with two to five short, mutually exclusive options.
- Keep labels to a word or two; an icon can sit before each one.
- Use `hideLabel` when the row it sits in already names the setting.

## Don’t

- Don't use it to switch panels or views: use Tabs.
- Don't use it for options that need a description, or more than about five: use RadioGroup or Select.
- Don't use it for actions: segments choose a value; they don't run anything.
