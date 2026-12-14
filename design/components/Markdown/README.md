# Markdown

Renders Markdown with the shared prose styles; optional write and preview tabs with a formatting toolbar.

## Anatomy

Root `.apui-prose`. Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes` and slots. Parts: root, headings, paragraphs, lists, task list, blockquote, code, table, image; in write and split modes also toolbar, button, divider, editor, preview and split.

## Props

| Prop | Values | Default |
|---|---|---|
| `source` | string | — |
| `mode` | 'preview' \| 'write' \| 'split' | preview |
| `sanitize` | boolean | true |
| `toolbar` | false or a list of commands and `\|` | heading2, heading3 \| bold, italic \| bulletList, orderedList, taskList \| quote, code, link |
| `shortcuts` | object of command → shortcut or false | see below |

## Toolbar

In write and split modes a toolbar of ghost, neutral, small, icon-only buttons sits over the source (Tabs, then toolbar, then panels), in a muted-bordered row. A `toolbar` slot can render it elsewhere, such as docked above the on-screen keyboard on touch. Buttons don't take focus on tap, so the keyboard stays up and the source keeps its selection.

| Command | Inserts | Default shortcut |
|---|---|---|
| Heading 2, Heading 3 | `## `, `### ` on each line | ⌘/Ctrl+Alt+2, ⌘/Ctrl+Alt+3 |
| Bold, Italic | `**…**`, `_…_` | ⌘/Ctrl+B, ⌘/Ctrl+I |
| Bulleted list, Numbered list, Checklist | `- `, `1. `, `- [ ] ` on each line | ⌘/Ctrl+Shift+8, ⌘/Ctrl+Shift+7, ⌘/Ctrl+Shift+9 |
| Quote | `> ` on each line | ⌘/Ctrl+Shift+. |
| Code | `` `…` ``, or a fenced block across lines | ⌘/Ctrl+E |
| Link | `[…](url)`, URL selected | ⌘/Ctrl+K |
| Focus the toolbar | — | Alt+Shift+T (no function key, for iPad keyboards) |

Every command but Link toggles: run it again to take it off. Every shortcut can be remapped or turned off per instance. Defaults skip keys browsers and operating systems reserve (⌘⇧3 to ⌘⇧5, ⌘⇧C, ⌘H).

In split mode the source sets the row's height, the preview scrolls inside it, and the two scroll together both ways.

## Accessibility

- Headings keep their levels; tables keep header cells.
- Task-list checkboxes are real checkboxes.
- The toolbar is role=toolbar with roving focus: one tab stop, arrows inside, Escape back to the text.
- Each button has an accessible name, aria-keyshortcuts and a tooltip with its shortcut.

## Do

- Cap line length with measure.
- Remap or turn off a shortcut that clashes with a page-wide one, such as ⌘K for a command palette.

## Don’t

- Don’t render untrusted HTML.
