---
'@artisanpack-ui/behavior': patch
'@artisanpack-ui/css': patch
'@artisanpack-ui/manifest': patch
'@artisanpack-ui/testing': patch
'@artisanpack-ui/tokens': patch
'@artisanpack-ui/codemods': patch
---

Fixes from the 1.1.0 release review: accessibility, correctness, security hardening and parity across the 1.1 components.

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
