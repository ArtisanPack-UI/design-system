# EventLog

A capped, newest-first log of live events that stays readable at any rate: new rows come in at most once a second, in batches; repeats group when events come fast; and the log holds still while you read it.

## Anatomy

Root `.apui-event-log`. Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes`. Parts: toolbar (status, pauseTrigger with pauseIcon, resumeIcon and pauseLabel), newTrigger (newLabel), list, item (time, icon, what with label and target, meta) and empty. The controller (`attachEventLog`) owns the list's rows; a server can render the first ones (`eventLogRows`) and the controller takes them over by `data-id`.

## Props

| Prop | Values | Default |
|---|---|---|
| `entries` | list of `{ id, time, type, label, pluralLabel?, target?, meta?, icon?, key? }` | — |
| `cap` | number of rows kept | 50 |
| `interval` | least ms between inserts | 1000 |
| `groupAbove` | events a minute over which repeats group | 60 |
| `groupWindow` | ms within which repeats group | 10000 |
| `highlight` | ms a new row is marked new | 1000 |
| `paused` | the user's pause (Pause button) | false |
| `locale`, `timeZone` | for times, counts and plurals | browser's |
| `strings` | every built-in text, with plural forms | English |

## States

| State | Look |
|---|---|
| running | Status reads the rate: "About 24 events a minute"; Pause updates (pause icon) |
| new rows (`data-new`) | `--apui-color-primary-soft` tint for a second, fading out (no fade under reduced motion; an outline in forced colors) |
| grouping | Status adds "· grouping repeats"; a group row reads "+12 page views /pricing", meta "last 10s", label semibold |
| paused while reading (`data-paused`) | Pointer (mouse or pen) over the list: "Paused while you read · 8 new"; "8 new events · Show" (soft primary, extra-small) above the list |
| paused by the button | "Paused · 3 new"; the button reads Resume (play icon) |
| empty | "No events yet. New ones appear here as they happen." |

Rows: time (caption, tabular, muted) · icon (14px, muted) · label (medium) and target (mono, ellipsis) · meta (caption, muted, at the end). Under 28rem of the log's width the meta drops under the event. Rows are separated by a muted edge.

## Accessibility

- The rows are an ordered list named "Recent events, newest first". It is never a live region, and new rows are never announced; the page's Announcer speaks status changes (D-073).
- Nothing moves under the reader: hovering the list holds new rows back, and they wait behind the new-events button. The rows hold nothing to focus, so keyboard and screen-reader users pause with the Pause button.
- When the new-events button goes, focus moves to the Pause button, never to the page.
- Times are time elements; targets and meta facts sit in `<bdi>`, so paths and country codes stay left to right in RTL.
- Every value is text: event names and pages come from visitors.
- No single-key shortcuts.

## Do

- Show only what's needed: the event, its page or name, the country code and the device class. Never visitor ids, IP addresses or user agents.
- Put it in a WidgetFrame or Card that gives it a title.
- Pass the whole latest list each poll; ids already shown are skipped.

## Don’t

- Don't make the list a live region, or announce each event.
- Don't animate rows sliding in.
