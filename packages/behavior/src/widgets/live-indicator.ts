/**
 * LiveIndicator (#179, D-078): the status of a page or widget that updates on
 * its own, such as Realtime. A dot and one line of text: "Live · updated 3s
 * ago", "Paused", "Live · paused while this tab is hidden", "Live ·
 * updating…" and, after a failed update, "Live · last updated 45s ago" with
 * the age of the numbers still on screen. Not a Zag machine.
 *
 * The state is `live`, `paused` (paused by the reader, or after being idle),
 * `hidden` (paused because the tab is hidden), `updating` or `error`. A
 * component shows it as `data-state` and keeps the time current.
 *
 * It owns no live region (D-073). A change the reader should hear is sent once
 * through the page's Announcer, as a bubbling `announce` event from the root:
 * - paused: "Live updates paused."
 * - error: "Live updates failed. Retrying in 10 seconds." (`retryIn`)
 * - back to live or updating after paused or error: "Live updates resumed."
 * `hidden` is never announced (the reader has left the tab) and doesn't count
 * as a change, so error → hidden → live still says "resumed". `updating` and
 * a new time never are. The state the page loads with is already on screen,
 * so it isn't announced either.
 *
 *   const live = attachLiveIndicator(root, { locale: 'en' });
 *   root.dataset.state = 'error'; // or live.update({ state: 'error', retryIn: 10 })
 *   live.destroy();
 *
 * The Alpine component is `apuiLiveIndicator`; React and Vue have
 * `useLiveIndicator`.
 */
import { normalizeLocale, pluralForm } from '../i18n';
import { announceFrom } from './announcer';
import { saveStatusTimestamp, type SaveStatusTime } from './save-status';

/** The `data-scope` LiveIndicator's parts carry. */
export const LIVE_INDICATOR_SCOPE = 'live-indicator';

/** The states, in the order the docs list them. */
export const LIVE_INDICATOR_STATES = ['live', 'paused', 'hidden', 'updating', 'error'] as const;

/** A live view's state, shown as `data-state`. */
export type LiveIndicatorState = (typeof LIVE_INDICATOR_STATES)[number];

/** When the data on screen was last updated: a `Date`, epoch milliseconds or an ISO 8601 string. */
export type LiveIndicatorTime = SaveStatusTime;

/**
 * The built-in strings. Translate them through `strings`. `{time}` is the
 * relative time and `{seconds}` the wait before the next try.
 */
export const LIVE_INDICATOR_STRINGS = {
  /** Live, with no time yet. */
  live: 'Live',
  /** Live, with the time of the last update. */
  liveAt: 'Live · updated {time}',
  /** Paused by the reader, or after being idle, with no time. */
  paused: 'Paused',
  /** Paused, with the age of the data on screen. */
  pausedAt: 'Paused · updated {time}',
  /** Paused because the tab is hidden. */
  hidden: 'Live · paused while this tab is hidden',
  /** An update is on its way, such as when the tab comes back. */
  updating: 'Live · updating…',
  /** The last update failed, with no time. */
  error: "Couldn't update",
  /** The last update failed: the age of the data still on screen. */
  errorAt: 'Live · last updated {time}',
  /** The time of an update under 2 seconds old. */
  justNow: 'just now',
  /** Announced when updates pause. */
  announcePaused: 'Live updates paused.',
  /** Announced when updates start again after a pause or an error. */
  announceResumed: 'Live updates resumed.',
  /** Announced when an update fails and another is coming. A translation may hold more plural forms separated by `|` (D-093). */
  announceError: 'Live updates failed. Retrying in {seconds} seconds.',
  /** `announceError` when the seconds are one (the locale's `one` plural category). */
  announceErrorOne: 'Live updates failed. Retrying in {seconds} second.',
  /** Announced when an update fails, with no retry time. */
  announceErrorNow: 'Live updates failed.',
} as const;

