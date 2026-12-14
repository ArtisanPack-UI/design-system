---
title: Helpers
menu_order: 4
---

# Helpers

Some components don't need a state machine, so the engine ships plain helpers that every stack calls the same way. You can use them in your own code too.

## Theme

Exported from `@artisanpack-ui/behavior`:

| Helper | Does |
|---|---|
| `applyTheme(choice)` | Sets `data-theme` on `<html>`, stores the choice and tells every ThemeToggle on the page |
| `resolveTheme(choice)` | The theme a choice shows: itself, or `light` or `dark` for `system` |
| `systemTheme()` | The operating system's theme |
| `watchTheme(callback)` | Calls back when the choice changes, in this tab or another, or when the OS scheme changes |
| `themeScript(options)` | The blocking `<head>` script that applies the stored theme before first paint |

Choices are `light`, `dark`, `high-contrast` and `system`, stored in `localStorage` under `apui-theme`. See [Themes](Theming-Themes).

## Icons

Exported from `@artisanpack-ui/behavior/icons`:

| Helper | Does |
|---|---|
| `resolveIcon(name)` | An icon's SVG body from the registry |
| `iconSvg(name)` | The full `<svg>` for a name |
| `registerIcons(icons)` | Adds or replaces icons. Only plain SVG shapes are accepted |
| `registerDirectionalIcons(names)` | Marks icons that should mirror in right-to-left |

See [Icons](Foundations-Icons).

## Content and data

These power the editors and data-display components. They're shared so that all three stacks render pixel for pixel the same; Livewire runs PHP ports of the same formulas on the server.

| Area | Used by |
|---|---|
| Rich text, code editing, signature drawing | RichTextEditor, CodeEditor, Signature |
| Sparkline geometry and text alternatives | Sparkline |
| Text diffs (line, side-by-side and word level) | Diff |
| Chart geometry, ticks and the shared tooltip | Chart |
| Calendar month, week, day and agenda models | Calendar |
| Markdown rendering, with safe links and images; the editing toolbar | Markdown |
| Code lines and highlights, keyboard symbols, clipboard | Code, Kbd, Clipboard |

The Markdown renderer escapes raw HTML by default and only allows safe link and image URLs, so it's safe for untrusted input.

## Markdown toolbar

Exported from `@artisanpack-ui/behavior`. Markdown's formatting toolbar runs on these in every stack, so the edits, the shortcuts and the focus order are the same. Livewire gets them through the `apuiMarkdown` Alpine component's `run()`, `editorKeydown()` and `toolbarKeydown()`.

| Helper | Does |
|---|---|
| `MARKDOWN_TOOLBAR` | The default toolbar: `heading2`, `heading3`, `\|`, `bold`, `italic`, `\|`, `bulletList`, `orderedList`, `taskList`, `\|`, `quote`, `code`, `link` |
| `MARKDOWN_TOOLBAR_COMMANDS` | Each command's icon name |
| `MARKDOWN_TOOLBAR_SHORTCUTS` | The default shortcuts, by command, plus `focusToolbar` |
| `resolveMarkdownToolbar(toolbar)` | The buttons to render: the default, none (`false`) or a list of commands and `\|` dividers |
| `resolveMarkdownShortcuts(shortcuts)` | The defaults with an instance's changes; `false`, `null` or `''` turns one off |
| `markdownShortcutAria(shortcut)` | The shortcut as `aria-keyshortcuts`: `Meta+B Control+B` for `mod+b` |
| `markdownShortcutKeys(shortcut, apple)` | The shortcut's keys for a tooltip: `['⌘', 'B']` or `['Ctrl', 'B']` |
| `matchesMarkdownShortcut(event, shortcut, apple)` | Whether a keydown is the shortcut. Modifiers match exactly, and AltGr never matches |
| `markdownShortcutAction(event, shortcuts, apple)` | The command (or `focusToolbar`) a keydown asks for |
| `markdownEdit(value, start, end, command, options)` | The edit a command makes to some text and its selection, as `{ from, to, text, selectionStart, selectionEnd }` |
| `applyMarkdownEditToText(value, edit)` | The text with an edit applied |
| `applyMarkdownEdit(textarea, edit)` | Applies an edit to a Textarea as typing would: it joins the undo history and fires `input` |
| `runMarkdownCommand(textarea, command, options)` | Runs a command on a Textarea's selection, unless it's disabled or read-only |
| `focusMarkdownToolbar(toolbar)` | Moves focus to the toolbar's tab stop |
| `markdownEditorKeydown(event, textarea, toolbar, options)` | The source Textarea's keydown: runs shortcuts and stops them going further |
| `markdownToolbarKeydown(event, toolbar, textarea, options)` | The toolbar's keydown: roving focus, Escape back to the text, and shortcuts |
| `syncMarkdownScroll(source, target)` | Scrolls `target` to the same proportion as `source` |
| `linkMarkdownScroll(source, preview)` | Scrolls split mode's source and preview together, both ways; returns a function that stops it, whose `sync()` levels the preview with the source after an edit |

`options` takes `linkUrl`, the placeholder URL a new link gets (translate it), and for the keydown handlers `shortcuts` (from `resolveMarkdownShortcuts`) and `apple`.

Shortcuts are spelled like Spotlight's: modifiers and a key joined with `+`, where `mod` is ⌘ on Apple platforms and Ctrl elsewhere. The defaults avoid keys browsers and operating systems reserve. While the source has focus, `mod+k` inserts a link and doesn't reach a page-wide ⌘K; to keep ⌘K global, set `link` to `false` or another key.
