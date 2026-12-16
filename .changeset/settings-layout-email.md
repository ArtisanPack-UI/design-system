---
'@artisanpack-ui/tokens': minor
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add SettingsLayout and SettingsSection, and email templates (#184, #185, D-085, D-086).

- tokens: `@artisanpack-ui/tokens/email` (`emailPalette`, `emailPalettes`, `emailRoles`, `emailFontFamily`) and `email/php`: the email palette, semantic tokens resolved to fixed hex colours for light and dark clients, with a system font stack.
- behavior:
  - SettingsLayout: `data/settings-layout` (`settingsSaveBarState`, `settingsSaveBarStatus`, `settingsErrorsTitle`, `settingsLeaveDescription`, `settingsChangeText`, `settingsAnnouncement`, `settingsCount`, `settingsLayoutString`, `settingsLayoutPlural`, `SETTINGS_LAYOUT_STRINGS`, `SETTINGS_SAVE_BAR_STATES`) with plural forms per locale; `attachSettingsLayout` (Alpine `apuiSettingsLayout`, React and Vue `useSettingsLayout`) reads the save bar's state, announces it once when it appears, and while anything is unsaved holds links that leave the page and `livewire:navigate` for the leave confirmation (a reload or tab close gets the browser's own prompt), with `stay()`, `discardAndLeave()` and `saveAndLeave()` for the leave confirmation and the `leave-request` and cancelable `leave` events.
  - Email: `renderEmailHtml` and `renderEmailText` write a report email's HTML part (tables, inline fixed colours, dark-client switching, hidden preheader, headline numbers four across at 600px and two at 360px, bulletproof button, RTL) and its plain-text part from one document; `emailChangeText`, `safeEmailHref`, `escapeEmailHtml`, `wrapEmailText`, `emailUnsubscribeHeaders` and `EMAIL_STRINGS`. Only http, https and mailto addresses are linked. Behavior now depends on `@artisanpack-ui/tokens`.
  - The icon set gains `activity`, `archive`, `mouse-pointer`, `share-2`, `shield` and `users`.
- css: `.apui-settings-layout` (a navigation column that becomes underline links under 48rem, the header, summary and content, and a sticky save bar hidden while clean, flush with the bottom under 48rem) and `.apui-settings-section` (a description column beside the fields, wrapping with no query, divided by a muted line).
- manifest and testing: the SettingsLayout, SettingsSection and Email manifests with examples; the generated PHP and fixtures.
