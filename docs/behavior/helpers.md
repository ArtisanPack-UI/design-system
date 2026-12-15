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
| Number formatting, deltas and small-sample shares | Stat, KpiCard, Chart, Table |
| Calendar month, week, day and agenda models | Calendar |
| Markdown rendering, with safe links and images; the editing toolbar | Markdown |
| Code lines and highlights, keyboard symbols, clipboard | Code, Kbd, Clipboard |

The Markdown renderer escapes raw HTML by default and only allows safe link and image URLs, so it's safe for untrusted input.

## Numbers

Exported from `@artisanpack-ui/behavior`. Every report widget prints numbers through one formatter, so a KPI, its tooltip and its table cell read the same, in the reader's locale. Livewire UI Components ships the same functions in PHP.

| Helper | Does |
|---|---|
| `formatNumber(value, options)` | A value as a `count`, `percent`, `points`, `duration` or `currency` (`style`) |
| `formatDelta(current, previous, options)` | A change: `{ text, trend, sentiment, state }` for Stat's delta |
| `formatShare(part, base, options)` | A share: a percentage from a base of 100, otherwise counts (`1 of 2`), with `hideChange` and `countsOnly` |
| `sampleSize(base)` | `full` from 100, `small` under it, `tiny` under 10 |
| `NUMBER_STRINGS` | The built-in strings, to translate through `strings` |

`formatNumber` options:

| Option | Does |
|---|---|
| `style` | `count` (the default), `percent` (a ratio: `0.413` is 41.3%), `points` (a change in a rate), `duration` (seconds) or `currency` |
| `notation` | `auto` (the default) is compact from 100,000 up: `1.2M`, `482K`. `compact` and `standard` force one or the other |
| `locale` | A BCP 47 locale. German prints `1,2 Mio.` and `41,3 %` |
| `digits` | Decimals. Percentages default to one under 10% and none from 10% up; pass `1` for KPIs |
| `currency` | An ISO 4217 code, for `currency` |
| `strings` | `new`, `missing`, `points` (`{value} pp`), `lessThan` (`<{value}`) and `share` (`{part} of {base}`) |

```js
formatNumber(1240000);                              // 1.2M
formatNumber(18240, { locale: 'de' });              // 18.240
formatNumber(0.413, { style: 'percent', digits: 1 }); // 41.3%
formatNumber(0.0004, { style: 'percent' });         // <0.1%
formatNumber(161, { style: 'duration' });           // 2m 41s
formatNumber(null);                                 // —
```

A missing or non-finite value is always the missing mark, never `NaN` or `Infinity`.

`formatDelta` gives the change without a sign, since the arrow carries it, and keeps direction and sentiment apart: pass `goodWhen: 'down'` for metrics where less is better. `kind: 'points'` compares two ratios in percentage points. A percent change from 0 to a nonzero value gives `New` (0 to 0 is a flat `0%`, and a `points` change from 0 is a plain value); a missing value gives `—`; a change under 0.05% is `flat` at `0%`.

```js
formatDelta(0.413, 0.439, { kind: 'points', goodWhen: 'down' });
// { text: '2.6 pp', trend: 'down', sentiment: 'positive', state: 'value' }
formatDelta(312, 0); // { text: 'New', trend: null, sentiment: 'neutral', state: 'new' }
```

Under a base of 100, `formatShare` writes counts so `1 of 2` never reads as 50%, and sets `hideChange`; under 10 it sets `countsOnly`, so the widget shows counts for rates and drops its trend chart.

## Live values

`attachStatLive(root)` runs a Stat's or KpiCard's `live` value: the box keeps the width of its widest value, and a new value crossfades over the old one in 150 ms, instantly under reduced motion. It adds no live region. React and Vue call it in an effect; Livewire gets it through the `apuiStat` Alpine component. It returns a function that detaches it.

## Report state

Exported from `@artisanpack-ui/behavior`. GlobalBar's state lives in the URL (D-074); these read, write and change it the same way in every stack.

| Helper | Does |
|---|---|
| `parseReportState(query, options)` | A `ReportState` from a query string or URL: `site`, `range` (`today`, `7d`, `28d`, `90d`, `month`, or `from`/`to`), `tz`, `cmp` (`off`, `previous`, `year`, or `cmp_from`/`cmp_to`), each `f=dimension:operator:value[,value…]`, each `view.*`, and every other parameter in `params`. With `dimensions`, filters the registry doesn't allow are dropped |
| `serializeReportState(state)` | The query string, without `?`, in a fixed order; each filter part is percent-encoded on its own |
| `pushReportState(state, options)` | One `history.pushState` per committed change (or `replace`), skipped when the URL already holds it |
| `resolveReportRange(range, today)` | The dates a range covers, both ends included |
| `reportToday(timeZone)` | Today's ISO date in a time zone |
| `comparisonRange(range, comparison)` | The comparison's dates: the previous period of the same length, the same dates last year, custom, or null |
| `addReportFilter`, `removeReportFilter`, `clearReportFilters` | New states with a filter added (replacing one on the same dimension and operator), removed or all cleared |
| `toggleReportFilter(state, dimension, value)` | Click-to-filter: the same value removes, another replaces, a new dimension adds; returns `{ state, reason, filter }` |
| `mergeReportDimensions(...lists)`, `groupReportDimensions(dimensions)` | The registered dimensions, first registration wins, grouped for Add filter |
| `describeReportFilter(filter, options)` | "Country is any of United States, Germany", and its three parts |
| `reportChangeAnnouncement(change, options)` | The one sentence a change is announced with |
| `truncateReportValue(value)` | A chip value cut at 24 characters, and whether it was |

`REPORT_STATE_STRINGS` holds the text; pass `strings` to translate it.

The parser keeps only well-formed parts, but the server sees whatever a request sends. Validate `dimension` and `operator` against the registered dimensions and map dimensions to columns through the registry, authorize `site` against the user's sites, accept only known time zones, and cap the number of filters and values.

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
