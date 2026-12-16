# SaveStatus

Shows whether autosaved work is saved: saving, saved, offline with changes waiting, error and conflict.

## Anatomy

Root `.apui-save-status`. Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes` and slots. Parts: icon, label, announcer.

## Props

| Prop | Values | Default |
|---|---|---|
| `status` | 'idle' \| 'saving' \| 'saved' \| 'offline' \| 'error' \| 'conflict' | idle |
| `savedAt` | ISO 8601 string, epoch ms or Date — When the last save finished | — |
| `queued` | number — Changes waiting while offline | 0 |
| `message` | string — Replaces the text of saved, offline, error or conflict | — |
| `size` | 'sm' \| 'md' | md |
| `locale` | string — For the relative time | app or browser locale |
| `throttle` | ms — Minimum gap between announcements | 2000 |
| `strings` | object — The built-in text, by state; the queued count has a form per plural category | — |

## States

| State | Icon | Text | Color |
|---|---|---|---|
| idle | cloud-check | All changes saved | muted |
| saving | loader-circle, spinning | Saving… | muted |
| saved | check | Saved, or Saved 2 minutes ago with `savedAt` | muted, success check |
| offline | cloud-off | Offline, or Offline · 3 changes waiting with `queued` | warning |
| error | circle-alert | Couldn't save | error |
| conflict | triangle-alert | Changed elsewhere | error |

## Accessibility

- Every state has its own icon and text, so color never carries it alone.
- A visually hidden `role=status` region (the announcer part) announces changes politely. The visible text isn't live, so the relative time ticking over isn't read out.
- idle and saving are never announced. Other states are announced when their message differs from the last one, so "Saved" is said once while someone types, and again once an error, offline or conflict announcement has gone out. The time and the queued count are left out of announcements.
- Announcements are at least `throttle` apart and the region empties after 5 seconds. The state the page loads with isn't announced.
- The saving icon stops spinning under reduced motion.

## Do

- Put it next to what it describes: beside the page title, in the editor's toolbar or in a status bar.
- Offer a way out of error and conflict nearby, such as Retry or Review changes.

## Don’t

- Don’t announce every save, or make the visible text a live region.
- Don’t use it for one-off actions with a Save button: confirm those with a Toast.