/** Replacement strings, by name. */
export type LiveIndicatorStrings = Partial<Record<keyof typeof LIVE_INDICATOR_STRINGS, string>>;

/** What a state's text depends on besides the state. */
export interface LiveIndicatorTextOptions {
  /** When the data on screen was last updated. */
  updatedAt?: LiveIndicatorTime;
  /** BCP 47 locale for the relative time. Defaults to the browser's. */
  locale?: string | null;
  /** Replacement strings. */
  strings?: LiveIndicatorStrings | null;
  /** The current time in ms, for tests and server renders. Defaults to now. */
  now?: number;
}

/** Under this age, in seconds, an update reads as "just now". */
const JUST_NOW = 2;

/** A known state, else `live`. */
export function liveIndicatorState(value: unknown): LiveIndicatorState {
  return (LIVE_INDICATOR_STATES as readonly unknown[]).includes(value)
    ? (value as LiveIndicatorState)
    : 'live';
}

/** When the data was last updated, as epoch ms, or `null`. */
export function liveIndicatorTimestamp(value: LiveIndicatorTime): number | null {
  return saveStatusTimestamp(value);
}

/** Seconds until the next try, as a whole, non-negative number, or `null`. */
export function liveIndicatorRetryIn(value: unknown): number | null {
  const seconds = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0
    ? Math.round(seconds)
    : null;
}

/** A string, or the built-in one when the caller's is unset or empty. */
function label(
  strings: LiveIndicatorStrings | null | undefined,
  name: keyof typeof LIVE_INDICATOR_STRINGS,
): string {
  const text = strings?.[name];
  return typeof text === 'string' && text !== '' ? text : LIVE_INDICATOR_STRINGS[name];
}

/** Fills `{name}` placeholders. */
function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
  );
}

/**
 * The failed-update announcement in the seconds' plural form. The caller's
 * own forms win, and the English `announceErrorOne` never shadows a
 * translated `announceError`.
 */
function retryText(seconds: number, options: LiveIndicatorOptions): string {
  const { strings } = options;
  const locale = safeLocale(options.locale);
  const language = safeLocale(options.pluralLocale) ?? locale;
  const own = (name: 'announceError' | 'announceErrorOne') => {
    const value = strings?.[name];
    return typeof value === 'string' && value !== '' ? value : undefined;
  };
  const text =
    new Intl.PluralRules(language).select(seconds) === 'one'
      ? (own('announceErrorOne') ?? own('announceError') ?? LIVE_INDICATOR_STRINGS.announceErrorOne)
      : (own('announceError') ?? LIVE_INDICATOR_STRINGS.announceError);
  return fill(pluralForm(text, seconds, language), {
    seconds: new Intl.NumberFormat(locale).format(seconds),
  });
}

/** A locale `Intl` accepts, else `undefined` (the browser's). */
function safeLocale(locale: string | null | undefined): string | undefined {
  const tag = normalizeLocale(locale);
  if (!tag) return undefined;
  try {
    return Intl.RelativeTimeFormat.supportedLocalesOf(tag).length > 0 ? tag : undefined;
  } catch {
    return undefined;
  }
}

/**
 * How long ago the data was updated, short, in the locale: "just now" under 2
 * seconds, then seconds, minutes, hours and days in `Intl`'s narrow style
 * ("3s ago", "4m ago" in English). A time ahead of this clock reads as just
 * now. Empty for no time.
 */
