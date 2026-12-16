/**
 * Announcer (#175, D-073, G15): the page's one live region. A report shell
 * owns it, and everything else on the page asks it to speak, so a filter
 * change and the refreshed headline numbers are read once, as one sentence,
 * and no widget ever has a live region of its own.
 *
 * Markup, server-rendered so the regions exist before anything is said
 * (a live region added with its text is often not read):
 *
 *   <div class="apui-announcer" data-scope="announcer" data-part="root">
 *     <div data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true"></div>
 *     <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div>
 *   </div>
 *
 * Asking it to speak: any element dispatches a bubbling `announce` event,
 * `detail: { message, politeness? }` (`announceFrom()` does it). The
 * announcer listens on `window`, so events from teleported popovers and
 * drawers and Livewire's `$this->dispatch('announce', message: '…')` reach
 * it too. With several announcers on a page, the first one attached speaks
 * each event; the others ignore it.
 *
 * What it does with a message:
 * - Messages arriving within `delay` ms (default 150) of each other are read
 *   as one utterance, in order, joined with a space; a message repeated in
 *   that window is read once. So "Filter added: Country is United States."
 *   and "Report updating." become one sentence.
 * - An identical message said again later is read again: the region is
 *   emptied first and refilled a moment later.
 * - `throttle` (default 0) keeps utterances of the same politeness at least
 *   that many ms apart; what arrives meanwhile is read together afterwards.
 * - The region empties `clearAfter` ms later (default 7000), so reading the
 *   page doesn't find a stale sentence.
 * - `assertive` is for errors that need attention now; everything else,
 *   the default, is `polite`.
 *
 * Deciding *what* is worth saying stays with the app (analytics: visitors
 * right now only on a 20% change of at least 5, at most once a minute;
 * status changes once each). The announcer only says it well.
 *
 * The Alpine component is `apuiAnnouncer`; React and Vue have `useAnnouncer`.
 */

/** The `data-scope` the Announcer's parts carry. */
export const ANNOUNCER_SCOPE = 'announcer';

/** The event any element dispatches to have the page's announcer speak. */
export const ANNOUNCE_EVENT = 'announce';

/** How long messages are gathered into one utterance, in ms. */
export const ANNOUNCER_DELAY = 150;

/** How long a message stays in the region, in ms. */
export const ANNOUNCER_CLEAR_AFTER = 7000;

/** The pause between emptying the region and saying the same message again, in ms. */
export const ANNOUNCER_REPEAT_GAP = 100;

/** How urgently a message is read. */
export type AnnouncerPoliteness = 'polite' | 'assertive';

/** What an `announce` event carries. A bare string is read as `{ message }`. */
export interface AnnounceDetail {
  /** The sentence to read. Empty messages are ignored. */
  message: string;
  /** @defaultValue 'polite' */
  politeness?: AnnouncerPoliteness;
}

/** Options for `attachAnnouncer`. */
export interface AnnouncerOptions {
  /** Messages within this many ms are read together. @defaultValue 150 */
  delay?: number;
  /** The least time between two utterances of the same politeness, in ms. @defaultValue 0 */
  throttle?: number;
  /** Empties the region this many ms after speaking; 0 keeps the text. @defaultValue 7000 */
  clearAfter?: number;
  /**
   * Where to listen for `announce` events: `window` (the default), another
   * target, or `none` to speak only through `announce()`.
   */
  listen?: EventTarget | 'window' | 'none';
}

/** The controller `attachAnnouncer` returns. */
export interface Announcer {
  /** Queues a message, as an `announce` event would. */
  announce(message: string, options?: { politeness?: AnnouncerPoliteness }): void;
  /** Drops what's queued and empties both regions. */
  clear(): void;
  /** Stops listening and clears timers; the regions are emptied. */
  destroy(): void;
}

/** Events an announcer has already spoken, so a second announcer skips them. */
const spoken = new WeakSet<Event>();

/** A message's text with its whitespace collapsed, or '' when there's nothing to read. */
export function announcerText(message: unknown): string {
  if (typeof message !== 'string' && typeof message !== 'number') return '';
  return String(message).replace(/\s+/g, ' ').trim();
}

/** An `announce` event's detail, read leniently: a string, or `{ message, politeness }`. */
export function announceDetail(detail: unknown): Required<AnnounceDetail> | null {
  const raw =
    typeof detail === 'string' ? { message: detail } : (detail as Partial<AnnounceDetail> | null);
  if (!raw || typeof raw !== 'object') return null;
  const message = announcerText(raw.message);
  if (!message) return null;
  return { message, politeness: raw.politeness === 'assertive' ? 'assertive' : 'polite' };
}

/**
 * Asks the page's announcer to read `message`: dispatches a bubbling,
 * cancelable `announce` event from `target` (an element, or `window`).
 *
 * Returns whether an announcer heard it (the announcer calls
 * `preventDefault()` on events it speaks). A component with a fallback
 * region of its own (SaveStatus, DashboardGrid, the drag-and-drop engine)
 * writes there only when this returns `false`, so a page never has two
 * regions saying the same thing (D-073).
 */
