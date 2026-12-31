/**
 * EventLog's controller (#180, G23, D-079): renders the store's rows into a
 * server-rendered shell and wires pausing. Every stack uses it (Alpine
 * `apuiEventLog`, React and Vue `useEventLog`), so the rows, their order,
 * grouping and timing are the same everywhere.
 *
 *   <div class="apui-event-log" data-scope="event-log" data-part="root">
 *     <div data-scope="event-log" data-part="toolbar">
 *       <p data-scope="event-log" data-part="status"></p>
 *       <button type="button" class="apui-button" data-variant="outline" data-color="neutral"
 *         data-size="xs" data-scope="event-log" data-part="pauseTrigger">
 *         <span data-scope="event-log" data-part="pauseIcon" aria-hidden="true">…pause svg…</span>
 *         <span data-scope="event-log" data-part="resumeIcon" aria-hidden="true">…play svg…</span>
 *         <span data-scope="event-log" data-part="pauseLabel">Pause updates</span>
 *       </button>
 *     </div>
 *     <button type="button" class="apui-button" data-variant="soft" data-color="primary" data-size="xs"
 *       data-scope="event-log" data-part="newTrigger" hidden>
 *       <span aria-hidden="true">…arrow-up svg…</span><span data-scope="event-log" data-part="newLabel"></span>
 *     </button>
 *     <ol data-scope="event-log" data-part="list" aria-label="Recent events, newest first"></ol>
 *     <p data-scope="event-log" data-part="empty">No events yet. …</p>
 *   </div>
 *
 * The controller owns the list's children: keep it `wire:ignore` in
 * Livewire, and never render children into it in React or Vue. A server can
 * render the first rows (`eventLogRows(entries)` gives them) in the same
 * markup; the controller takes them over by `data-id`. Each row:
 *
 *   <li data-part="item" data-id="e1" data-kind="event|group" data-type="pageview" data-new>
 *     <time data-part="time" datetime="…">1:46:05 PM</time>
 *     <span data-part="icon" aria-hidden="true">…</span>
 *     <span data-part="what"><strong data-part="label">Page view</strong> <bdi data-part="target">/pricing</bdi></span>
 *     <span data-part="meta"><bdi>US</bdi> · <bdi>Desktop</bdi></span>
 *   </li>
 *
 * All data is set as text (`textContent`); the only markup written is an
 * icon from the registry, which `registerIcons` vets.
 *
 * Pausing: hovering the list or the new-events button (a mouse or pen, not touch), or focus inside them
 * holds new rows back, as does the Pause button. Waiting rows show behind
 * "N new events · Show", which lets them in and hands focus to the Pause
 * button so it never drops to the page. The button's text and the root's
 * `data-paused` follow the state. `paused-change` (detail: boolean) bubbles
 * from the root when the Pause button, Show or `paused` changes the
 * user's pause.
 *
 * Feeding it: `push(entries)`, or a `event-log-push` event on `window` with
 * `detail: { entries, id? }` (Livewire: `$this->dispatch('event-log-push',
 * entries: $events, id: 'live-events')`); with `id`, only the log whose root
 * has that id takes it. The log never announces: it's a list, not a live
 * region (D-073 keeps announcements on the page's Announcer).
 */
import {
  createEventLog,
  eventLogClock,
  eventLogPlural,
  eventLogSpan,
  eventLogStatus,
  eventLogString,
  type EventLogEntry,
  type EventLogOptions,
  type EventLogRow,
  type EventLogState,
  type EventLogStore,
} from '../data/event-log';
import { iconSvg } from '../icons';

/** The `data-scope` EventLog's parts carry. */
export const EVENT_LOG_SCOPE = 'event-log';

/** The window event that feeds a log from the server. */
export const EVENT_LOG_PUSH_EVENT = 'event-log-push';

/** The controller's options: the store's, plus what the rows show. */
export interface EventLogControllerOptions extends EventLogOptions {
  /** Events to start with. */
  entries?: ReadonlyArray<EventLogEntry>;
  /** The user's pause, for a controlled log: true holds new rows as the Pause button does. */
  paused?: boolean;
  /** The IANA time zone the rows' times are in. @defaultValue the browser's */
  timeZone?: string;
  /** Take `event-log-push` events from `window`. @defaultValue true */
  listen?: boolean;
}

