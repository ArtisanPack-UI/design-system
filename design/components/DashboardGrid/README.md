# DashboardGrid

A dashboard people arrange themselves: widgets on a grid, moved and resized with the mouse, touch or the keyboard, snapping to named sizes. The layout is stored once, for the widest grid, and saved by the app. Each widget is a DashboardWidget frame.

## Anatomy

Root `.apui-dashboard-grid`: the container whose width picks the column count. Parts: grid (the CSS grid, a list) and preview (the dashed outline where a dragged widget will land). Each widget is `.apui-dashboard-widget` with parts header (grip, titleGroup holding title and description, sizeChip, actions, remove), body, state (loading, empty or error), footer and resize (the corner handle). The grip, size chip, remove button and resize handle show only in edit mode.

## Grid

| Custom property | Default | What it sets |
|---|---|---|
| `--apui-dashboard-columns` | 12 | Columns at 64rem and wider; the stored layout uses this many |
| `--apui-dashboard-columns-md` | 6 | Columns under 64rem, at most `--apui-dashboard-columns` |
| `--apui-dashboard-columns-sm` | 1 | Columns under 36rem, at most `--apui-dashboard-columns` |
| `--apui-dashboard-row` | 4rem × density | A row's height |
| `--apui-dashboard-gap` | `--apui-panel-gap` | The gap between cells; follows density |

The widths are the grid's own (a container query), not the window's, so a dashboard in a sidebar layout narrows correctly.

## Sizes

Widgets snap to sizes the app defines, smallest first. The defaults are S 3×2, M 4×4, L 6×4 and XL 12×4 (columns × rows). Each widget lists the sizes it supports; Shift and the arrow keys step through them, the resize handle snaps to the nearest, and the size chip shows the current one ("Medium"). The size chip is a button: clicking it steps to the next size, wrapping to the smallest.

## One stored layout

The app stores `{ id, x, y, w, h, size }` per widget, for the widest grid, `x` from the inline start. A grid under 64rem places the widgets in reading order, even when it has as many columns as the widest, (by row, then column), each as wide as the grid allows, the way CSS Grid's row auto-flow does, so a server render lands on the same cells. A move in a narrow grid changes the order: the widgets before it keep their wide cells, and the rest are placed after them in the new order. A move in the widest grid keeps the moved widget where it lands and pushes anything under it down; nothing ever moves up or sideways on its own.

## States

| State | Look |
|---|---|
| resting | A raised card, `--apui-border-muted` edge |
| editing (`data-editing` on the root) | `--apui-border-default` edges, the edit tools, a grab cursor on headers; widget content is inert |
| held (`data-grabbed`) | A 2px primary outline off the edge and an overlay elevation; from the keyboard the grip is pressed (`aria-pressed`, primary soft fill) |
| dragged (`data-dragging`) | Lifts (scale 1.02, overlay elevation) and follows the pointer; the preview shows the target cells and the other widgets glide out of the way |
| resizing (`data-resizing`) | The size chip turns primary soft and shows the size it will snap to |
| loading (`data-loading`, `aria-busy`) | The state part in the body, muted |
| empty | The state part: the empty text or content |
| error | The state part in `--apui-color-error-text`, with the message |

## Accessibility

- The grid is a list named by `label` ("Dashboard"); each widget a listitem named by its title. Widgets render in reading order, so the tab order follows the screen in every grid width.
- Everything works without dragging. The grip is a button, "Move Revenue", described by the instructions. Space or Enter picks up and drops; the arrow keys move one cell (one place in a narrow grid); Shift and the arrow keys step through the sizes; Escape cancels; Delete removes a removable widget (one that shows its remove button). ArrowLeft and ArrowRight follow the text direction.
- Everything works with single clicks or taps too (WCAG 2.5.7), so touch screen readers can move and resize widgets: clicking the grip picks the widget up and a second click drops it, a click on the grid puts a held widget there, and clicking the size chip ("Change size of Revenue, now Medium") steps its size.
- Every step is announced through the page's Announcer (D-073), or the drag-and-drop engine's polite live region when the page has none: "Revenue picked up, row 1, column 1.", "Revenue, row 2, column 1.", "Revenue, Large, 6 by 4.", "Revenue dropped, row 2, column 1.", "Revenue can't go further.", "Revenue is back where it was.", "Revenue removed." A narrow grid says "position 3 of 8".
- Focus stays on the grip of the widget that moved, and moves to the next widget's grip after a removal.
- Touch: a long-press picks a widget up, so a swipe still scrolls; the page auto-scrolls near its edges while dragging.
- The grip, remove button and resize handle are at least 24px, 44px in comfortable density.
- Reduced motion: the held widget doesn't lift or follow the pointer, and pushed widgets don't glide. The preview still shows where it will land.
- A held widget is marked by its edge and its pressed grip, never by color alone. In forced colors both are Highlight, and so is the preview.

## Do

- Let people turn editing on and off with a clear button ("Edit dashboard", "Done"), and save the layout on every change.
- Define sizes that suit the content: KPI tiles small, charts wide. List only the sizes each widget can show well.
- Give every widget a short, unique title: it names its grip and every announcement.

## Don’t

- Don't make widgets interactive while editing: the body is inert so a drag never clicks a chart.
- Don't store a layout per breakpoint: store the widest one and let narrower grids work it out.
- Don't hide the edit tools with CSS only: render them only in edit mode, so they aren't in the tab order otherwise.
