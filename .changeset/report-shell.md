---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add the analytics report frame: a comparison range on DatePicker, the page's Announcer, GlobalBar and its report mode strip, ReportShell, WidgetFrame and SummaryCallout (#174 to #178, D-072 to D-077).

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
