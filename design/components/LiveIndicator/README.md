# LiveIndicator

The status of a view that updates on its own, such as a realtime report: live, paused by the reader, paused because the tab is hidden, updating, or failing, with how old the numbers on screen are.

## Anatomy

Root `.apui-live-indicator`. Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes`. Parts: dot, label. It has no live region of its own: the page's Announcer reads its changes (D-073).

## Props

| Prop | Values | Default |
|---|---|---|
| `state` | 'live' \| 'paused' \| 'hidden' \| 'updating' \| 'error' | live |
| `updatedAt` | ISO 8601 string, epoch ms or Date — When the data on screen was last updated | — |
| `retryIn` | number — Seconds until the next try, for error's announcement | — |
| `size` | 'sm' \| 'md' | md |
| `locale` | string — For the relative time | app or browser locale |
| `announce` | boolean — Send changes to the page's Announcer | true |
| `strings` | object — The text by state, and what's announced | — |

## States

| State | Dot | Text | Announced |
|---|---|---|---|
| live | solid success, pulsing | Live · updated 3s ago (Live without `updatedAt`) | "Live updates resumed." after paused or error |
| updating | solid info, still | Live · updating… | the same, after paused or error |
| paused | hollow muted ring | Paused · updated 2m ago (Paused) | "Live updates paused." |
| hidden | hollow muted ring | Live · paused while this tab is hidden | never |
| error | warning, still; warning text | Live · last updated 45s ago (Couldn't update) | "Live updates failed. Retrying in 10 seconds." (`retryIn`) |

The time is short, in the locale (`Intl.RelativeTimeFormat`, narrow): "just now" under 2 seconds, then seconds, minutes, hours and days. It refreshes every second under a minute and every 30 seconds after, with tabular figures so nothing beside it moves. md is body-sm with an 8px dot; sm is caption size with a 6px dot.

## Behavior

A realtime page polls while the tab is visible (analytics polls every 5 seconds), sets `hidden` on `visibilitychange` and stops, and on return shows `updating` for one request before `live`. On a failed update it keeps the last good numbers, shows `error` with their age, and retries after 10, 20, then 30 seconds. After a long idle (30 minutes) it pauses; Pause and Resume are buttons beside the indicator.

## Accessibility

- The text always names the state; the dot's color and shape (solid or hollow) only reinforce it.
- No live region (D-073). Each pause, failure and resume is announced once through the page's Announcer: the root dispatches a bubbling `announce` event. `hidden`, `updating` and the ticking time are never announced, and `hidden` doesn't count as a change, so a failure the tab was hidden through still announces the resume. The state the page loads with isn't announced.
- Name the feed in the announcements when a page has more than one: `strings.announcePaused` "Realtime paused."
- The pulse is a ring around a still dot: it stops under reduced motion and in forced colors, and the dot stays.
- No single-key shortcuts.
- Text 4.5:1 and the dot 3:1 on the page and on a card, in every theme.

## Do

- Put it in the page header or a card header, beside Pause updates and Read summary.
- Keep the last good data on screen on an error, and say how old it is.

## Don’t

- Don't announce every update or every tick, and don't make the text a live region.
- Don't poll while the tab is hidden.
