# @artisanpack-ui/manifest

## 1.1.0

### Minor Changes

- [#189](https://github.com/ArtisanPack-UI/design-system/pull/189) [`1893273`](https://github.com/ArtisanPack-UI/design-system/commit/189327381140035131d54ed3585b58142d49034e) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the next analytics report widgets: a histogram threshold, chart patterns, direct labels and click to filter, GeoMap, a number formatter, and Stat sentiment and live values ([#169](https://github.com/ArtisanPack-UI/design-system/issues/169) to [#173](https://github.com/ArtisanPack-UI/design-system/issues/173), D-067 to D-071).
  
  - tokens: `--apui-chart-pattern`, the surface's tone, for series patterns, in light, dark and high contrast.
  - behavior: `chartGeometry` gains `patterns` (series 2 to 6 of bars, areas and slices, in the palette order), `directLabels`, `dimension` and `selected` (bars, slices and horizontal rows become buttons with one tab stop), and a bar chart's `threshold` and `band`. Each adds fields only when used, so existing charts and the shared vectors are unchanged. The chart controller moves an interactive chart's tab stop with the arrows, Home and End, and dispatches `mark-select`. `geoMapGeometry`, `GEO_WORLD_TILES`, `GEO_US_TILES` and `attachGeoMap` (Alpine `apuiGeoMap`) draw GeoMap. `formatNumber`, `formatDelta` and `formatShare` format counts, percentages, points, durations, currency, deltas and small samples in the reader's locale, with shared vectors for the PHP port. `attachStatLive` (Alpine `apuiStat`) crossfades a live Stat value without shifting its row.
  - css: Chart patterns, direct labels, pressed marks, the threshold and band; `.apui-geo-map`; Stat's `data-sentiment`, New and missing deltas, and live values.
  - manifest and testing: Chart's new props, parts and `mark-select`; Stat's and KpiCard's `sentiment`, `deltaState`, `live` and their labels; the GeoMap manifest with examples; the generated PHP and fixtures.

- [#187](https://github.com/ArtisanPack-UI/design-system/pull/187) [`653a12d`](https://github.com/ArtisanPack-UI/design-system/commit/653a12d741e367c4ab8d28b7d596cb79728b85c7) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the analytics chart set: a comparison series, annotations and unusual days, horizontal bars, the heatmap and FunnelChart ([#164](https://github.com/ArtisanPack-UI/design-system/issues/164) to [#168](https://github.com/ArtisanPack-UI/design-system/issues/168), D-064 to D-066).
  
  - tokens: `--apui-chart-comparison`, `--apui-chart-other`, `--apui-chart-hatch`, a five-step sequential ramp (`--apui-chart-sequential-1…5`) and a five-step diverging ramp (`--apui-chart-diverging-1…5`), in light, dark and high contrast. The greys, the hatch and the strong end of each ramp are contrast pairs at 3:1 on every surface.
  - behavior: `chartGeometry` draws a series marked `comparison: true` dashed, lined up by day offset, with tooltip rows and a Change row (`chartChange`); `annotations` (numbered markers, ranges, clusters), `gaps`, a `processing` tail, `anomalies` over an `expected` range; `orientation: 'horizontal'` rows with `limit` and `other`; and `type: 'heatmap'`. It only adds fields when they're used, so existing charts and the shared vectors are unchanged. The chart controller renders tooltip rows, makes markers buttons that dispatch `annotation-select` and `anomaly-select`, and moves a heatmap's one tab stop with the arrow keys. `funnelGeometry` draws FunnelChart's stepped bars, step rows and small multiples. `CHART_STRINGS` and `FUNNEL_CHART_STRINGS` translate both.
  - css: the new Chart parts (comparison, hatching, markers, rows that mirror in RTL, heatmap cells and scale) and `.apui-funnel-chart`.
  - manifest and testing: Chart's new props, parts and events, the FunnelChart manifest with examples, the generated PHP and fixtures. A manifest prop or part can name the props it needs (`fixture`), and both parity checks render with them.

- [#193](https://github.com/ArtisanPack-UI/design-system/pull/193) [`3e14220`](https://github.com/ArtisanPack-UI/design-system/commit/3e142202b7ae635b6c099008c37da337a1e02ed4) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Chart thins the x-axis labels on long category axes ([#188](https://github.com/ArtisanPack-UI/design-system/issues/188), D-087). `chartGeometry` keeps every nth label once they would overlap, always with the first and last, skipping a kept label that's too close to the last. The new `labelEvery` option sets n (7 for weekly labels on a daily axis). Marks, tooltips and the table keep every category; without `labelEvery`, charts whose labels fit are unchanged. Adds `chartLabelSpacing`, `CHART_LABEL_CHAR_WIDTH` and `CHART_LABEL_GAP`, `labelEvery` in the Chart manifest, and long-axis shared vectors for Livewire's port.

- [#193](https://github.com/ArtisanPack-UI/design-system/pull/193) [`3e14220`](https://github.com/ArtisanPack-UI/design-system/commit/3e142202b7ae635b6c099008c37da337a1e02ed4) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Combobox gets a read-only state ([#120](https://github.com/ArtisanPack-UI/design-system/issues/120)). The manifest adds `readonly`: the value shows, but it can't be typed in, chosen, removed or cleared, and unlike `disabled` it stays focusable and is submitted. The combobox widget hides the clear button while read-only in every stack, the CSS makes the chevron inert, and the Livewire upgrade guide notes that 2.x `readonly` on `choices`, `choices-offline` and `tags` now carries over.

- [#186](https://github.com/ArtisanPack-UI/design-system/pull/186) [`5095819`](https://github.com/ArtisanPack-UI/design-system/commit/50958198e060b7dc007f8ef5fbaa59d6f9fea61b) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add DashboardGrid and DashboardWidget, a dashboard people arrange themselves ([#153](https://github.com/ArtisanPack-UI/design-system/issues/153), D-063).
  
  - One layout is stored for the widest grid (`{ id, x, y, w, h, size }`); narrower grids, picked by the grid's own width, show the widgets in reading order, and a move there is packed back into the wide layout. Collisions only push widgets down.
  - Widgets snap to named sizes (default S 3×2, M 4×4, L 6×4, XL 12×4), each widget listing the ones it supports, and a size chip shows the current one in edit mode.
  - Mouse, touch (long-press, edge auto-scroll) and keyboard (Space or Enter, the arrows, Shift and the arrows, Escape, Delete) all move and resize, with a snapping preview and every step announced through the shared live region. Reduced motion drops the lift and the gliding pushes.
  - behavior: the layout rules (`dashboardProject`, `dashboardPackBack`, `dashboardPlace`, …), the `createDashboardGrid` controller, `apuiDashboardGrid` for Alpine and Livewire, and `useDashboardGrid` for React and Vue.
  - css: `.apui-dashboard-grid` and `.apui-dashboard-widget`, sized by `--apui-dashboard-columns`, `--apui-dashboard-row` and `--apui-dashboard-gap`.
  - manifest and testing: both manifests with examples, the generated PHP and fixtures.

- [#163](https://github.com/ArtisanPack-UI/design-system/pull/163) [`5e1a930`](https://github.com/ArtisanPack-UI/design-system/commit/5e1a930f90b55beaf456e26758aafb0584e46cfb) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add FilterChip, a compact pill for filter bars over tables, boards and lists ([#154](https://github.com/ArtisanPack-UI/design-system/issues/154), D-061).
  
  - Names a filter and shows its value ("Label: Bug, Docs +2"); the values past `maxValues` (2) are counted, and read as "and 2 more". Active whenever there's a value, or as `active` says.
  - Opens a Popover panel, labelled by the chip's label, holding the control that sets the filter (CheckboxGroup, RadioGroup, Combobox). The trigger has `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`.
  - An active chip has a clear button beside the trigger, named "Clear Label filter"; clearing moves focus back to the trigger. `clearable` turns it off.
  - md (36px) and sm (28px), and at least 44px in comfortable density. On glass a resting chip has an opaque fill, so its text and edge hold over any picture.
  - `behavior`: `filterChipSummary`, `filterChipClearLabel` and the other helpers in `widgets/filter-chip`, the `apuiFilterChip` Alpine component and `useFilterChip` for React and Vue.
  - `css`: `.apui-filter-chip`.
  - `manifest`: the FilterChip manifest and examples, and the Badge guidance points to it; `testing`: its fixture.

- [#194](https://github.com/ArtisanPack-UI/design-system/pull/194) [`5927d60`](https://github.com/ArtisanPack-UI/design-system/commit/5927d60b70d4a05fd4a6ee6dfd53183e2880e863) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Glass levels, a scrim and photo-safe swaps as tokens, so glass over any photo passes WCAG AA by default ([#145](https://github.com/ArtisanPack-UI/design-system/issues/145), D-089).
  
  - `tokens`: `--apui-surface-glass-subtle`, `--apui-surface-glass-strong`, `--apui-surface-glass-blur-lg` (32px), `--apui-surface-glass-inset` and `--apui-backdrop-scrim`, in light, dark and high contrast (opaque levels and no scrim). The glass swaps: `--apui-border-default-glass`, `--apui-color-{c}-text-glass`, `--apui-color-{accent,success,warning,error,info}-text-glass-subtle` `--apui-chart-{1–6}-glass`, `--apui-chart-other-glass` and `--apui-chart-hatch-glass`. Harbor, Ledger and Forest follow. The contrast check now measures every level over white, black, yellow, cyan, red and green spots under the scrim.
  - `css`: `data-surface` takes `glass-subtle` and `glass-strong` on Card, Dialog, Drawer, DropdownMenu, Navbar, Alert, Table and Toast; `glass-strong` blurs harder. Inside any level the glass rule swaps in muted text, control edges, wells (the inset instead of the sunken surface), role text, stepped-up status and accent text on the subtle level, chart series, the Other bar and hatching. A glass inverse Toast keeps the glass text.
  - `css`: Tailwind's `bg-backdrop-scrim`.
  - `behavior`: Toast's `surface` type takes the glass levels.
  - `manifest`: the `surface` prop of those components and UserMenu accepts the two new levels in Livewire, React and Vue; `testing`: their fixtures.

- [#160](https://github.com/ArtisanPack-UI/design-system/pull/160) [`c010dfd`](https://github.com/ArtisanPack-UI/design-system/commit/c010dfd6d022a7e1442dfab963d4ad24500f4bc6) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add an editing toolbar to Markdown's write and split modes ([#157](https://github.com/ArtisanPack-UI/design-system/issues/157), D-058).
  
  - Commands: headings 2 and 3, bold, italic, bulleted and numbered lists, a checklist, quote, code and link. Each runs on the selection through the browser's text insertion, so Undo works, and every command but Link toggles.
  - The toolbar is one tab stop with arrow keys inside, Escape returns to the text, and Alt+Shift+T moves to it with no function key.
  - Every shortcut can be remapped or turned off per instance (`shortcuts`), and `toolbar` chooses the buttons. The defaults avoid keys browsers reserve.
  - In split mode the source and the preview scroll together, both ways.
  - A scoped `toolbar` slot places the toolbar, so a touch layout can dock it above the on-screen keyboard.
  - `behavior`: `markdownEdit`, `runMarkdownCommand`, the shortcut helpers, `markdownEditorKeydown`, `markdownToolbarKeydown` and `linkMarkdownScroll`, plus `run()`, `editorKeydown()` and `toolbarKeydown()` on `apuiMarkdown`, and the `list-checks` icon.

- [#193](https://github.com/ArtisanPack-UI/design-system/pull/193) [`3e14220`](https://github.com/ArtisanPack-UI/design-system/commit/3e142202b7ae635b6c099008c37da337a1e02ed4) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Navigation sizes are tokens ([#147](https://github.com/ArtisanPack-UI/design-system/issues/147), D-088). `--apui-nav-item-height` follows density (28px compact, 36px default, 44px comfortable, the touch size for top-level items) and `--apui-nav-group-height` sizes sub-menu items (28px, 28px, 40px). Menu reads both. `--apui-sidebar-width-collapsed` (64px) is now a real token, which AppShell and ReportShell read without a fallback.

- [#162](https://github.com/ArtisanPack-UI/design-system/pull/162) [`c816f1d`](https://github.com/ArtisanPack-UI/design-system/commit/c816f1dcda4883d96eab7ce7791483084fbf301f) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add Outline, an "On this page" outline for long documents ([#155](https://github.com/ArtisanPack-UI/design-system/issues/155), D-060).
  
  - Built from `items` (`{ id, label, level }`) or from the headings of a `target` container, between `minLevel` (2) and `maxLevel` (3), nested by level. Headings without an id get one from their text, unique in the document and optionally prefixed (`idPrefix`, for content people write); a target list is built again when its content changes, so it works with the Markdown component's output in every stack.
  - The section being read is `aria-current="location"`, from the scroll position of the window or of a scrolling pane, with `offset` for a sticky header (or the headings' own `scroll-margin-top`). Headings hidden by CSS aren't listed. The last section is current at the end of the document.
  - A click on a link to a heading jumps to it: smoothly, or instantly under reduced motion, with the id in the URL and focus on the heading. Modified clicks keep the browser's meaning.
  - Layouts: `panel` for a sidebar, and `collapsible` for narrow widths (`open`, `open-change`), which closes after a jump.
  - `behavior`: `outlineFromHeadings`, `outlineItems`, `outlineTree`, `createOutlineSpy`, `outlineJump` and the other helpers in `widgets/outline`, the `apuiOutline` Alpine component and `useOutline` for React and Vue.
  - `css`: `.apui-outline`, panel and collapsible.
  - `manifest`: the Outline manifest and examples; `testing`: its fixture.

- [#159](https://github.com/ArtisanPack-UI/design-system/pull/159) [`eb3c766`](https://github.com/ArtisanPack-UI/design-system/commit/eb3c7669bde2f28325e10494dff4cc9283411be7) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add a `media` part to PageHeader: an avatar, logo or icon tile before the title for pages about one thing, such as a customer, product, order or project.

- [#191](https://github.com/ArtisanPack-UI/design-system/pull/191) [`d8b6923`](https://github.com/ArtisanPack-UI/design-system/commit/d8b6923c1328e63bbb24b438f59924d48ba336d1) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the next analytics report parts: LiveIndicator, EventLog and Timeline's grouped sessions, RestrictedValue and LockedField, TruncateMiddle and ConditionBuilder ([#179](https://github.com/ArtisanPack-UI/design-system/issues/179) to [#183](https://github.com/ArtisanPack-UI/design-system/issues/183), D-078 to D-084).
  
  - behavior:
    - LiveIndicator: `attachLiveIndicator` (Alpine `apuiLiveIndicator`, React and Vue `useLiveIndicator`) keeps a live view's status text and its short relative time current and sends each pause, failure and resume once to the page's Announcer through the bubbling `announce` event; helpers `liveIndicatorLabel`, `liveIndicatorTime`, `createLiveIndicatorAnnouncer`, `liveIndicatorTicks` and `LIVE_INDICATOR_STRINGS`.
    - EventLog: `createEventLog`, `attachEventLog` (Alpine `apuiEventLog`, React and Vue `useEventLog`), `eventLogRows` and the text helpers (`eventLogStatus`, `eventLogPlural`, `eventLogClock`, `eventLogSpan`, `EVENT_LOG_STRINGS`): a capped, newest-first live log with inserts batched at most once a second, repeats grouped over 60 events a minute, pausing on hover or with the Pause button behind "N new events · Show", ids taken once (never twice while shown or waiting), `seed()` for first rows that are never grouped or counted toward the rate, events dated more than five minutes ahead dropped (`EVENT_LOG_MAX_SKEW`), floods worked through cheaply, and `paused-change`. Never a live region.
    - `groupTimelineSessions` groups one person's sessions by day, then device, in the locale and time zone, for Timeline's `days`.
    - `lockedFieldReason`, `lockedFieldReasonText` and `LOCKED_FIELD_STRINGS` (`data/locked-field`): LockedField's reason as text and code segments, in the translation's order.
    - TruncateMiddle: `truncateMiddleParts`, `truncateMiddle` and `graphemes` in `data/truncate-middle`; `attachTruncateMiddle` (Alpine `apuiTruncateMiddle`, React and Vue `useTruncateMiddle`) marks a cut value with `data-truncated`, dispatches `truncated-change`, shows the whole value in an aria-hidden Tooltip on hover and keyboard focus, and adds a tab stop only while cut outside a control.
    - ConditionBuilder: `data/conditions` (`conditionProperties`, `conditionOperators`, `conditionValueControl`, `createCondition`, `addCondition`, `removeCondition`, `updateCondition`, `sanitizeConditions`, `validateConditions`, `describeCondition`, the labels and `CONDITION_STRINGS`; `sanitizeConditions` takes `max` and `maxLength` and keeps only safe ids, and `validateConditions` returns a prototype-less object and checks `maxLength`); `attachConditionBuilder` moves focus after Add and removals and announces them; Alpine `apuiConditionBuilder`, React and Vue `useConditionBuilder`.
    - The icon set gains `smartphone`, `tablet` and `target`.
  - css:
    - `.apui-live-indicator`: a dot and a line of text by state, still under reduced motion and in forced colors, md and sm.
    - `.apui-event-log` and Timeline's `data-variant="sessions"` (day headings, a device rail that mirrors in RTL, session cards, dashed linked sessions, events).
    - `.apui-restricted-value` (an inline pill or a notice line) and `.apui-locked-field` (a read-only value in a sunken box with a lock and a "Set in config" badge, and the reason with the file and key as LTR code).
    - `.apui-truncate-middle` (the cut start, kept end, hidden label, a path left to right and isolated, the Tooltip part) and `.apui-condition-builder` (rows as a grid with one visible header row, stacked under 36rem, errors, the limit).
  - manifest and testing: the LiveIndicator, EventLog, RestrictedValue, LockedField, TruncateMiddle and ConditionBuilder manifests with examples; Timeline's `sessions` variant, `days`, `headingLevel`, `linkedLabel` and parts, with a sessions example; the generated PHP and fixtures.

- [#190](https://github.com/ArtisanPack-UI/design-system/pull/190) [`0416558`](https://github.com/ArtisanPack-UI/design-system/commit/041655832c0d3a136d6e275e21e79dc4eb4c31dd) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the analytics report frame: a comparison range on DatePicker, the page's Announcer, GlobalBar and its report mode strip, ReportShell, WidgetFrame and SummaryCallout ([#174](https://github.com/ArtisanPack-UI/design-system/issues/174) to [#178](https://github.com/ArtisanPack-UI/design-system/issues/178), D-072 to D-077).
  
  - behavior:
    - DatePicker's comparison range: `comparison`, `selecting: 'comparison'`, `matchLength`, `onComparisonChange` and `labels.comparison` on `toDatePickerProps` (React and Vue `useDatePicker`), and `comparison`, `selecting` and the `comparison-change` event on Alpine `apuiDatePicker`. Days in it carry `data-comparison`, `-start` and `-end` and end their name with "comparison range". Helpers `comparisonBounds`, `comparisonDayState`, `pickComparison` and `rangeLength`.
    - `attachAnnouncer`, `announceFrom` and `ANNOUNCE_EVENT` (Alpine `apuiAnnouncer`, React and Vue `useAnnouncer`): the page's one live region, fed by bubbling `announce` events, reading messages that arrive together as one sentence.
    - `sortReportPages`, `groupReportPages`, `currentReportPage` and `reportPageCredit` order and group ReportShell's page registry.
    - GlobalBar's URL-state contract in `data/report-state`: `parseReportState`, `serializeReportState`, `pushReportState`, `resolveReportRange`, `reportToday`, `comparisonRange`, the filter helpers (`addReportFilter`, `removeReportFilter`, `clearReportFilters`, `toggleReportFilter`), `mergeReportDimensions`, `groupReportDimensions`, `describeReportFilter`, `reportChangeAnnouncement`, `truncateReportValue` and `REPORT_STATE_STRINGS`. `attachGlobalBar` (Alpine `apuiGlobalBar`, React and Vue `useGlobalBar`) folds filter chips into "+N more", copies the link with a fallback panel (and fires `link-copy`), moves focus after removals, rings new chips, follows a teleported more Popover, and dispatches `announce` for changes and the mode strip.
    - The icon set gains `bot`, `chart-line`, `clock`, `funnel`, `globe`, `menu` and `sparkles`.
  - css:
    - DatePicker draws the comparison range dashed and hatched in `--apui-chart-comparison`, with round caps that follow the reading direction; the value's fill shows inside it where they overlap.
    - `.apui-announcer` (visually hidden regions).
    - `.apui-global-bar`: the scope and filters card, folded chips and the more chip, the link panel, the narrow layout's sheet (a container query under 40rem), and the report mode strip.
    - `.apui-report-shell`: AppShell for reports, with the mobile bar, the busy line under the GlobalBar, the credit, the refreshing dim, the embedded underline links, icons only from 48rem to 64rem and the mobile bar under 48rem.
    - `.apui-widget-frame`: the report widget's frame with scope and read-only filter lines, compact and full sizes, and the loading, refreshing, stale, empty and error states at widget scale.
    - `.apui-summary-callout`: one sentence with marked figures, an AI label and Explain popover, a writing state, and a plain variant.
  - manifest and testing: DatePicker's `comparison`, `selecting`, `matchLength` and `comparisonLabel` props and `comparison-change` event; the Announcer, GlobalBar, ReportShell, WidgetFrame and SummaryCallout manifests with examples; the generated PHP and fixtures.

- [#186](https://github.com/ArtisanPack-UI/design-system/pull/186) [`4c6990b`](https://github.com/ArtisanPack-UI/design-system/commit/4c6990b3388d1038be0d38913ad8660a90d036dd) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Run the quality gates for components outside the design system, such as a satellite package's `ec-*` components ([#144](https://github.com/ArtisanPack-UI/design-system/issues/144), D-062).
  
  - Manifests can be `external`: their own root class and token prefix, any non-empty set of stacks and their own prop names, with every parity check still applied. Set it per manifest, or for a run with the gates config's `external`, `apui-gates fixtures --external`, `apui-gates checklist --external`, or the React and Vue parity helpers' `external` option. `validateManifest(s)` and `loadManifest(s)` take `{ external }`.
  - `BladeFixtureHost` renders a satellite's own tag: `prefix: 'x-ecommerce-storefront::'`, or `tags` per component. `ManifestParity::forBlade` and `toMatchManifest` take a `tag`, and `ComponentManifest::bladeTag()` a prefix.
  - The testing README and docs describe the recipe for a satellite's gates.

- [#161](https://github.com/ArtisanPack-UI/design-system/pull/161) [`0b2dab0`](https://github.com/ArtisanPack-UI/design-system/commit/0b2dab0987e6c53d105dd586db6220dba6d24f2b) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add SaveStatus, an autosave indicator for page headers, toolbars and status bars ([#156](https://github.com/ArtisanPack-UI/design-system/issues/156), D-059).
  
  - States: idle, saving, saved (with how long ago, kept current), offline (with the number of changes waiting, in the warning color), error and conflict, each with its own icon and text.
  - The relative time uses `Intl.RelativeTimeFormat` (calendar days after the first day), the waiting count picks its plural form with `Intl.PluralRules` (`queuedZero`, `queuedTwo`, `queuedFew` and `queuedMany` strings fall back to `queued`), and React and Vue show the time only after mount, so server renders hydrate cleanly.
  - A visually hidden live region announces changes of meaning, not every save: "Saved" is said once while someone types, and again once an error, offline or conflict announcement has gone out in between (a state that comes and goes within the throttle isn't announced, so neither is the "Saved" after it). Announcements are throttled (`throttle`, 2000ms) and leave out the time and the queued count.
  - `behavior`: `saveStatusLabel`, `saveStatusMessage`, `saveStatusTime`, `createSaveStatusAnnouncer` and the other helpers in `widgets/save-status`, the `apuiSaveStatus` Alpine component, `useSaveStatus` for React and Vue, and the `cloud-check`, `cloud-off` and `loader-circle` icons.
  - `css`: `.apui-save-status`, sm and md.
  - `manifest`: the SaveStatus manifest and examples; `testing`: its fixture.

- [#194](https://github.com/ArtisanPack-UI/design-system/pull/194) [`5927d60`](https://github.com/ArtisanPack-UI/design-system/commit/5927d60b70d4a05fd4a6ee6dfd53183e2880e863) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add SegmentedControl, for choosing one setting from a few options such as Pinned / Daily / None ([#152](https://github.com/ArtisanPack-UI/design-system/issues/152), D-090).
  
  - A `role="radiogroup"` track of native radios: one tab stop, arrow keys that follow the text direction, and a value that submits with a form. Not Tabs, which carry tab and tabpanel semantics.
  - `options`, `value`, `label` (and `hideLabel`), `hint`, `error`, `invalid`, `disabled`, `required`, `size` (sm, md, lg on the control heights), `fullWidth`.
  - The checked segment is raised with a 3:1 edge. Each segment is at least 24px, and at least 44px in comfortable density. On glass the track is `--apui-surface-glass-inset`.
  - `tokens`: `--apui-segmented-control-radius`; `css`: `.apui-segmented-control`; `manifest`: the manifest and examples; `testing`: its fixture.

- [#192](https://github.com/ArtisanPack-UI/design-system/pull/192) [`c5d2658`](https://github.com/ArtisanPack-UI/design-system/commit/c5d2658f741f35d822a3e0c2e2c3f173aedc2a7e) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add SettingsLayout and SettingsSection, and email templates ([#184](https://github.com/ArtisanPack-UI/design-system/issues/184), [#185](https://github.com/ArtisanPack-UI/design-system/issues/185), D-085, D-086).
  
  - tokens: `@artisanpack-ui/tokens/email` (`emailPalette`, `emailPalettes`, `emailRoles`, `emailFontFamily`) and `email/php`: the email palette, semantic tokens resolved to fixed hex colours for light and dark clients, with a system font stack.
  - behavior:
    - SettingsLayout: `data/settings-layout` (`settingsSaveBarState`, `settingsSaveBarStatus`, `settingsErrorsTitle`, `settingsLeaveDescription`, `settingsChangeText`, `settingsAnnouncement`, `settingsCount`, `settingsLayoutString`, `settingsLayoutPlural`, `SETTINGS_LAYOUT_STRINGS`, `SETTINGS_SAVE_BAR_STATES`) with plural forms per locale; `attachSettingsLayout` (Alpine `apuiSettingsLayout`, React and Vue `useSettingsLayout`) reads the save bar's state, announces it once when it appears, and while anything is unsaved holds links that leave the page and `livewire:navigate` for the leave confirmation (a reload or tab close gets the browser's own prompt), with `stay()`, `discardAndLeave()` and `saveAndLeave()` for the leave confirmation and the `leave-request` and cancelable `leave` events.
    - Email: `renderEmailHtml` and `renderEmailText` write a report email's HTML part (tables, inline fixed colours, dark-client switching, hidden preheader, headline numbers four across at 600px and two at 360px, bulletproof button, RTL) and its plain-text part from one document; `emailChangeText`, `safeEmailHref`, `escapeEmailHtml`, `wrapEmailText`, `emailUnsubscribeHeaders` and `EMAIL_STRINGS`. Only http, https and mailto addresses are linked. Behavior now depends on `@artisanpack-ui/tokens`.
    - The icon set gains `activity`, `archive`, `mouse-pointer`, `share-2`, `shield` and `users`.
  - css: `.apui-settings-layout` (a navigation column that becomes underline links under 48rem, the header, summary and content, and a sticky save bar hidden while clean, flush with the bottom under 48rem) and `.apui-settings-section` (a description column beside the fields, wrapping with no query, divided by a muted line).
  - manifest and testing: the SettingsLayout, SettingsSection and Email manifests with examples; the generated PHP and fixtures.

- [#186](https://github.com/ArtisanPack-UI/design-system/pull/186) [`01d6717`](https://github.com/ArtisanPack-UI/design-system/commit/01d6717c3b976f228c33e58e5de635c9324a906a) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add `rowLabel` to the Table manifest ([#141](https://github.com/ArtisanPack-UI/design-system/issues/141)), so React and Vue declare it as API rather than an extra. It names a row for `{row}` in `selectRowLabel` and `expandLabel` ("Select order [#1048](https://github.com/ArtisanPack-UI/design-system/issues/1048)"); a blank result falls back to the first column, then the key. Livewire doesn't take it yet.
  
  - Manifest props can be `function` (a callback). The parity effect check skips them, in TypeScript and PHP, since their effect depends on other props.

### Patch Changes

- [#198](https://github.com/ArtisanPack-UI/design-system/pull/198) [`f93e7e7`](https://github.com/ArtisanPack-UI/design-system/commit/f93e7e79f96b1667293bf18c5cf8d12497af2854) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Fixes from the 1.1.0 release review: accessibility, correctness, security hardening and parity across the 1.1 components.
  
  - Accessibility:
    - DashboardGrid can be moved and resized without dragging (WCAG 2.5.7). Click the grip to pick a widget up, click a cell to place it, and use the size chip button to change its size.
    - The SettingsLayout save bar no longer covers the focused field (2.4.11).
    - Chart and GeoMap targets are at least 24px, and their tooltips stay open while the pointer is on them (1.4.13).
    - DatePicker comparison picks are announced.
    - Drag-and-drop items inside a list keep their list role.
  - Announcements (D-073): SaveStatus, DashboardGrid and the drag-and-drop engine speak through the page Announcer, and use their own live region only when no Announcer heard them. `announceFrom` returns whether one did. GlobalBar no longer declares an `announce` event.
  - Headless (D-012): GlobalBar, SettingsLayout and ReportShell carry their state in `hidden`, not in component CSS. The Announcer's regions use the utilities layer, so they stay visually hidden in headless mode.
  - Translations:
    - Laravel locales such as `pt_BR` work everywhere (`normalizeLocale`).
    - Count strings have plural forms for every locale (`pluralForm`, D-093).
    - Chart, FunnelChart and GeoMap take an optional `locale`.
    - Punctuation strings are translatable.
  - Naming (D-092): DashboardGrid, FilterChip, FunnelChart, GlobalBar, LiveIndicator and SaveStatus take their translatable strings through `strings` (`*_STRINGS`, `*Strings`) instead of `labels`.
  - Correctness:
    - ConditionBuilder no longer hangs when `min` is above `max`.
    - Long chart series no longer throw.
    - Unknown condition types and value-less funnel groups no longer throw.
    - React `useDragItems` no longer drops a drag in progress.
    - React and Vue hooks attach to a root that renders late or is replaced.
    - Alpine ConditionBuilder's `value-change` detail is now `{ value }`, sent from the root.
  - Security hardening:
    - Report state parsing has size limits and ignores prototype keys.
    - Report page links reject protocol-relative hrefs.
    - The email palette accepts only 3- and 6-digit hex.
    - The markdown toolbar avoids quadratic regexes.
    - `BladeFixtureHost` rejects path segments in component names and sheet ids.
  - Packaging and tooling:
    - `@artisanpack-ui/tokens` ships a CommonJS build, so CommonJS consumers can resolve behavior's types.
    - Manifest fixture values are validated.
    - Docs examples are corrected.

## 1.0.0

### Major Changes

- [#123](https://github.com/ArtisanPack-UI/design-system/pull/123) [`311eccc`](https://github.com/ArtisanPack-UI/design-system/commit/311eccc871af3f7a81bc7ff282ed82ffed7031ba) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - First stable release of the design system packages: the behavior engine, the CSS, the component manifest, the testing kit and the upgrade codemods. They power Livewire UI Components 3.0, `@artisanpack-ui/react` 2.0 and `@artisanpack-ui/vue` 2.0.

### Minor Changes

- [#106](https://github.com/ArtisanPack-UI/design-system/pull/106) [`97c2ee5`](https://github.com/ArtisanPack-UI/design-system/commit/97c2ee5e234726110182496e1b328ed3d164c6f5) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add Chart, Calendar and the Utility wave ([#63](https://github.com/ArtisanPack-UI/design-system/issues/63) to [#65](https://github.com/ArtisanPack-UI/design-system/issues/65), D-045 to D-055).
  
  - `@artisanpack-ui/manifest` adds 11 manifests with docs examples: Chart, Calendar, Icon, ThemeToggle, ThemePreview, Markdown, Code, Kbd, Swap, Carousel and Clipboard. ThemePreview is Livewire only (D-003, D-055).
  - `@artisanpack-ui/css` ships each of them in `apui.components`, plus the shared `.apui-prose` styles.
  - `@artisanpack-ui/behavior` adds the `data` helpers `chartGeometry` and `attachChartTooltip` (Chart draws its own SVG; no chart library, D-045), `calendarModel` and `calendarGridKeydown`, `renderMarkdown` on `marked` (the same HTML as league/commonmark, D-049), and the Code and Kbd helpers; the copy helper (`createClipboard`) with `useClipboard`; the theme helpers (`applyTheme`, `watchTheme`, `themeScript`, D-054); `registerDirectionalIcons` (D-051); and `perView` and reduced-motion autoplay for the carousel widget (D-053). The Alpine plugin registers `apuiChart`, `apuiCalendar`, `apuiClipboard`, `apuiKbd` and `apuiThemeToggle`. Adds the `contrast` Lucide icon.
  - `@artisanpack-ui/testing` regenerates fixtures for the new manifests.
  - Fixes from review: Chart tooltips are positioned within the chart's `body` part, small values and ticks keep the decimals they need, compact values step up a unit when rounding reaches 1,000 (`999,950` → `1.0M`), and `chartSeries` reads ApexCharts-style points (`{ x, y }`, `[x, y]`) with the new `chartPointLabels`. ArrowUp and ArrowDown stop at the Calendar grid's edge. The carousel's snap points before it measures match `carouselPageCount`. A bound `apuiThemeToggle` applies values set from outside.
  - Fixes from the PR reviews: the chart y axis handles any finite range (clamped to ±1e300, tick step at least 1e-10) and prints values of 1e21 and above in full; impossible calendar times are skipped and `focusCalendarCell` keeps "+N more" focus; `renderMarkdown` bounds untrusted input like commonmark (`MARKDOWN_MAX_NESTING` 100, `MARKDOWN_MAX_DELIMITERS` 500) and raw `<img>` takes only PNG/GIF/JPEG/WebP `data:` URLs; the head snippet and `applyTheme` record `data-theme-choice` (`pageThemeChoice`, `startThemeChoice`); new Alpine `apuiMarkdown`; `apuiClipboard` resets when its value changes and offers a manual-copy field after a failure; Code lines keep newline separators; the carousel's autoplay control comes first in the Tab order.

- [#96](https://github.com/ArtisanPack-UI/design-system/pull/96) [`8ce0456`](https://github.com/ArtisanPack-UI/design-system/commit/8ce04560d217aefe47ffea34a144a0363e8e020d) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the component manifest ([#26](https://github.com/ArtisanPack-UI/design-system/issues/26)): a JSON Schema (draft 2020-12) for one component's props, variants, sizes, parts, slots, events, accessibility requirements, tokens and the stacks it ships in (D-003), with a Button sample. Includes a validator with the vocabulary rules, the `apui-manifest validate` and `diff` CLI, a typed loader for test harnesses, a manifest diff with Markdown output for upgrade guides, and a PHP loader over a generated `manifests.php`.

- [#103](https://github.com/ArtisanPack-UI/design-system/pull/103) [`691852c`](https://github.com/ArtisanPack-UI/design-system/commit/691852cbbdccc02faddc26ce6b500156e9b0dfa4) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the Form and Navigation waves, the Combobox family, DatePicker and Spotlight ([#53](https://github.com/ArtisanPack-UI/design-system/issues/53) to [#57](https://github.com/ArtisanPack-UI/design-system/issues/57), D-020 to D-028).
  
  - `@artisanpack-ui/manifest` adds 26 manifests with docs examples: Textarea, Password, Pin, Range, Toggle, Fieldset, Form, ValidationSummary, RadioGroup, CheckboxGroup, Rating, ColorPicker, File, Signature, RichTextEditor, CodeEditor, Combobox, DatePicker, Breadcrumbs, Link, Pagination, Steps, Tabs, Menu, Navbar and Spotlight. Select's `options` takes `{ label, options }` groups (D-025).
  - `@artisanpack-ui/css` ships each of them in `apui.components`. Combobox and DatePicker reuse the shared field anatomy in `field.css`.
  - `@artisanpack-ui/behavior` adds the Tabs, DatePicker (with a `time` mode) and ColorPicker widgets on Zag (`@zag-js/tabs`, `@zag-js/date-picker`, `@zag-js/color-picker`), Spotlight on the dialog and combobox machines, and the `form` helpers for Signature, RichTextEditor and CodeEditor. Each has an Alpine component (`apuiTabs`, `apuiDatePicker`, `apuiColorPicker`, `apuiSpotlight`, `apuiSignature`, `apuiRichTextEditor`, `apuiCodeEditor`) and React and Vue hooks where there's a machine. The combobox widget gains chips, create, `max`, loading, debounced remote search, match marks, hidden inputs for `name` and translatable labels; its `control` and `input` parts render as `box` and `control` through the new `repart()`. More Lucide icons for the new components.
  - `@artisanpack-ui/testing`: the Vue host passes a fixture's `value` as `modelValue` when the component declares it; the manifest a11y check reads Chromium's `image` role as `img`; `ManifestParity` knows the new widgets' events (`apuiCombobox`, `apuiSpotlight`, `apuiDatePicker`, `apuiColorPicker`); and the PHP twins test reads the example list instead of the pilot names.

- [#105](https://github.com/ArtisanPack-UI/design-system/pull/105) [`47c44ca`](https://github.com/ArtisanPack-UI/design-system/commit/47c44ca3ba0036faf0a28ad0c869a45b747151af) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the Layout, Feedback and Data Display waves, Tooltip and Table ([#58](https://github.com/ArtisanPack-UI/design-system/issues/58) to [#62](https://github.com/ArtisanPack-UI/design-system/issues/62), D-029 to D-044).
  
  - `@artisanpack-ui/tokens` adds `border.soft-edge-width` (`--apui-border-soft-edge-width`): 0 in light and dark, 1px in high contrast, the edge soft Badges and Alerts draw there (D-035).
  - `@artisanpack-ui/manifest` adds 33 manifests with docs examples: Accordion, Collapse, AppShell, PageHeader, Divider, Grid, Stack, Drawer, Popover, Tooltip, Heading, Text, ListItem, UserMenu, Avatar, Badge, Alert, Loading, Progress, ProgressRadial, Skeleton, EmptyState, ErrorState, StreamableContent, Stat, KpiCard, Sparkline, Timeline, Diff, ImageGallery, ImageSlider, ImageLibrary and Table. StreamableContent and ImageLibrary are Livewire only (D-003, D-037).
  - `@artisanpack-ui/css` ships each of them in `apui.components`.
  - `@artisanpack-ui/behavior` adds the Drawer, Popover, Tooltip, Accordion, Collapse, carousel (ImageSlider) and lightbox (ImageGallery) widgets on Zag (`@zag-js/popover`, `@zag-js/tooltip`, `@zag-js/accordion`, `@zag-js/collapsible`, `@zag-js/carousel`), each with an Alpine component and React and Vue hooks, plus `apuiImageLibrary`. The new `data` helpers (`sparklineGeometry`, `sparklineLabel`, `diffText`, `splitRows`, `wordDiff`) draw Sparkline and Diff with no library (D-038). More Lucide icons for the new components.
  - `@artisanpack-ui/testing`: `ManifestParity` knows the new widgets' events (`apuiDrawer`, `apuiPopover`, `apuiTooltip`, `apuiCollapse`, `apuiLightbox`, `apuiCarousel`, `apuiImageLibrary`).

- [#101](https://github.com/ArtisanPack-UI/design-system/pull/101) [`bd9d62c`](https://github.com/ArtisanPack-UI/design-system/commit/bd9d62c4171485c801fb5b05413ac0bfefb161a1) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the first five pilot components ([#44](https://github.com/ArtisanPack-UI/design-system/issues/44) to [#48](https://github.com/ArtisanPack-UI/design-system/issues/48)). `@artisanpack-ui/css` ships Button, Input, Select, Checkbox and Card in `apui.components`, with the form-field anatomy they share in `field.css` (D-018). `@artisanpack-ui/manifest` adds the Input, Select, Checkbox and Card manifests and docs examples, moves Button to `draft`, adds Button's `type` prop, and spells Checkbox's `checked-change` as `wire:model`, `onCheckedChange` and `update:checked`. `@artisanpack-ui/behavior` adds the icon registry (`@artisanpack-ui/behavior/icons`, D-017) with a default Lucide set, also exported as `icons.json`. `@artisanpack-ui/testing` renders every non-default `surface` in the fixtures, forces pseudo-states on a field's native control instead of its wrapper root, and counts a native control that receives `$attributes` as `wire:model` binding in the Blade parity checks.

- [#102](https://github.com/ArtisanPack-UI/design-system/pull/102) [`d758392`](https://github.com/ArtisanPack-UI/design-system/commit/d758392761c06a8303c893f037813dd4e6b8410b) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the Dialog, DropdownMenu and Toast pilots ([#49](https://github.com/ArtisanPack-UI/design-system/issues/49) to [#51](https://github.com/ArtisanPack-UI/design-system/issues/51), D-019). `@artisanpack-ui/behavior` adds the DropdownMenu widget (Zag's menu, scoped `dropdown-menu`) and the toast stack (`createToaster`, `toast`, `toastGroup`, `staticToastParts`), with `apuiDropdownMenu`, `apuiToaster` and `apuiToast` for Alpine, `useDropdownMenu`, `useToaster` and `useToast` for React and Vue, `ApuiBehavior.toast()` in the classic script, and five more Lucide icons. `@artisanpack-ui/css` ships Dialog, DropdownMenu and Toast. `@artisanpack-ui/manifest` adds their manifests and docs examples. `@artisanpack-ui/testing` compares Zag's kebab-case part names with the manifests' camelCase ones, and renders overlays' positioner and backdrop inside their fixture case.
