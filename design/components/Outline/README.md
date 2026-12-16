# Outline

An "On this page" outline for a long document: links to its sections, nested by heading level, with the section being read marked as the reader scrolls.

## Anatomy

Root `.apui-outline` (a `nav`). Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes`. Parts: title, trigger, icon, content, list, item, link.

## Props

| Prop | Values | Default |
|---|---|---|
| `items` | array — `{ id, label, level }` in reading order | — |
| `target` | selector, ref or element — The container whose headings to list | — |
| `minLevel` | 1–6 | 2 |
| `maxLevel` | 1–6 | 3 |
| `layout` | 'panel' \| 'collapsible' | panel |
| `open` | boolean — Collapsible only | false |
| `offset` | px — Space kept clear above a heading (a sticky header) | 0 |
| `idPrefix` | string — Put before the ids given to a target's headings, such as `user-content-` for content people write | '' |
| `title` | string | On this page |
| `hideTitle` | boolean — Panel only | false |

## Layouts

| Layout | Use | Look |
|---|---|---|
| panel | A sidebar beside the document, usually sticky | Title over a list hanging from a 1px rail |
| collapsible | Narrow widths, above the document | Bordered panel; the title is a button with a chevron, the list shows under it |

## States

| State | Look |
|---|---|
| link | Muted text, no indicator |
| link hover | Default text |
| current (`aria-current="location"`) | Primary text, medium weight, 2px primary indicator on the rail |
| focus | The focus ring |
| collapsible closed / open | Chevron down / turned 180°; the list hidden / shown |

Nested levels indent their links 12px per level; every indicator stays on the same rail.

## Accessibility

- A `nav` landmark named by its title (`aria-labelledby`), holding nested lists that mirror the heading levels.
- The current section is `aria-current="location"`, shown by the indicator, weight and color together. It isn't a live region: scrolling announces nothing.
- A jump scrolls smoothly, or instantly under reduced motion, then moves focus to the heading and puts its id in the URL.
- The collapsible trigger is a button with `aria-expanded` and `aria-controls`; the closed list leaves the tab order.
- Text keeps 4.5:1 and the indicator 3:1 in every theme. The rail and indicator sit on the start edge, so they mirror in RTL.

## Do

- List two levels (h2 and h3) for most documents; three at most.
- Set `offset` to the height of a sticky header, so the current section and jumps clear it.

## Don’t

- Don’t list the page's own title (the h1).
- Don’t use it for navigation between pages: that's Menu.
