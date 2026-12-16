---
title: Helpers
menu_order: 40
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

Choices are `light`, `dark`, `high-contrast` and `system`, stored in `localStorage` under `apui-theme`. See [Themes](../theming/themes.md).

## Icons

Exported from `@artisanpack-ui/behavior/icons`:

| Helper | Does |
|---|---|
| `resolveIcon(name)` | An icon's SVG body from the registry |
| `iconSvg(name)` | The full `<svg>` for a name |
| `registerIcons(icons)` | Adds or replaces icons. Only plain SVG shapes are accepted |
| `registerDirectionalIcons(names)` | Marks icons that should mirror in right-to-left |

See [Icons](../foundations/icons.md).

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

## Live status

`attachLiveIndicator(root, { locale, strings, announce })` keeps a LiveIndicator current: it reads `data-state`, `data-updated-at` and `data-retry-in` from the root (and sees a re-render change them), writes the label's text, refreshes the time every second under a minute and every 30 seconds after, and sends each pause, failure and resume once to the page's Announcer as a bubbling `announce` event. `update({ state, updatedAt, retryIn })` writes the same attributes from script; `destroy()` stops it. Livewire gets it through the `apuiLiveIndicator` Alpine component; React and Vue use `useLiveIndicator(ref, options)`, which returns the state and the text.

| Helper | Does |
|---|---|
| `liveIndicatorLabel(state, options)` | The visible text: "Live · updated 3s ago", "Paused", "Live · paused while this tab is hidden", "Live · updating…", "Live · last updated 45s ago" |
| `liveIndicatorTime(updatedAt, options)` | How long ago, short (`Intl.RelativeTimeFormat`, narrow): "just now" under 2 seconds, then seconds, minutes, hours, days |
| `createLiveIndicatorAnnouncer()` | Decides what a change announces: `assume(state)`, then `update(state, { retryIn })` returns the message or `''` |
| `liveIndicatorTicks`, `liveIndicatorRefresh` | Whether the text shows a time, and how long until it changes |

`LIVE_INDICATOR_STRINGS` holds the text; pass `strings` to translate it, and to name the feed ("Realtime paused.").

## Report state

Exported from `@artisanpack-ui/behavior`. GlobalBar's state lives in the URL; these read, write and change it the same way in every stack.

| Helper | Does |
|---|---|
| `parseReportState(query, options)` | A `ReportState` from a query string or URL: `site`, `range` (`today`, `7d`, `28d`, `90d`, `month`, or `from`/`to`), `tz`, `cmp` (`off`, `previous`, `year`, or `cmp_from`/`cmp_to`), each `f=dimension:operator:value[,value…]`, each `view.*`, and every other parameter in `params`. With `dimensions`, filters the registry doesn't allow are dropped. A shared link is untrusted, so the parse is capped (see below) |
| `serializeReportState(state)` | The query string, without `?`, in a fixed order; each filter part is percent-encoded on its own |
| `pushReportState(state, options)` | One `history.pushState` per committed change (or `replace`), skipped when the URL already holds it |
| `resolveReportRange(range, today)` | The dates a range covers, both ends included |
| `reportToday(timeZone)` | Today's ISO date in a time zone |
| `comparisonRange(range, comparison)` | The comparison's dates: the previous period of the same length, the same dates last year, custom, or null (also when the period would start before the year 1000) |
| `addReportFilter`, `removeReportFilter`, `clearReportFilters` | New states with a filter added (replacing one on the same dimension and operator), removed or all cleared |
| `toggleReportFilter(state, dimension, value)` | Click-to-filter: the same value removes, another replaces, a new dimension adds; returns `{ state, reason, filter }` |
| `mergeReportDimensions(...lists)`, `groupReportDimensions(dimensions)` | The registered dimensions, first registration wins, grouped for Add filter |
| `describeReportFilter(filter, options)` | "Country is any of United States, Germany", and its three parts |
| `reportChangeAnnouncement(change, options)` | The one sentence a change is announced with |
| `truncateReportValue(value)` | A chip value cut at 24 characters, and whether it was |

`REPORT_STATE_STRINGS` holds the text; pass `strings` to translate it.

`parseReportState` reads a link someone else wrote, on the server too in React and Vue, so it keeps at most `REPORT_MAX_FILTERS` (20) filters, `REPORT_MAX_VALUES` (50) values a filter, and `REPORT_MAX_PARAMS` (50) `view.*` entries and other parameters, and drops any value longer than `REPORT_MAX_VALUE_LENGTH` (500) characters. Dates run from the year 1000 to 9999, and a custom range or comparison longer than `REPORT_MAX_RANGE_DAYS` (3660 days) falls back to the default.

The parser keeps only well-formed parts, but the server sees whatever a request sends. Validate `dimension` and `operator` against the registered dimensions and map dimensions to columns through the registry, authorize `site` against the user's sites, accept only known time zones, and cap the number of filters and values.

## Event log

Exported from `@artisanpack-ui/behavior`. EventLog runs on one store, so every stack batches, groups and pauses the same way.