export function liveIndicatorTime(
  updatedAt: LiveIndicatorTime,
  options: LiveIndicatorTextOptions = {},
): string {
  const time = liveIndicatorTimestamp(updatedAt);
  if (time === null) return '';
  const now = options.now ?? Date.now();
  const seconds = Math.max(0, Math.floor((now - time) / 1000));
  if (seconds < JUST_NOW) return label(options.strings, 'justNow');
  const format = new Intl.RelativeTimeFormat(safeLocale(options.locale), {
    numeric: 'always',
    style: 'narrow',
  });
  if (seconds < 60) return format.format(-seconds, 'second');
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return format.format(-minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return format.format(-hours, 'hour');
  return format.format(-Math.floor(hours / 24), 'day');
}

/** Whether a state's text shows the time, so it needs refreshing. */
export function liveIndicatorTicks(
  state: LiveIndicatorState,
  options: Pick<LiveIndicatorTextOptions, 'updatedAt'> = {},
): boolean {
  return (
    (state === 'live' || state === 'paused' || state === 'error') &&
    liveIndicatorTimestamp(options.updatedAt) !== null
  );
}

/**
 * How long until the time's text changes, in ms: every second under a
 * minute, then every 30 seconds.
 */
export function liveIndicatorRefresh(updatedAt: LiveIndicatorTime, now = Date.now()): number {
  const time = liveIndicatorTimestamp(updatedAt);
  if (time === null) return 30_000;
  return now - time < 60_000 ? 1000 : 30_000;
}

/** The visible text for a state: "Live · updated 3s ago", "Paused", "Live · updating…"… */
export function liveIndicatorLabel(
  state: LiveIndicatorState,
  options: LiveIndicatorTextOptions = {},
): string {
  const time = liveIndicatorTime(options.updatedAt, options);
  switch (state) {
    case 'hidden':
      return label(options.strings, 'hidden');
    case 'updating':
      return label(options.strings, 'updating');
    case 'paused':
      return time
        ? fill(label(options.strings, 'pausedAt'), { time })
        : label(options.strings, 'paused');
    case 'error':
      return time
        ? fill(label(options.strings, 'errorAt'), { time })
        : label(options.strings, 'error');
    default:
      return time
        ? fill(label(options.strings, 'liveAt'), { time })
        : label(options.strings, 'live');
  }
}

/** What a state means for announcements: running, paused, failing, or no change (hidden). */
type Condition = 'running' | 'paused' | 'error' | null;

function condition(state: LiveIndicatorState): Condition {
  if (state === 'paused') return 'paused';
  if (state === 'error') return 'error';
  if (state === 'hidden') return null;
  return 'running';
}

/** Decides what a state change announces: each pause, failure and resume once. */
export interface LiveIndicatorAnnouncer {
  /** Takes a state as already known, without announcing it: the one the page loads with. */
  assume(state: LiveIndicatorState): void;
  /** The message for a new state, or `''` when nothing should be said. */
  update(
    state: LiveIndicatorState,
    options?: {
      retryIn?: number | null;
      strings?: LiveIndicatorStrings | null;
      locale?: string | null;
      pluralLocale?: string | null;
    },
  ): string;
}

/** A fresh announcement tracker (see the module notes for its rules). */
export function createLiveIndicatorAnnouncer(): LiveIndicatorAnnouncer {
  let last: Condition = null;
  return {
    assume(state) {
      last = condition(state) ?? 'running';
    },
    update(state, options = {}) {
      const next = condition(state);
      if (next === null || next === last) return '';
      const previous = last;
      last = next;
      if (next === 'paused') return label(options.strings, 'announcePaused');
      if (next === 'error') {
        const seconds = liveIndicatorRetryIn(options.retryIn);
        return seconds === null
          ? label(options.strings, 'announceErrorNow')
          : retryText(seconds, options);
      }
      // Running again: only worth saying after a pause or a failure.
      return previous === 'paused' || previous === 'error'
        ? label(options.strings, 'announceResumed')
        : '';
    },
  };
}

/** Options for `attachLiveIndicator`. */
export interface LiveIndicatorOptions {
  /** BCP 47 locale for the relative time. */
  locale?: string | null;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string | null;
  /** Replacement strings. */
  strings?: LiveIndicatorStrings | null;
  /** Sends state changes to the page's Announcer. @defaultValue true */
  announce?: boolean;
}

/** What `update()` writes besides the options. */
export interface LiveIndicatorUpdate extends LiveIndicatorOptions {
  /** The new state. */
  state?: LiveIndicatorState;
  /** When the data on screen was last updated. */
  updatedAt?: LiveIndicatorTime;
  /** Seconds until the next try, for `error`. */
  retryIn?: number | null;
}

/** The controller `attachLiveIndicator` returns. */
export interface LiveIndicatorController {
  /** Writes a new state, time or retry to the root, as a server render would, and new options. */
  update(next: LiveIndicatorUpdate): void;
  /** The visible text right now. */
  readonly label: string;
  /** Stops the clock and the observer. */
  destroy(): void;
}

/** The attributes the state lives in. */
const ATTRIBUTES = ['data-state', 'data-updated-at', 'data-retry-in'];

/**
 * Keeps a server- or framework-rendered LiveIndicator current: reads
 * `data-state`, `data-updated-at` and `data-retry-in` from the root (and sees
 * them change, as a Livewire morph changes them), writes the label part's
 * text, refreshes the time while it shows, and announces each pause, failure
 * and resume once through the bubbling `announce` event.
 */
export function attachLiveIndicator(
  root: HTMLElement,
  options: LiveIndicatorOptions = {},
): LiveIndicatorController {
  let settings: LiveIndicatorOptions = { ...options };
  const announcer = createLiveIndicatorAnnouncer();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;
  const view = root.ownerDocument.defaultView;

  const state = () => liveIndicatorState(root.getAttribute('data-state'));
  const updatedAt = () => root.getAttribute('data-updated-at');
  const labelPart = () =>
    root.querySelector<HTMLElement>(`[data-scope="${LIVE_INDICATOR_SCOPE}"][data-part="label"]`);
  const text = () =>
    liveIndicatorLabel(state(), {
      updatedAt: updatedAt(),
      locale: settings.locale,
      strings: settings.strings,
    });

  function render(): void {
    const part = labelPart();
    const next = text();
    if (part && part.textContent !== next) part.textContent = next;
  }

  function schedule(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (destroyed || !liveIndicatorTicks(state(), { updatedAt: updatedAt() })) return;
    timer = setTimeout(() => {
      timer = undefined;
      render();
      schedule();
    }, liveIndicatorRefresh(updatedAt()));
  }

  function changed(): void {
    render();
    schedule();
    const message = announcer.update(state(), {
      retryIn: liveIndicatorRetryIn(root.getAttribute('data-retry-in')),
      strings: settings.strings,
      locale: settings.locale,
      pluralLocale: settings.pluralLocale,
    });
    if (message && settings.announce !== false) announceFrom(root, message);
  }

  announcer.assume(state());
  render();
  schedule();

  const MutationObserverCtor = view?.MutationObserver ?? globalThis.MutationObserver;
  const observer = MutationObserverCtor ? new MutationObserverCtor(changed) : undefined;
  observer?.observe(root, { attributes: true, attributeFilter: ATTRIBUTES });

  const write = (name: string, value: string | null) => {
    if (value === null) root.removeAttribute(name);
    else if (root.getAttribute(name) !== value) root.setAttribute(name, value);
  };

  return {
    update(next) {
      if (destroyed) return;
      const { state: nextState, updatedAt: nextTime, retryIn, ...rest } = next;
      settings = { ...settings, ...rest };
      if (nextState !== undefined) write('data-state', liveIndicatorState(nextState));
      if (nextTime !== undefined) {
        const time = liveIndicatorTimestamp(nextTime);
        write('data-updated-at', time === null ? null : new Date(time).toISOString());
      }
      if (retryIn !== undefined) {
        const seconds = liveIndicatorRetryIn(retryIn);
        write('data-retry-in', seconds === null ? null : String(seconds));
      }
      // Attribute changes reach `changed` through the observer; apply now so the
      // caller sees the result, and drop the records so nothing runs twice.
      observer?.takeRecords();
      changed();
    },
    get label() {
      return text();
    },
    destroy() {
      destroyed = true;
      observer?.disconnect();
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    },
  };
}
