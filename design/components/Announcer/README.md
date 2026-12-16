# Announcer

The page's one live region. Filter changes, refreshed headline numbers and status changes are read through it, once, as whole sentences; no widget has a live region of its own.

## Anatomy

Root `.apui-announcer`, visually hidden by the utilities layer, so it stays hidden in headless mode too (D-012). Each part carries `data-part`, scoped by `data-scope`, and each package also exposes it through `classes`. Parts: polite (role=status, aria-live=polite, aria-atomic=true) and assertive (aria-live=assertive, aria-atomic=true). Both render empty with the page, so the first message is read.

## Props

| Prop | Values | Default |
|---|---|---|
| `delay` | ms — Messages this close together are read as one utterance | 150 |
| `throttle` | ms — Least gap between two utterances of the same politeness | 0 |
| `clearAfter` | ms — Empties the region after speaking; 0 keeps it | 7000 |
| `listen` | window · none | window |

## Speaking

Any element dispatches a bubbling `announce` event, `detail: { message, politeness? }`: `announceFrom( element, message )` in React and Vue, `$dispatch( 'announce', { message } )` in Alpine, `$this->dispatch( 'announce', message: … )` from Livewire. The announcer listens on `window`, so events from teleported popovers and drawers reach it. With two announcers on a page the first one attached reads each event; the other stays quiet.

- Messages within `delay` are joined with a space and each is read once: "Filter added: Country is United States. Report updating."
- An identical message later is read again: the region empties, then refills 100 ms later.
- `assertive` is only for errors that need attention now ("Realtime can't update. Retrying in 10 seconds.").

## States

It has no visible states. The preview shows the regions outlined, for review only.

## Accessibility

- One per page, owned by the shell (ReportShell has it built in).
- Regions exist before anything is said; text is set on a fresh node so each message is a new utterance.
- The app decides what is worth saying: a filter change once, a ticking number only on a meaningful change (analytics: 20% and at least 5 visitors, at most once a minute), each status change once. A Read summary button gives the rest on request.
- Every message is one whole translatable sentence, never assembled from fragments.

## Do

- Dispatch from the control that caused the change, so the sentence names it: "Filter removed: Device is Mobile."
- Let numbers that update in place stay silent (Stat's `live`), and say the meaningful change once.

## Don’t

- Don't put `aria-live` on widgets, cards or tables.
- Don't announce every poll, every row or every keystroke.
