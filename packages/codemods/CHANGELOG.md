# @artisanpack-ui/codemods

## 1.1.0

### Minor Changes

- [#193](https://github.com/ArtisanPack-UI/design-system/pull/193) [`3e14220`](https://github.com/ArtisanPack-UI/design-system/commit/3e142202b7ae635b6c099008c37da337a1e02ed4) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Combobox gets a read-only state ([#120](https://github.com/ArtisanPack-UI/design-system/issues/120)). The manifest adds `readonly`: the value shows, but it can't be typed in, chosen, removed or cleared, and unlike `disabled` it stays focusable and is submitted. The combobox widget hides the clear button while read-only in every stack, the CSS makes the chevron inert, and the Livewire upgrade guide notes that 2.x `readonly` on `choices`, `choices-offline` and `tags` now carries over.

### Patch Changes

- [#160](https://github.com/ArtisanPack-UI/design-system/pull/160) [`c010dfd`](https://github.com/ArtisanPack-UI/design-system/commit/c010dfd6d022a7e1442dfab963d4ad24500f4bc6) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add an editing toolbar to Markdown's write and split modes ([#157](https://github.com/ArtisanPack-UI/design-system/issues/157), D-058).
  
  - Commands: headings 2 and 3, bold, italic, bulleted and numbered lists, a checklist, quote, code and link. Each runs on the selection through the browser's text insertion, so Undo works, and every command but Link toggles.
  - The toolbar is one tab stop with arrow keys inside, Escape returns to the text, and Alt+Shift+T moves to it with no function key.
  - Every shortcut can be remapped or turned off per instance (`shortcuts`), and `toolbar` chooses the buttons. The defaults avoid keys browsers reserve.
  - In split mode the source and the preview scroll together, both ways.
  - A scoped `toolbar` slot places the toolbar, so a touch layout can dock it above the on-screen keyboard.
  - `behavior`: `markdownEdit`, `runMarkdownCommand`, the shortcut helpers, `markdownEditorKeydown`, `markdownToolbarKeydown` and `linkMarkdownScroll`, plus `run()`, `editorKeydown()` and `toolbarKeydown()` on `apuiMarkdown`, and the `list-checks` icon.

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

- [#107](https://github.com/ArtisanPack-UI/design-system/pull/107) [`a3ca0aa`](https://github.com/ArtisanPack-UI/design-system/commit/a3ca0aa6b4a1acaa512708699679db6db5945700) Thanks [@ViewFromTheBox](https://github.com/ViewFromTheBox)! - Add `@artisanpack-ui/codemods`: the migration tooling for the majors built on the design system ([#67](https://github.com/ArtisanPack-UI/design-system/issues/67) to [#70](https://github.com/ArtisanPack-UI/design-system/issues/70), D-056).
  
  - **Upgrade rules** for Livewire, React and Vue, generated from the Phase 0 API catalogue and the component manifests, with curated rules for what names can't say. The build rejects a rule whose target the manifest doesn't have. `generated/upgrade-rules.php` is the Livewire half, for `php artisan artisanpack:upgrade-ui` in Livewire UI Components 3.0.
  - **React and Vue codemods**, run with `npx @artisanpack-ui/codemods react|vue [paths] [--dry-run]`. They rename imports, components, props, events, slots and `v-model` arguments, turn flags into values, map values that changed and merge per-part class props into `classes`, keeping formatting and comments. What they can't decide is reported with its file, line and column.
  - **A DaisyUI report**: raw DaisyUI classes, theme variables and configuration are listed and never rewritten.
  - **Upgrade guides** per stack in `docs/upgrade/`, with their component and prop tables generated from the rules.
