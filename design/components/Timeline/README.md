# Timeline

Events in order, with icon or dot markers, or one person's sessions grouped by day and device.

## Anatomy

Root `.apui-timeline`. Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes` and slots. Parts: list, item, marker, head, time, body, card. With `variant="sessions"`: day, dayHead, deviceList, device, rail, deviceLabel, sessionList, session, sessionHead, sessionTime, sessionBadge, linked, sessionMeta, metaItem, eventList, event, eventTime, eventIcon, eventTitle.

## Props

| Prop | Values | Default |
|---|---|---|
| `items` | Array<{icon?, color?, title, time, body?}> | — |
| `variant` | 'icon' \| 'dot' \| 'sessions' | icon |
| `days` | Array<{key, label, devices: [{key, label, icon?, sessions: [{id, time, datetime, badge?, linked?, meta, events}]}]}> (variant sessions; `groupTimelineSessions` builds it) | — |
| `headingLevel` | 2–6 (each day's heading) | 3 |
| `linkedLabel` | string | Before sign-in · linked |

## Grouped sessions

`variant="sessions"` shows one person's sessions, newest first: each day under a heading (`dayHead`, semibold body-sm with a muted rule under it), then each device on a rail (its icon in a soft 32px circle and a line down past its sessions, drawn from the inline start so it mirrors in RTL) with its class, browser family and OS, then each session as a small card (`--apui-surface-default`, muted edge, radius md): its time range (semibold, tabular, kept left to right), an optional soft badge (a goal), its facts (caption, muted; values such as the landing page in mono, in a `<bdi>`) and its events (time, icon, title), oldest first, under a muted rule. A session from before sign-in that was linked to the person (`data-linked`) has a dashed `--apui-border-default` edge, no fill, and the outline badge "Before sign-in · linked" with a link icon, so it's never told apart by the line alone.

## Accessibility

- Ordered list; times use time elements with datetime.
- Sessions: days are headings, so a screen reader moves day by day; devices, sessions and events are nested lists. Device and event icons are hidden.
- A linked session carries its label, never only a dashed edge.

## Do

- Use relative times for recent events and dates for older ones.
- Build `days` with `groupTimelineSessions`, so every stack groups and words them the same.

## Don’t

- Don’t use Timeline for steps still to come; use Steps.
- Don’t show raw user agents, IP addresses or form values in a session; give the device class, browser family and OS.