| Helper | Does |
|---|---|
| `createEventLog(options)` | The store: `push(entries)`, `seed(entries)` (the first rows, as rendered: never grouped or counted toward the rate), `pause(reason)`, `resume(reason)` (`user`, `pointer` or `focus`), `showNew()`, `subscribe(listener)`, `getState()` (`rows`, `pending`, `paused`, `pausedBy`, `rate`, `grouping`), `setOptions()`, `destroy()`. Rows come in at most once per `interval` (1000 ms), newest first, capped at `cap` (50); over `groupAbove` (60) events a minute, repeats within `groupWindow` (10 s) group. Ids are taken once |
| `attachEventLog(root, options)` | The controller every stack uses: renders the rows into the shell as text, pauses while the pointer is over the list or the new-events button, wires the Pause and new-events buttons, takes `event-log-push` window events (`{ entries, id? }`) and fires `paused-change` |
| `eventLogRows(entries, options)` | The rows a log starts with, for a server or first render; the controller takes them over by `data-id` |
| `eventLogStatus(state, strings, locale)` | The line above the log: the rate, grouping, or why it's paused and how many wait |
| `eventLogPlural(strings, name, count, locale)` | A counted string in the locale's plural form (`rateOne`, `showNewFew`, …), else its base |
| `eventLogClock(time, locale, timeZone)` | A row's time, such as 1:46:05 PM |
| `eventLogSpan(row, strings, locale)` | A group's span, "last 10s" |

`EVENT_LOG_STRINGS` holds the text; pass `strings` to translate it. Event names and pages come from visitors: render every value as text. Send each event with the time the server received it, not the visitor's clock: events dated more than five minutes ahead (`EVENT_LOG_MAX_SKEW`) are dropped. Limit each push to a few hundred events; the store works through at most `cap × 20` of one push and only counts the rest.

## Timeline sessions

`groupTimelineSessions(sessions, { locale, timeZone })` turns a flat list of `{ id, start, end?, device: { key?, label, icon? }, badge?, linked?, meta?, events? }` into Timeline's `days`: days in the time zone and newest first, named in the locale; devices by their newest session; each session's time range from `formatRange`; events oldest first. Every value it returns is text.

## Middle truncation

Exported from `@artisanpack-ui/behavior`. TruncateMiddle renders a value as a start the CSS cuts and an end it keeps; these decide where the end begins, the same way in every stack and in Livewire's PHP port.

| Helper | Does |
|---|---|
| `truncateMiddleParts(value, { kind, end })` | `{ start, end }`, joined always the value. A path keeps its last segment with its slash when it fits in `end` (16) characters, else its last characters; `kind: 'text'` keeps the last words. A short value is all `start` |
| `truncateMiddle(value, max, { kind, end, ellipsis })` | `{ text, truncated }`: the value cut to `max` characters with the ellipsis in the middle, for places without layout (emails, CSV, a title) |
| `graphemes(value)` | The value's graphemes (`Intl.Segmenter`), so a cut never splits an emoji or a combining pair |
| `attachTruncateMiddle(root, options)` | The controller: `data-truncated`, `truncated-change`, the Tooltip on hover and keyboard focus, and a tab stop while cut outside a control |

## Conditions

Exported from `@artisanpack-ui/behavior`. ConditionBuilder's rows: `{ id, property, operator, value }` against a registry of `{ key, label, type, operators, operatorLabels, values, group, filterable, package }`.

| Helper | Does |
|---|---|
| `conditionProperties(...lists)` | The filterable properties with a valid key and a label, the first registration of a key winning |
| `conditionOperators(property)` | The operators it takes: its own, else by type (`CONDITION_OPERATORS`) |
| `conditionOperatorLabel(operator, property, strings)` | The operator's label |
| `conditionValueControl(property, strings)` | `{ control, inputType, dir, options }`: an Input (number, or url left to right), a Select, or a Combobox over 12 values |
| `createCondition`, `addCondition`, `removeCondition`, `updateCondition` | New rows within `min` and `max`; a changed property keeps its operator and value only when they still fit |
| `conditionMin(min, max)`, `padConditions(conditions, properties, { min, max })`, `repairConditions(input, properties, { min, max })` | `min` as a whole number from 0 to `max`; the rows padded with new ones up to it; a bound value with rows missing ids sanitized and padded (the same array when nothing changed) |
| `sanitizeConditions(input, properties, { max, maxLength })` | Untrusted input as rows: at most `max` rows, values as strings cut to `maxLength` (1000), safe unique ids, unknown properties and operators emptied (not dropped) |
| `validateConditions(conditions, properties, strings, { maxLength })` | Per-row messages keyed by id, in an object with no prototype; empty when every row is complete. A server rejects the request when it has any key |
| `describeCondition`, `conditionRowLabel`, `conditionRemoveLabel`, `conditionLimitText` | "Plan is Pro", "Condition 2", "Remove condition 2: Plan is Pro", "Up to 5 conditions." |
| `attachConditionBuilder(root, options)` | Moves focus after Add and after a removal, and announces both through the page's Announcer |