export function announceFrom(
  target: EventTarget,
  message: string,
  politeness: AnnouncerPoliteness = 'polite',
): boolean {
  const event = new CustomEvent<AnnounceDetail>(ANNOUNCE_EVENT, {
    bubbles: true,
    cancelable: true,
    composed: true,
    detail: { message, politeness },
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

const number = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;

interface Channel {
  region: HTMLElement | null;
  queue: string[];
  gather?: ReturnType<typeof setTimeout>;
  repeat?: ReturnType<typeof setTimeout>;
  empty?: ReturnType<typeof setTimeout>;
  /** A repeated message waiting out the gap before it's said again. */
  pending?: string;
  /** What the region says now, '' when empty. */
  said: string;
  /** When the last utterance went out. */
  at: number;
}

/**
 * Attaches the announcer to its root, which holds the `polite` and
 * `assertive` region parts (a root that is itself a live region is used for
 * both). Returns the controller.
 */
export function attachAnnouncer(root: HTMLElement, options: AnnouncerOptions = {}): Announcer {
  const region = (part: AnnouncerPoliteness): HTMLElement | null =>
    root.querySelector<HTMLElement>(`[data-scope="${ANNOUNCER_SCOPE}"][data-part="${part}"]`) ??
    (root.hasAttribute('aria-live') ? root : null);

  const channels: Record<AnnouncerPoliteness, Channel> = {
    polite: { region: region('polite'), queue: [], said: '', at: -Infinity },
    assertive: { region: region('assertive'), queue: [], said: '', at: -Infinity },
  };
  const delay = () => number(options.delay, ANNOUNCER_DELAY);
  const throttle = () => number(options.throttle, 0);
  const clearAfter = () => number(options.clearAfter, ANNOUNCER_CLEAR_AFTER);

  const write = (channel: Channel, text: string) => {
    if (!channel.region || (!text && !channel.said)) return;
    // A fresh node each time, so the change is a new utterance.
    channel.region.replaceChildren(text ? channel.region.ownerDocument.createTextNode(text) : '');
    channel.said = text;
  };

  const speak = (channel: Channel) => {
    channel.gather = undefined;
    const wait = channel.at + throttle() - Date.now();
    if (wait > 0) {
      channel.gather = setTimeout(() => speak(channel), wait);
      return;
    }
    // A repeat still waiting out its gap isn't dropped: it leads the new utterance.
    const pending = channel.pending;
    const queued = pending
      ? [pending, ...channel.queue.filter((m) => m !== pending)]
      : channel.queue;
    const text = queued.join(' ');
    channel.queue = [];
    channel.pending = undefined;
    if (!text) return;
    channel.at = Date.now();
    clearTimeout(channel.empty);
    clearTimeout(channel.repeat);
    const settle = () => {
      channel.pending = undefined;
      write(channel, text);
      const after = clearAfter();
      if (after > 0) channel.empty = setTimeout(() => write(channel, ''), after);
    };
    if (channel.said === text) {
      // The same words again: empty the region, then say them, so they're read.
      write(channel, '');
      channel.pending = text;
      channel.repeat = setTimeout(settle, ANNOUNCER_REPEAT_GAP);
    } else {
      settle();
    }
  };

  const announce: Announcer['announce'] = (message, { politeness } = {}) => {
    const text = announcerText(message);
    if (!text) return;
    const channel = channels[politeness === 'assertive' ? 'assertive' : 'polite'];
    if (!channel.queue.includes(text)) channel.queue.push(text);
    if (channel.gather === undefined) channel.gather = setTimeout(() => speak(channel), delay());
  };

  const onAnnounce = (event: Event) => {
    if (spoken.has(event)) return;
    const detail = announceDetail((event as CustomEvent).detail);
    if (!detail) return;
    spoken.add(event);
    // Tells the dispatcher it was heard, so it skips its own fallback region.
    if (event.cancelable) event.preventDefault();
    announce(detail.message, { politeness: detail.politeness });
  };

  const target: EventTarget | null =
    options.listen === 'none'
      ? null
      : options.listen === undefined || options.listen === 'window'
        ? (root.ownerDocument.defaultView ?? null)
        : options.listen;
  target?.addEventListener(ANNOUNCE_EVENT, onAnnounce);

  const stop = (channel: Channel) => {
    clearTimeout(channel.gather);
    clearTimeout(channel.repeat);
    clearTimeout(channel.empty);
    channel.gather = undefined;
    channel.pending = undefined;
    channel.queue = [];
    write(channel, '');
  };

  return {
    announce,
    clear() {
      stop(channels.polite);
      stop(channels.assertive);
    },
    destroy() {
      target?.removeEventListener(ANNOUNCE_EVENT, onAnnounce);
      stop(channels.polite);
      stop(channels.assertive);
    },
  };
}
