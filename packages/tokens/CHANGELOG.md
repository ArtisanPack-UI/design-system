# @artisanpack-ui/tokens

## 2.1.0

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

- [#194](https://github.com/ArtisanPack-UI/design-system/pull/194) [`5927d60`](https://github.com/ArtisanPack-UI/design-system/commit/5927d60b70d4a05fd4a6ee6dfd53183e2880e863) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Glass levels, a scrim and photo-safe swaps as tokens, so glass over any photo passes WCAG AA by default ([#145](https://github.com/ArtisanPack-UI/design-system/issues/145), D-089).
  
  - `tokens`: `--apui-surface-glass-subtle`, `--apui-surface-glass-strong`, `--apui-surface-glass-blur-lg` (32px), `--apui-surface-glass-inset` and `--apui-backdrop-scrim`, in light, dark and high contrast (opaque levels and no scrim). The glass swaps: `--apui-border-default-glass`, `--apui-color-{c}-text-glass`, `--apui-color-{accent,success,warning,error,info}-text-glass-subtle` `--apui-chart-{1–6}-glass`, `--apui-chart-other-glass` and `--apui-chart-hatch-glass`. Harbor, Ledger and Forest follow. The contrast check now measures every level over white, black, yellow, cyan, red and green spots under the scrim.
  - `css`: `data-surface` takes `glass-subtle` and `glass-strong` on Card, Dialog, Drawer, DropdownMenu, Navbar, Alert, Table and Toast; `glass-strong` blurs harder. Inside any level the glass rule swaps in muted text, control edges, wells (the inset instead of the sunken surface), role text, stepped-up status and accent text on the subtle level, chart series, the Other bar and hatching. A glass inverse Toast keeps the glass text.
  - `css`: Tailwind's `bg-backdrop-scrim`.
  - `behavior`: Toast's `surface` type takes the glass levels.
  - `manifest`: the `surface` prop of those components and UserMenu accepts the two new levels in Livewire, React and Vue; `testing`: their fixtures.

- [#193](https://github.com/ArtisanPack-UI/design-system/pull/193) [`3e14220`](https://github.com/ArtisanPack-UI/design-system/commit/3e142202b7ae635b6c099008c37da337a1e02ed4) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Navigation sizes are tokens ([#147](https://github.com/ArtisanPack-UI/design-system/issues/147), D-088). `--apui-nav-item-height` follows density (28px compact, 36px default, 44px comfortable, the touch size for top-level items) and `--apui-nav-group-height` sizes sub-menu items (28px, 28px, 40px). Menu reads both. `--apui-sidebar-width-collapsed` (64px) is now a real token, which AppShell and ReportShell read without a fallback.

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

## 2.0.0

### Major Changes

- [#95](https://github.com/ArtisanPack-UI/design-system/pull/95) [`002f570`](https://github.com/ArtisanPack-UI/design-system/commit/002f5707e5e64343cba240fb5e912776e9bdcb5f) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Rebuild the tokens on W3C DTCG JSON ([#18](https://github.com/ArtisanPack-UI/design-system/issues/18), [#19](https://github.com/ArtisanPack-UI/design-system/issues/19), [#20](https://github.com/ArtisanPack-UI/design-system/issues/20), [#22](https://github.com/ArtisanPack-UI/design-system/issues/22)). The source lives in `tokens/` in three tiers (primitive, semantic, component) with theme and density modes, and one build writes CSS custom properties in the `apui.tokens` layer, a typed TypeScript map and a PHP array. Every custom property moves to the `--apui-*` namespace (D-002) and the values follow the Strata + edges spec. The 1.x exports (`cn`, `resolveColor`, the glass helpers, the DaisyUI color maps and the Tailwind plugin) are removed.

### Minor Changes

- [#98](https://github.com/ArtisanPack-UI/design-system/pull/98) [`b00ea76`](https://github.com/ArtisanPack-UI/design-system/commit/b00ea767e8e101ae1e8800960b7eae14189004d4) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add Figma variables ([#28](https://github.com/ArtisanPack-UI/design-system/issues/28)). `npm run tokens` also writes `generated/figma/variables.json` (exported as `@artisanpack-ui/tokens/figma`): three collections (Tokens by preset, Theme, Density) covering every token in all three tiers, with aliases kept, role-based scopes and the custom property as WEB code syntax. A generated development plugin and `npm run figma:chunks` sync it into a Figma file one-way and idempotently.

- [#105](https://github.com/ArtisanPack-UI/design-system/pull/105) [`47c44ca`](https://github.com/ArtisanPack-UI/design-system/commit/47c44ca3ba0036faf0a28ad0c869a45b747151af) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add the Layout, Feedback and Data Display waves, Tooltip and Table ([#58](https://github.com/ArtisanPack-UI/design-system/issues/58) to [#62](https://github.com/ArtisanPack-UI/design-system/issues/62), D-029 to D-044).
  
  - `@artisanpack-ui/tokens` adds `border.soft-edge-width` (`--apui-border-soft-edge-width`): 0 in light and dark, 1px in high contrast, the edge soft Badges and Alerts draw there (D-035).
  - `@artisanpack-ui/manifest` adds 33 manifests with docs examples: Accordion, Collapse, AppShell, PageHeader, Divider, Grid, Stack, Drawer, Popover, Tooltip, Heading, Text, ListItem, UserMenu, Avatar, Badge, Alert, Loading, Progress, ProgressRadial, Skeleton, EmptyState, ErrorState, StreamableContent, Stat, KpiCard, Sparkline, Timeline, Diff, ImageGallery, ImageSlider, ImageLibrary and Table. StreamableContent and ImageLibrary are Livewire only (D-003, D-037).
  - `@artisanpack-ui/css` ships each of them in `apui.components`.
  - `@artisanpack-ui/behavior` adds the Drawer, Popover, Tooltip, Accordion, Collapse, carousel (ImageSlider) and lightbox (ImageGallery) widgets on Zag (`@zag-js/popover`, `@zag-js/tooltip`, `@zag-js/accordion`, `@zag-js/collapsible`, `@zag-js/carousel`), each with an Alpine component and React and Vue hooks, plus `apuiImageLibrary`. The new `data` helpers (`sparklineGeometry`, `sparklineLabel`, `diffText`, `splitRows`, `wordDiff`) draw Sparkline and Diff with no library (D-038). More Lucide icons for the new components.
  - `@artisanpack-ui/testing`: `ManifestParity` knows the new widgets' events (`apuiDrawer`, `apuiPopover`, `apuiTooltip`, `apuiCollapse`, `apuiLightbox`, `apuiCarousel`, `apuiImageLibrary`).

- [#96](https://github.com/ArtisanPack-UI/design-system/pull/96) [`13485d1`](https://github.com/ArtisanPack-UI/design-system/commit/13485d115ff877d038481f67ee494a5348282df1) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add presets ([#23](https://github.com/ArtisanPack-UI/design-system/issues/23), D-010): named token reassignments switched by `data-preset` on any element, with the Ledger and Harbor presets from the spec and a `forest` example brand preset. Each preset is validated like the token source, passes every contrast pair in every theme, and builds to `@artisanpack-ui/tokens/presets/<name>.css` plus `presets` in the TypeScript and PHP maps. Add `font-family.display`, used by the display, large heading and stat styles. Add the `apui-generate-preset` brand preset generator ([#27](https://github.com/ArtisanPack-UI/design-system/issues/27)): it rebuilds the color ramps around a primary (and optional secondary and accent) color with luminance-matched steps, so generated presets keep the default theme's contrast, and outputs CSS, DTCG source, PHP or JSON.

## 1.0.1

### Patch Changes

- Linked version bump alongside `@artisanpack-ui/react@1.0.1` and `@artisanpack-ui/react-laravel@1.0.1`. No source changes in this package.

## 1.0.0

### Major Changes

- [`3669646`](https://github.com/ArtisanPack-UI/react/commit/3669646d2dfceb05478ba72e88046e25fad32f25) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Initial release
