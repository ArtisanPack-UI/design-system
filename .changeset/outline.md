---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add Outline, an "On this page" outline for long documents (#155, D-060).

- Built from `items` (`{ id, label, level }`) or from the headings of a `target` container, between `minLevel` (2) and `maxLevel` (3), nested by level. Headings without an id get one from their text, unique in the document and optionally prefixed (`idPrefix`, for content people write); a target list is built again when its content changes, so it works with the Markdown component's output in every stack.
- The section being read is `aria-current="location"`, from the scroll position of the window or of a scrolling pane, with `offset` for a sticky header (or the headings' own `scroll-margin-top`). Headings hidden by CSS aren't listed. The last section is current at the end of the document.
- A click on a link to a heading jumps to it: smoothly, or instantly under reduced motion, with the id in the URL and focus on the heading. Modified clicks keep the browser's meaning.
- Layouts: `panel` for a sidebar, and `collapsible` for narrow widths (`open`, `open-change`), which closes after a jump.
- `behavior`: `outlineFromHeadings`, `outlineItems`, `outlineTree`, `createOutlineSpy`, `outlineJump` and the other helpers in `widgets/outline`, the `apuiOutline` Alpine component and `useOutline` for React and Vue.
- `css`: `.apui-outline`, panel and collapsible.
- `manifest`: the Outline manifest and examples; `testing`: its fixture.
