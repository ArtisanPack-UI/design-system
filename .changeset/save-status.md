---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add SaveStatus, an autosave indicator for page headers, toolbars and status bars (#156, D-059).

- States: idle, saving, saved (with how long ago, kept current), offline (with the number of changes waiting, in the warning color), error and conflict, each with its own icon and text.
- The relative time uses `Intl.RelativeTimeFormat` (calendar days after the first day), the waiting count picks its plural form with `Intl.PluralRules` (`queuedZero`, `queuedTwo`, `queuedFew` and `queuedMany` strings fall back to `queued`), and React and Vue show the time only after mount, so server renders hydrate cleanly.
- A visually hidden live region announces changes of meaning, not every save: "Saved" is said once while someone types, and again once an error, offline or conflict announcement has gone out in between (a state that comes and goes within the throttle isn't announced, so neither is the "Saved" after it). Announcements are throttled (`throttle`, 2000ms) and leave out the time and the queued count.
- `behavior`: `saveStatusLabel`, `saveStatusMessage`, `saveStatusTime`, `createSaveStatusAnnouncer` and the other helpers in `widgets/save-status`, the `apuiSaveStatus` Alpine component, `useSaveStatus` for React and Vue, and the `cloud-check`, `cloud-off` and `loader-circle` icons.
- `css`: `.apui-save-status`, sm and md.
- `manifest`: the SaveStatus manifest and examples; `testing`: its fixture.
