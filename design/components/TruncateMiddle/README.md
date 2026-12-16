# TruncateMiddle

Cuts a long path or title in the middle, so its folder and its slug both stay readable: `/blog/2026/1…-without-cookies`. The whole value is the accessible name and shows in a Tooltip. The cut follows the column's width.

## Anatomy

Root `.apui-truncate-middle`: an inline flex box, never wider than its container, with `data-kind` and, once measured, `data-truncated`. Each part carries `data-part`, scoped by `data-scope="truncate-middle"`, and each package also exposes it through `classes`.

| Part | What it is |
|---|---|
| label | The whole value, visually hidden (with the `apui-sr-only` class, so headless mode keeps it hidden) and left out of a selection: the accessible name, once |
| start | The value up to the kept end, cut with an ellipsis. `aria-hidden` |
| end | The kept end: the last path segment with its slash, or the last characters, or the last words of a title. `aria-hidden`; empty and not shown for a short value |
| tooltip | The whole value in Tooltip's look (`.apui-tooltip`), `aria-hidden`, hidden until shown |

Render start and end with nothing between them: they're flex items, so whitespace between them would show. `truncateMiddleParts(value, { kind, end })` from `@artisanpack-ui/behavior` (and its PHP port) splits the value; the controller (`attachTruncateMiddle`, Alpine `apuiTruncateMiddle`, React and Vue `useTruncateMiddle`) measures it.

## Props

| Prop | Values | Default |
|---|---|---|
| `value` | string — the whole path or title | — |
| `kind` | path · text | path |
| `end` | number — the most characters the end keeps | 16 |
| `tooltip` | boolean | true |
| `placement` | top · bottom | top |
| `delay` | number — ms before the Tooltip shows on hover | 400 |

## The cut

- **Path:** keeps the last segment, with its slash, when it fits in `end` characters (`/blog/2026/11` + `/privacy-first`); a longer slug keeps its last `end` characters. Always left to right and isolated (`dir="ltr"`), in any page direction.
- **Text:** keeps the last `end` characters, starting at a word when a space falls inside them, and follows its own direction (`dir="auto"`), so an Arabic title is cut from its other side.
- The start gives way first; only an end longer than the whole space is cut too. A value that fits shows whole, with no ellipsis and no Tooltip.
- Graphemes are never split: an emoji or a combining pair stays whole.
- Without layout (an email, a CSV, a `title`), `truncateMiddle(value, max)` cuts to a fixed length with the ellipsis in the middle.

## States

| State | Look |
|---|---|
| fits | The whole value, no ellipsis; no Tooltip, no tab stop |
| cut (`data-truncated`) | An ellipsis at the end of start; the Tooltip shows on hover after 400ms and at once on keyboard focus |
| focus | Inside a link, button or widget cell (grid cell, option, tab), that control's ring. On its own and cut, the root is a tab stop with the focus ring |

## Accessibility

- The whole value is the accessible name exactly once, from the hidden label. The visible start and end are `aria-hidden`: as flex items, a name computed from them would read a space at the cut.
- The Tooltip is `aria-hidden` and never linked with `aria-describedby`, so the value isn't read twice. It shows only while the value is cut, stays while the pointer is over it (WCAG 1.4.13), and hides on Escape or when focus leaves.
- Keyboard users reach it through the link or button it sits in; on its own and cut, the root gets `tabindex="0"`, which the controller takes away again when the value fits.
- Paths and titles come from visitors: they're always rendered as text, never as markup.
- The Tooltip keeps 4.5:1 in every theme (Tooltip's inverse surface); in forced colors it has a CanvasText edge.

## Do

- Use it for paths, URLs and titles in table cells, lists and headers where both ends carry meaning.
- Use `kind="text"` for titles, and keep `end` near a word or two.

## Don’t

- Don't use it for prose: wrap prose, or clamp it with Text's `clamp`.
- Don't put a `title` attribute on it too: the Tooltip already shows the value.
- Don't use it for values people must compare character by character, such as IDs; show those whole.
