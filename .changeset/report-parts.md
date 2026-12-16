---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add the next analytics report parts: LiveIndicator, EventLog and Timeline's grouped sessions, RestrictedValue and LockedField, TruncateMiddle and ConditionBuilder (#179 to #183, D-078 to D-084).

- behavior:
  - LiveIndicator: `attachLiveIndicator` (Alpine `apuiLiveIndicator`, React and Vue `useLiveIndicator`) keeps a live view's status text and its short relative time current and sends each pause, failure and resume once to the page's Announcer through the bubbling `announce` event; helpers `liveIndicatorLabel`, `liveIndicatorTime`, `createLiveIndicatorAnnouncer`, `liveIndicatorTicks` and `LIVE_INDICATOR_STRINGS`.
  - EventLog: `createEventLog`, `attachEventLog` (Alpine `apuiEventLog`, React and Vue `useEventLog`), `eventLogRows` and the text helpers (`eventLogStatus`, `eventLogPlural`, `eventLogClock`, `eventLogSpan`, `EVENT_LOG_STRINGS`): a capped, newest-first live log with inserts batched at most once a second, repeats grouped over 60 events a minute, pausing on hover or with the Pause button behind "N new events · Show", ids taken once (never twice while shown or waiting), `seed()` for first rows that are never grouped or counted toward the rate, events dated more than five minutes ahead dropped (`EVENT_LOG_MAX_SKEW`), floods worked through cheaply, and `paused-change`. Never a live region.
  - `groupTimelineSessions` groups one person's sessions by day, then device, in the locale and time zone, for Timeline's `days`.
  - `lockedFieldReason`, `lockedFieldReasonText` and `LOCKED_FIELD_STRINGS` (`data/locked-field`): LockedField's reason as text and code segments, in the translation's order.
  - TruncateMiddle: `truncateMiddleParts`, `truncateMiddle` and `graphemes` in `data/truncate-middle`; `attachTruncateMiddle` (Alpine `apuiTruncateMiddle`, React and Vue `useTruncateMiddle`) marks a cut value with `data-truncated`, dispatches `truncated-change`, shows the whole value in an aria-hidden Tooltip on hover and keyboard focus, and adds a tab stop only while cut outside a control.
  - ConditionBuilder: `data/conditions` (`conditionProperties`, `conditionOperators`, `conditionValueControl`, `createCondition`, `addCondition`, `removeCondition`, `updateCondition`, `sanitizeConditions`, `validateConditions`, `describeCondition`, the labels and `CONDITION_STRINGS`; `sanitizeConditions` takes `max` and `maxLength` and keeps only safe ids, and `validateConditions` returns a prototype-less object and checks `maxLength`); `attachConditionBuilder` moves focus after Add and removals and announces them; Alpine `apuiConditionBuilder`, React and Vue `useConditionBuilder`.
  - The icon set gains `smartphone`, `tablet` and `target`.
- css:
  - `.apui-live-indicator`: a dot and a line of text by state, still under reduced motion and in forced colors, md and sm.
  - `.apui-event-log` and Timeline's `data-variant="sessions"` (day headings, a device rail that mirrors in RTL, session cards, dashed linked sessions, events).
  - `.apui-restricted-value` (an inline pill or a notice line) and `.apui-locked-field` (a read-only value in a sunken box with a lock and a "Set in config" badge, and the reason with the file and key as LTR code).
  - `.apui-truncate-middle` (the cut start, kept end, hidden label, a path left to right and isolated, the Tooltip part) and `.apui-condition-builder` (rows as a grid with one visible header row, stacked under 36rem, errors, the limit).
- manifest and testing: the LiveIndicator, EventLog, RestrictedValue, LockedField, TruncateMiddle and ConditionBuilder manifests with examples; Timeline's `sessions` variant, `days`, `headingLevel`, `linkedLabel` and parts, with a sessions example; the generated PHP and fixtures.
