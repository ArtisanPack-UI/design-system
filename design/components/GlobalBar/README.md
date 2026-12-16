# GlobalBar

A report's scope and filters in one card above the page header, the same on every report, embedded or standalone: row one sets the scope (site, date range, comparison, time zone, Copy link), row two narrows it (filter chips, Add filter, Clear all). Everything in it lives in the URL. While a report mode is on, a strip under the bar says so and offers the way back.

## Anatomy

Root `.apui-global-bar`: the bar and the mode strip, and a size container for the narrow layout. Each part carries `data-part`, scoped by `data-scope="global-bar"`, and each package also exposes it through `classes`.

| # | Part | Built from |
|---|---|---|
| 1 | site | Combobox trigger: one site, search, or All sites (ScopeSwitcher, #150, once it exists). Named "Site: acme.com" |
| 2 | range | DatePicker with presets; its trigger shows the preset and, in `triggerDates`, the dates it resolves to |
| 3 | comparison | Select: Off, Previous period, Same period last year, Custom… (each with its dates). Custom picks a comparison range on the calendar (#174) |
| – | extra | Extra scope controls from the `scope` slot |
| 4 | timeZone | Muted text with a clock icon: the site's zone, which every date in the report uses. `timeZoneText` stays LTR |
| 5 | copyLink | Ghost Button. Copies the URL holding the whole bar; reads "Copied" for 2 s. Without clipboard access, `linkPanel` opens with the URL selected |
| 6 | filter | A FilterChip (always active): `filterDimension`, `filterOperator`, `filterValue`; its clear button is named "Remove filter: Country is United States" |
| – | more | "+N more" chip (`moreTrigger`), opening a Popover whose `overflowList` holds every folded chip, still removable, and Clear all with the total |
| 7 | addFilter | Ghost Button, then DropdownMenu (dimensions by group) and Combobox (condition and values) |
| 8 | clearAll | Link Button. Only while a filter is active |
| – | sheetTrigger, sheet | The narrow layout: "Filters (2)" opens a bottom Drawer |
| – | mode, modeIcon, modeText, modeAction | The report mode strip (G63) |

## Props

| Prop | Values | Default |
|---|---|---|
| `value` | ReportState: site, range, timeZone, comparison, filters, view, params | — |
| `dimensions` | ReportDimension[]: key, label, group, operators, operatorLabels, type, values, package | — |
| `ranges` | today · 7d · 28d · 90d · month | all |
| `comparisons` | off · previous · year | all |
| `today` | ISO date in the report's time zone | `reportToday(value.timeZone)` |
| `locale` | BCP 47 | app locale / en-US |
| `timeZoneLabel` | string | — |
| `copyLink` | boolean | true |
| `mode` | { label, description, action, href, icon } | — |
| `label` | string | Report scope and filters |
| `strings` | object of built-in text | see the manifest |

Events: `value-change` ({ state, reason, filter }), `mode-exit`, `link-copy` ({ url, copied }, named apart from the native `copy` event), and the bubbling DOM `announce` ({ message, politeness }) for the page's Announcer.

## The URL

```
?site=acme-com&range=28d&tz=America%2FChicago&cmp=previous&f=country:is:US&f=device:is:mobile&view.trend=chart
```

| Parameter | Values | Set by |
|---|---|---|
| `site` | a site key, or `all` for the platform view | Site switcher |
| `range` | `today`, `7d`, `28d`, `90d`, `month`, or `from` and `to` | Date range |
| `tz` | the site's time zone, written out so a shared link never shifts dates | Time zone |
| `cmp` | `off`, `previous`, `year`, or `cmp_from` and `cmp_to` | Comparison |
| `f` | `dimension:operator:value[,value…]`, repeatable, order kept | Filters |
| `view.*` | a widget's own choice, such as chart or table | Each card |

`parseReportState` and `serializeReportState` (`@artisanpack-ui/behavior`) are the contract; Livewire ports them. Every committed change (a preset picked, a chip added or removed) pushes one history entry (`pushReportState`), so Back undoes the last change. Typing in a search field or moving through a calendar commits nothing.

## States

| State | Look |
|---|---|
| resting | Card: `--apui-surface-default`, `--apui-border-muted` edge, raised elevation; the filters row under a muted edge |
| no filters | Row two shows Filters and Add filter; Clear all is gone |
| folded (`more[data-count]`) | Chips past one row hide (`data-overflow` and `hidden`); "+N more" shows at the row's end. The link panel, the more chip and each overflow item are rendered with `hidden`, which the controller toggles, so headless mode hides the same things (D-012) |
| chip added (`filter[data-added]`) | A `--apui-color-primary-border` ring for 2 s; focus on the chip |
| copied (`copyLink[data-copied]`) | "Copied" in `--apui-color-success-text` for 2 s |
| link panel (`linkPanel[data-state=open]`) | An overlay panel under Copy link with the URL selected |
| mode | A strip under the card: `--apui-color-warning-soft` fill, `-soft-foreground` text, `-border` edge, icon, bold label, count, and the action at the end. No close button |
| narrow (bar under 40rem) | Row one keeps the pickers without their dates; the time zone, extra controls and filters row hide; Copy link shows only its icon (its name stays); "Filters (2)" opens the bottom Drawer |

## Content

- Triggers size to their label and the rows wrap; nothing truncates except chip values, which cut at 24 characters with the full value in a Tooltip (`truncateReportValue`). German is about 30% longer and wraps. The time zone moves to the next line before anything else does.
- Several values under one operator read "is any of United States, Germany".
- The mode's count uses the number formatter and a plural string.

## Accessibility

- The bar is a region named "Report scope and filters". The filters row is a group named "Filters, 2 active", so the count comes before the chips.
- The more chip is named "Show 3 more filters"; its Popover lists every folded chip, each removable.
- After a chip is removed, focus moves to the next chip, else the previous, else Add filter; after Clear all, to Add filter. A chip added from Add filter takes focus.
- Changes are announced once, politely, through the page's Announcer (G15): "Filter added: Country is any of United States, Germany. Report updating." The bar has no live region of its own.
- The mode strip has an icon and words, never colour alone, and no close button. It isn't a live region: when it appears or changes, its text is announced once through the page's Announcer.
- Text 4.5:1 and edges 3:1 on the card and the strip in every theme (checked by script). In forced colours the strip's edge is CanvasText and a new chip's ring is Highlight.
- RTL: the bar mirrors (site first at the inline start, Copy link at the end). Dates, domains, URLs and the time zone sit in isolated spans and stay left to right.

## Do

- Put it above the PageHeader on every report page, and keep its state in the URL.
- Register a package's dimensions once, with labels and groups, so Add filter lists them.
- Use the mode strip for a mode that changes every number on the page.

## Don't

- Don't trust the state on the server: check dimensions and operators against the registry and map them to columns through it, authorize the site, accept only known time zones, and cap the filters.
- Don't put page actions (Export, Share) in the bar: they belong in the PageHeader.
- Don't let a widget announce its own refresh: dispatch `announce`, or let the bar do it.
- Don't add a close button to the mode strip; the action is the way back.
