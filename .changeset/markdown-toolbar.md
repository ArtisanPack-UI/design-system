---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/codemods': patch
---

Add an editing toolbar to Markdown's write and split modes (#157, D-058).

- Commands: headings 2 and 3, bold, italic, bulleted and numbered lists, a checklist, quote, code and link. Each runs on the selection through the browser's text insertion, so Undo works, and every command but Link toggles.
- The toolbar is one tab stop with arrow keys inside, Escape returns to the text, and Alt+Shift+T moves to it with no function key.
- Every shortcut can be remapped or turned off per instance (`shortcuts`), and `toolbar` chooses the buttons. The defaults avoid keys browsers reserve.
- In split mode the source and the preview scroll together, both ways.
- A scoped `toolbar` slot places the toolbar, so a touch layout can dock it above the on-screen keyboard.
- `behavior`: `markdownEdit`, `runMarkdownCommand`, the shortcut helpers, `markdownEditorKeydown`, `markdownToolbarKeydown` and `linkMarkdownScroll`, plus `run()`, `editorKeydown()` and `toolbarKeydown()` on `apuiMarkdown`, and the `list-checks` icon.