`CONDITION_STRINGS` and `TRUNCATE_MIDDLE_ELLIPSIS` hold the text; pass `strings` to translate it. Conditions come from a browser: validate property and operator against the registry on the server and map properties to columns through it, never using a key or a value as SQL.

## Locked fields

Exported from `@artisanpack-ui/behavior`. `lockedFieldReason({ source, file, strings })` splits LockedField's reason ("Fixed in {file} ({source}), so it can't be changed here.") into `{ kind: 'text' | 'code', text }` segments, following the translation's placeholder order; each stack renders text segments as text and code segments as `code` with `dir="ltr"`, never as HTML. Without a source it returns no segments. `lockedFieldReasonText` joins them into one string. `LOCKED_FIELD_STRINGS` holds the default text; pass `strings` to translate it.

## Settings pages

Exported from `@artisanpack-ui/behavior`. SettingsLayout's text: `settingsSaveBarState({ changes, errors, saving })` gives the save bar's state (`clean`, `dirty`, `invalid` or `saving`); `settingsSaveBarStatus` its line ("2 unsaved changes · 2 to fix", "Saving…"); `settingsErrorsTitle` the error summary's title; `settingsLeaveDescription({ changes, section })` the leave confirmation's line ("2 unsaved changes in What gets tracked."); `settingsChangeText({ label, summary })` one change ("Video tracking: off"); `settingsAnnouncement` what the page's Announcer reads when the bar appears. `changes` and `errors` are numbers or lists. Counts use the locale's digits and plural forms; `SETTINGS_LAYOUT_STRINGS` holds the text, and `strings` translates it, a plural name taking a category suffix (`changesFew`), or a translation holding every form separated by `|` (`zero|one|two|few|many|other` for Arabic).

`attachSettingsLayout(root, options)` reads the save bar's `data-state`, `data-changes` and `data-errors`, sets `data-dirty` on the root, announces the bar once when it appears, and while dirty holds links that leave the page and `livewire:navigate` for the leave confirmation; a reload or tab close gets only the browser's own prompt. Its `stay()`, `discardAndLeave()` and `saveAndLeave()` answer the confirmation; `onSave` saves and `navigate` goes. Alpine has `apuiSettingsLayout`, React and Vue `useSettingsLayout`.

## Email

Exported from `@artisanpack-ui/behavior`. `renderEmailHtml(document, options)` writes an email's HTML part: a table layout with inline styles in fixed colors from `@artisanpack-ui/tokens/email`, a `<style>` block that switches dark clients to the dark palette, a hidden preheader, headline numbers that wrap from four across to two at 360px, and a bulletproof button. `renderEmailText(document, options)` writes the plain-text part from the same document: headings in capitals, rows as bullets, changes in words ("up 12.4%"), each link's address on its own line, wrapped at 72 characters. A document is `{ lang, dir, subject, preheader, brand, title, subtitle, blocks, footer }` with `stats`, `summary`, `notice`, `rows`, `paragraph` and `button` blocks. Options: `theme` (`light` or `dark` inline), `palette` and `darkPalette` (hex overrides), `width` (320 to 800, default 600), `fragment` (the card alone, for previews), `lineLength` and `strings`. Every value is escaped, and only `http:`, `https:` and `mailto:` addresses are linked (`safeEmailHref`). `emailChangeText` words a change; `emailUnsubscribeHeaders(url, mailto)` returns `List-Unsubscribe` and, only for an `https:` address (not a `mailto:` alone), `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. `EMAIL_STRINGS` holds the words the renderer adds; pass `strings` to translate them.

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

## Translations

Exported from `@artisanpack-ui/behavior`. Every string the engine writes on its own (names, hints, announcements, errors) sits in an exported table such as `CHART_STRINGS` or `CONDITION_STRINGS`, and the components take replacements through their `labels` or `strings` option or a prop ending in `Label`. The package ships catalogues for nine languages as `@artisanpack-ui/behavior/lang/<locale>.json`: `en`, `es`, `fr`, `de`, `it`, `ja`, `pt_BR`, `zh_CN` and `ar`. Each is a Laravel JSON catalogue keyed by the English text.

`translateStrings(table, catalogue)` returns the table with every string looked up in a catalogue; `translateText(text, catalogue)` does one string. Spread your own overrides over a shipped catalogue and pass the result to the component:

```ts
import { CHART_STRINGS, translateStrings } from '@artisanpack-ui/behavior';
import es from '@artisanpack-ui/behavior/lang/es.json';

const strings = translateStrings(CHART_STRINGS, { ...es, Unusual: 'Atípico' });
// <Chart strings={strings} … />
```

Livewire translates the same English keys with `__()`, so the catalogues also work as your app's `lang/<locale>.json`. Placeholders keep each table's own syntax (`{count}`, or `:count` in the form editors), and a translation keeps the same ones.

Plural strings carry English's forms, such as `rate` and `rateOne`. A language with more forms, such as Arabic's few and many, passes them with the form's name added (`rateFew`, `rateMany`) through the component's option.