/** The controller. */
export interface EventLogController {
  readonly store: EventLogStore;
  /** Queues events; ids already taken in are skipped. */
  push(entries: EventLogEntry | ReadonlyArray<EventLogEntry>): void;
  /** Sets the user's pause, as the Pause button does, without firing `paused-change`. */
  setPaused(paused: boolean): void;
  /** Lets every waiting row in now. */
  showNew(): void;
  /** Changes options (strings, locale, cap, …) and redraws. */
  setOptions(options: Partial<EventLogControllerOptions>): void;
  destroy(): void;
}

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`[data-scope="${EVENT_LOG_SCOPE}"][data-part="${name}"]`);

function child(tag: string, name: string): HTMLElement {
  const el = document.createElement(tag);
  el.dataset.scope = EVENT_LOG_SCOPE;
  el.dataset.part = name;
  return el;
}

/** Attaches the controller to a rendered EventLog root. */
export function attachEventLog(
  root: HTMLElement,
  initial: EventLogControllerOptions = {},
): EventLogController {
  let options: EventLogControllerOptions = { ...initial };
  const store = createEventLog(options);
  const items = new Map<string, HTMLElement>();
  const doc = root.ownerDocument;
  const view = doc.defaultView;

  const list = () => part(root, 'list');
  const pauseTrigger = () => part(root, 'pauseTrigger');
  const newTrigger = () => part(root, 'newTrigger');

  function setText(el: HTMLElement | null, text: string): void {
    if (el && el.textContent !== text) el.textContent = text;
  }

  function fillItem(li: HTMLElement, row: EventLogRow): void {
    li.dataset.id = row.id;
    li.dataset.kind = row.kind;
    li.dataset.type = row.type;
    li.toggleAttribute('data-new', row.isNew);
    const stamp = `${row.time}|${row.count}|${row.label}|${options.locale ?? ''}|${options.timeZone ?? ''}`;
    if (li.dataset.stamp === stamp) return;
    li.dataset.stamp = stamp;
    li.replaceChildren();

    const time = child('time', 'time');
    time.setAttribute('datetime', new Date(row.time).toISOString());
    time.textContent = eventLogClock(row.time, options.locale, options.timeZone);

    const icon = child('span', 'icon');
    icon.setAttribute('aria-hidden', 'true');
    // Registry markup only: `iconSvg` returns a vetted body or nothing.
    if (row.icon) icon.innerHTML = iconSvg(row.icon);

    const what = child('span', 'what');
    const label = child('strong', 'label');
    label.textContent = row.label;
    what.append(label);
    if (row.target) {
      const target = child('bdi', 'target');
      target.textContent = row.target;
      what.append(' ', target);
    }

    const meta = child('span', 'meta');
    const facts =
      row.kind === 'group' ? [eventLogSpan(row, options.strings, options.locale)] : row.meta;
    facts.forEach((fact, index) => {
      if (index) meta.append(' · ');
      const bdi = document.createElement('bdi');
      bdi.textContent = fact;
      meta.append(bdi);
    });

    li.append(time, icon, what, meta);
  }

  function renderRows(rows: EventLogRow[]): void {
    const ol = list();
    if (!ol) return;
    const wanted = new Set(rows.map((row) => row.id));
    const active = doc.activeElement;
    let lostFocus = false;
    for (const [id, li] of items) {
      if (wanted.has(id)) continue;
      if (active && li.contains(active)) lostFocus = true;
      li.remove();
      items.delete(id);
    }
    let cursor: ChildNode | null = ol.firstChild;
    for (const row of rows) {
      let li = items.get(row.id);
      if (!li) {
        li = child('li', 'item');
        items.set(row.id, li);
      }
      fillItem(li, row);
      if (li !== cursor) ol.insertBefore(li, cursor);
      cursor = li.nextSibling;
    }
    if (lostFocus) pauseTrigger()?.focus();
  }

  function render(state: EventLogState): void {
    const byUser = state.pausedBy.includes('user');
    root.toggleAttribute('data-paused', state.paused);
    setText(
      part(root, 'status'),
      eventLogStatus(state, options.strings, options.locale, options.pluralLocale),
    );
    const button = pauseTrigger();
    button?.toggleAttribute('data-paused', byUser);
    setText(part(root, 'pauseLabel'), eventLogString(options.strings, byUser ? 'resume' : 'pause'));
    const show = newTrigger();
    if (show) {
      const hide = !(state.paused && state.pending > 0);
      if (hide && doc.activeElement === show) button?.focus();
      show.hidden = hide;
      setText(
        part(root, 'newLabel'),
        hide
          ? ''
          : eventLogPlural(
              options.strings,
              'showNew',
              state.pending,
              options.locale,
              {},
              options.pluralLocale,
            ),
      );
    }
    const ol = list();
    ol?.setAttribute('aria-label', eventLogString(options.strings, 'label'));
    const empty = part(root, 'empty');
    if (empty) empty.hidden = state.rows.length > 0;
    renderRows(state.rows);
  }

  function notify(paused: boolean): void {
    root.dispatchEvent(new CustomEvent('paused-change', { bubbles: true, detail: paused }));
  }

  function onClick(event: Event): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest(`[data-scope="${EVENT_LOG_SCOPE}"][data-part="pauseTrigger"]`)) {
      const byUser = store.getState().pausedBy.includes('user');
      if (byUser) store.resume('user');
      else store.pause('user');
      notify(!byUser);
      return;
    }
    if (target.closest(`[data-scope="${EVENT_LOG_SCOPE}"][data-part="newTrigger"]`)) {
      const byUser = store.getState().pausedBy.includes('user');
      // Focus first: the button hides once the rows are in.
      pauseTrigger()?.focus();
      store.showNew();
      if (byUser) notify(false);
    }
  }

  const inList = (node: unknown) => node instanceof Node && !!list()?.contains(node);
  // The "N new events" button sits outside the list: moving onto it keeps the hold, or it
  // would hide before the pointer or focus reached it.
  const held = (node: unknown) =>
    inList(node) ||
    (node instanceof Element &&
      !!node.closest(`[data-scope="${EVENT_LOG_SCOPE}"][data-part="newTrigger"]`) &&
      root.contains(node));

  function onPointerOver(event: PointerEvent): void {
    if (event.pointerType === 'touch' || !inList(event.target)) return;
    store.pause('pointer');
  }

  function onPointerOut(event: PointerEvent): void {
    if (!held(event.target) || held(event.relatedTarget)) return;
    store.resume('pointer');
  }

  function onFocusIn(event: FocusEvent): void {
    if (inList(event.target)) store.pause('focus');
  }

  function onFocusOut(event: FocusEvent): void {
    if (held(event.target) && !held(event.relatedTarget)) store.resume('focus');
  }

  function onPush(event: Event): void {
    const detail = (event as CustomEvent).detail as { id?: unknown; entries?: unknown } | null;
    if (!detail || typeof detail !== 'object' || !Array.isArray(detail.entries)) return;
    if (detail.id !== undefined && detail.id !== null && String(detail.id) !== root.id) return;
    store.push(detail.entries as EventLogEntry[]);
  }

  // Take over rows a server rendered (by data-id); anything else in the list goes.
  for (const node of [...(list()?.children ?? [])]) {
    const id =
      node instanceof HTMLElement && node.dataset.part === 'item' ? node.dataset.id : undefined;
    if (id && !items.has(id)) items.set(id, node as HTMLElement);
    else node.remove();
  }

  // Seed before subscribing, so a server's rows aren't cleared by the empty first state.
  // The first rows come in at once, as the server rendered them: not new, not grouped and
  // not counted toward the rate. A paused start keeps them shown and holds what comes later.
  if (options.entries?.length) store.seed(options.entries);
  if (options.paused) store.pause('user');
  const unsubscribe = store.subscribe(render);
  root.addEventListener('click', onClick);
  root.addEventListener('pointerover', onPointerOver);
  root.addEventListener('pointerout', onPointerOut);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  const listens = options.listen !== false;
  if (listens) view?.addEventListener(EVENT_LOG_PUSH_EVENT, onPush);

  render(store.getState());

  return {
    store,
    push: (entries) => store.push(entries),
    setPaused(paused) {
      if (paused) store.pause('user');
      else store.resume('user');
    },
    showNew: () => store.showNew(),
    setOptions(next) {
      options = { ...options, ...next };
      if (next.paused !== undefined) {
        if (next.paused) store.pause('user');
        else store.resume('user');
      }
      for (const li of items.values()) delete li.dataset.stamp;
      store.setOptions(next);
    },
    destroy() {
      unsubscribe();
      store.destroy();
      root.removeEventListener('click', onClick);
      root.removeEventListener('pointerover', onPointerOver);
      root.removeEventListener('pointerout', onPointerOut);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
      if (listens) view?.removeEventListener(EVENT_LOG_PUSH_EVENT, onPush);
      items.clear();
    },
  };
}
