# SettingsLayout

A settings page inside AppShell: navigation by task, the current section's title and description, its SettingsSections, and a save bar that appears on the first change, sticks to the bottom, counts the changes and the errors to fix, and saves or discards them. Leaving with unsaved changes asks first.

## Anatomy

Root `.apui-settings-layout`. Each part carries `data-part`, scoped by `data-scope="settings-layout"`, and each package also exposes it through `classes`. Parts: nav (holding a Menu), body, header (title, description), summary (a ValidationSummary), content, save-bar (save-bar-icon, save-bar-status, save-bar-actions) and leave-dialog.

```
┌ nav ─────────────────┐  ┌ body ───────────────────────────────────────────┐
│ ⚙ All settings       │  │ What gets tracked                         title │
│ ∿ Get tracking …     │  │ Auto-events, query parameters, …    description │
│ ▸ What gets tracked  │  │ ┌ summary: 2 things to fix before saving ─────┐ │
│   Keep or delete …   │  │ └─────────────────────────────────────────────┘ │
│   …                  │  │ ┌ content: Card of SettingsSections ──────────┐ │
└──────────────────────┘  │ └─────────────────────────────────────────────┘ │
                          │ ┌ save-bar ───────────────────────────────────┐ │
                          │ │ ✎ 2 unsaved changes · 2 to fix  Discard Save │ │
                          │ └─────────────────────────────────────────────┘ │
                          └─────────────────────────────────────────────────┘
```

## Props

| Prop | Values | Default |
|---|---|---|
| `sections` | `{ id, label, href, icon? }[]`, required | — |
| `current` | a section id | — |
| `title` | content, required | — |
| `description` | content | — |
| `headingLevel` | 1 to 6 | 1 |
| `changes` | `{ id?, label, summary? }[]` or a number | [] |
| `errors` | `{ field, message }[]` (as ValidationSummary) or a number | [] |
| `saving` | boolean | false |
| `guard` | boolean | true |
| `leaveSection` | string | the current section's label |
| `navLabel` | string | Settings |
| `saveBarLabel` | string | Unsaved changes |
| `strings` | `SETTINGS_LAYOUT_STRINGS` overrides | — |
| `locale` | BCP 47 | the app's |

The text is built by `settingsSaveBarStatus`, `settingsErrorsTitle`, `settingsLeaveDescription` and `settingsChangeText` (`@artisanpack-ui/behavior`), with plural forms per locale.

## Look

| Part | Look |
|---|---|
| root | A 15rem navigation column and the body, 32px apart. Under 48rem: one column. |
| nav | A Menu that sticks 16px under the top. Under 48rem: underline links in a row that scrolls sideways, with no icons, over a muted line. |
| title | heading-lg, semibold, `--apui-text-default` |
| description | body-md, `--apui-text-muted` |
| save-bar | `--apui-surface-raised` with a muted edge, `--apui-radius-lg` and `--apui-elevation-raised`, sticky 16px above the viewport's bottom. Rendered with `hidden` while `data-state="clean"` (the controller keeps it in step), so headless mode hides it too (D-012). While it shows, the page reserves its height with `scroll-padding-block-end`, so a focused field is never under it (WCAG 2.4.11). Under 48rem: flush with the bottom, with square bottom corners. |
| save-bar-icon | A 14px pencil in `--apui-text-muted`; an alert in `--apui-color-error-soft-foreground` while invalid |
| save-bar-status | body-md, medium weight |
| save-bar-actions | Discard (ghost neutral sm Button) and Save changes (solid primary sm Button, loading while saving) |
| leave-dialog | Dialog with an alert icon; the changes as a list; Stay (ghost), Discard and leave (outline error), Save and leave (solid primary) |

## Behavior

- Changes wait for Save, toggles included, so nothing changes by accident. A section with changes shows "Changed" (SettingsSection's `changed`).
- The bar appears on the first change. Its `data-state` (clean, dirty, invalid, saving), `data-changes` and `data-errors` come from the stack's state; `attachSettingsLayout` (Alpine `apuiSettingsLayout`, React and Vue `useSettingsLayout`) reads them and mirrors `data-dirty` on the root.
- While dirty, a link that leaves the page, `wire:navigate` and a router navigation open the leave confirmation; a reload or tab close gets the browser's prompt. Stay puts focus back on the link. Save and leave saves, then leaves only if nothing is left to fix.
- Values the config fixes are LockedFields: shown, never saved.

## Accessibility

- The navigation is a landmark named "Settings" with the current section `aria-current="page"`.
- The save bar is a region named "Unsaved changes", after the content, so Tab reaches it after the fields.
- When the bar first appears, the page's Announcer reads "2 unsaved changes. Save or discard them with the bar at the bottom of the page." once. Later counts aren't read; nothing is read on load.
- Errors are an alert ValidationSummary at the top, linked to their fields, and repeated under each field. The bar counts them in words.
- The leave confirmation is a modal alert dialog.
- Text keeps 4.5:1 on the bar and the page in light, dark and high contrast. In forced colors the bar keeps a CanvasText edge.
- The guard is a courtesy: the server saves only what it's sent and validates it.

## Do

- Group sections by task ("Keep or delete data"), not by config key.
- Save a section at a time; one bar per page.
- Say what each change is in `changes` ("Video tracking: off"), so the leave confirmation is useful.

## Don't

- Don't autosave some fields and not others on the same page: use SaveStatus for autosaved forms.
- Don't disable Save while there are errors: a press runs validation again and the summary says what's left.
