/**
 * SaveStatus (#156): the autosave indicator every stack renders the same way.
 * Not a Zag machine: the states, their icons and text, the relative "Saved 2
 * minutes ago" time, and the announcer that decides what a screen reader
 * hears.
 *
 * The status is `idle`, `saving`, `saved`, `offline`, `error` or `conflict`.
 * A component shows it as `data-state`, with the state's icon and text. The
 * announcer's message goes to the page's Announcer (D-073), as a bubbling
 * `announce` event from the root; only when no Announcer heard it does it go
 * into the component's own visually hidden live region (role=status), the
 * fallback for pages without one. The visible text is never the live region: it changes every few seconds
 * while someone types ("Saving…", "Saved", the time), and reading all of
 * that out would drown the typing.
 *
 * What gets announced:
 * - `idle` and `saving` never are. `idle` forgets what was said, so the next
 *   save after it is announced again.
 * - Every other state is announced when its message differs from the last
 *   one announced. So "Saved" is said once, not after every autosave, and
 *   is said again once an error, offline or conflict announcement has gone
 *   out. The message leaves out the time and the queued count, which change
 *   on their own.
 * - Announcements are at least `throttle` ms apart (default 2000). A newer
 *   one replaces one still waiting, and going back to `saving` drops it, so
 *   a quick saving → saved → saving cycle says nothing new.
 * - The region empties `clearAfter` ms later (default 5000), so reading the
 *   page doesn't find a stale message.
 *
 *   const announcer = createSaveStatusAnnouncer({ announceFrom: root, onMessage: (text) => render(text) });
 *   announcer.update('saved', saveStatusMessage('saved'));
 *   announcer.destroy();
 *
 * The Alpine component is `apuiSaveStatus`; React and Vue have `useSaveStatus`.
 */
import { normalizeLocale, pluralForm } from '../i18n';

import { announceFrom } from './announcer';

/** The `data-scope` SaveStatus's parts carry. */
export const SAVE_STATUS_SCOPE = 'save-status';

/** The states, in the order the docs list them. */
export const SAVE_STATUS_STATES = [
  'idle',
  'saving',
  'saved',
  'offline',
  'error',
  'conflict',
] as const;

/** A save's state, shown as `data-state`. */
export type SaveStatusState = (typeof SAVE_STATUS_STATES)[number];

/** The icon each state shows, from the default icon set. */
export const SAVE_STATUS_ICONS: Readonly<Record<SaveStatusState, string>> = Object.freeze({
  idle: 'cloud-check',
  saving: 'loader-circle',
  saved: 'check',
  offline: 'cloud-off',
  error: 'circle-alert',
  conflict: 'triangle-alert',
});

/** The minimum time between two announcements, in ms. */
export const SAVE_STATUS_THROTTLE = 2000;

/** How long an announcement stays in the live region, in ms. */
export const SAVE_STATUS_CLEAR_AFTER = 5000;

/** How often the relative time is refreshed, in ms. */
export const SAVE_STATUS_REFRESH = 30_000;

/** Under this age, in seconds, a save reads as "just now". */
const JUST_NOW = 45;

/**
 * The built-in strings. Translate them through `strings`. `{time}` is the
 * relative time and `{count}` the number of changes waiting.
 */
export const SAVE_STATUS_STRINGS = {
  /** Nothing has changed since the page loaded. */
  idle: 'All changes saved',
  /** A save is in flight. */
  saving: 'Saving…',
  /** Saved, with no time given; also what's announced for every save. */
  saved: 'Saved',
  /** Saved, with the time. */
  savedAt: 'Saved {time}',
  /** The time of a save under a minute old. */
  justNow: 'just now',
  /** Offline, with nothing waiting. */
  offline: 'Offline',
  /** Offline, with one change waiting. */
  queuedOne: 'Offline · {count} change waiting',
  /** Offline, with more than one change waiting. */
  queued: 'Offline · {count} changes waiting',
  /** The last save failed. */
  error: "Couldn't save",
  /** Someone else changed it, so this copy can't be saved over theirs. */
  conflict: 'Changed elsewhere',
} as const;

/**
 * The queued count's other plural forms, for languages that need them
 * (`Intl.PluralRules` categories zero, two, few and many). Each falls back
 * to `queued` when unset.
 */
export type SaveStatusPluralLabel = 'queuedZero' | 'queuedTwo' | 'queuedFew' | 'queuedMany';

/** Replacement strings, by name. */
export type SaveStatusStrings = Partial<
  Record<keyof typeof SAVE_STATUS_STRINGS | SaveStatusPluralLabel, string>
>;

/** The label for each plural category of the queued count. */
const QUEUED_BY_CATEGORY: Record<
  Intl.LDMLPluralRule,
  keyof typeof SAVE_STATUS_STRINGS | SaveStatusPluralLabel
> = {
  zero: 'queuedZero',
  one: 'queuedOne',
  two: 'queuedTwo',
  few: 'queuedFew',
  many: 'queuedMany',
  other: 'queued',
};

/** The longest delay `setTimeout` honors; longer ones fire at once. */
const MAX_DELAY = 2_147_483_647;

/** When the last save finished: a `Date`, epoch milliseconds or an ISO 8601 string. */
export type SaveStatusTime = Date | number | string | null | undefined;

/** What a state's text depends on besides the state. */
export interface SaveStatusTextOptions {
  /** When the last save finished, for `saved`. */
  savedAt?: SaveStatusTime;
  /** How many changes are waiting, for `offline`. */
  queued?: number | string | null;
  /** Replaces the state's text, such as the reason a save failed. Not for `idle` or `saving`. */
  message?: string | null;
  /** BCP 47 locale for the relative time. Defaults to the browser's. */
  locale?: string | null;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string | null;
  /** Replacement strings. */
  strings?: SaveStatusStrings | null;
  /** The current time in ms, for tests and server renders. Defaults to now. */
  now?: number;
}

/** A known state, else `idle`. */
export function saveStatusState(value: unknown): SaveStatusState {
  return (SAVE_STATUS_STATES as readonly unknown[]).includes(value)
    ? (value as SaveStatusState)
    : 'idle';
}

/** A string, or the built-in one when the caller's is unset or empty. */
function label(
  strings: SaveStatusStrings | null | undefined,
  name: keyof typeof SAVE_STATUS_STRINGS,
) {
  const text = strings?.[name];
  return typeof text === 'string' && text !== '' ? text : SAVE_STATUS_STRINGS[name];
}

/** The queued count's text in the locale's plural form, falling back to `queued`. */
function queuedLabel(count: number, options: SaveStatusTextOptions): string {
  const { strings } = options;
  const locale = safeLocale(options.locale);
  const language = safeLocale(options.pluralLocale) ?? locale;
  const name = QUEUED_BY_CATEGORY[new Intl.PluralRules(language).select(count)];
  const own = strings?.[name];
  const base = strings?.queued;
  const text =
    typeof own === 'string' && own !== ''
      ? own
      : typeof base === 'string' && base !== ''
        ? base
        : name === 'queuedOne'
          ? SAVE_STATUS_STRINGS.queuedOne
          : SAVE_STATUS_STRINGS.queued;
  return fill(pluralForm(text, count, language), {
    count: new Intl.NumberFormat(locale).format(count),
  });
}

/** Fills `{name}` placeholders. */
function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
  );
}

/** The furthest a `Date` reaches from the epoch, in ms. */
const MAX_TIME = 8.64e15;

/** A time a `Date` can hold, else `null`. */
function inDateRange(time: number): number | null {
  return Number.isFinite(time) && Math.abs(time) <= MAX_TIME ? time : null;
}

/** A time as epoch ms, or `null` when it isn't one (outside a `Date`'s range included). */
export function saveStatusTimestamp(value: SaveStatusTime): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return inDateRange(value.getTime());
  if (typeof value === 'number') return inDateRange(value);
  const text = String(value).trim();
  // A bare number in an attribute is epoch milliseconds.
  if (/^\d+$/.test(text)) return inDateRange(Number(text));
  return inDateRange(Date.parse(text));
}

/** The number of changes waiting, as a whole, non-negative number. */
export function saveStatusQueued(value: unknown): number {
  const count = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof count === 'number' && Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

/** A locale `Intl` accepts, else `undefined` (the browser's). */
function safeLocale(locale: string | null | undefined): string | undefined {
  const tag = normalizeLocale(locale);
  if (!tag) return undefined;
  try {
    return Intl.RelativeTimeFormat.supportedLocalesOf(tag).length > 0 &&
      Intl.PluralRules.supportedLocalesOf(tag).length > 0
      ? tag
      : undefined;
  } catch {
    return undefined;
  }
}

/** Whole calendar days between two times, in the local time zone. */
function calendarDays(from: number, to: number): number {
  const start = new Date(from);
  const end = new Date(to);
  const startDay = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endDay - startDay) / 86_400_000);
}

/**
 * How long ago a save was, in the locale: "just now" under 45 seconds, then
 * minutes, hours under a day, then calendar days, weeks, months and years
 * ("2 minutes ago", "yesterday", "last week"). A time in the
 * future (a clock ahead of this one) reads as just now. Empty for no time.
 */
export function saveStatusTime(
  savedAt: SaveStatusTime,
  options: SaveStatusTextOptions = {},
): string {
  const time = saveStatusTimestamp(savedAt);
  if (time === null) return '';
  const now = options.now ?? Date.now();
  const seconds = Math.max(0, Math.round((now - time) / 1000));
  if (seconds < JUST_NOW) return label(options.strings, 'justNow');
  const format = new Intl.RelativeTimeFormat(safeLocale(options.locale), { numeric: 'auto' });
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return format.format(-Math.max(1, minutes), 'minute');
  if (minutes < 24 * 60)
    return format.format(-Math.min(23, Math.max(1, Math.round(minutes / 60))), 'hour');
  const days = Math.max(1, calendarDays(time, now));
  if (days < 7) return format.format(-days, 'day');
  if (days < 30) return format.format(-Math.round(days / 7), 'week');
  if (days < 365) return format.format(-Math.max(1, Math.round(days / 30)), 'month');
  return format.format(-Math.round(days / 365), 'year');
}

/**
 * The text shown for a state: "Saved 2 minutes ago", "Offline · 3 changes
 * waiting", or `message` in its place for any state but `idle` and `saving`.
 */
export function saveStatusLabel(state: unknown, options: SaveStatusTextOptions = {}): string {
  const status = saveStatusState(state);
  const { strings } = options;
  if (status !== 'idle' && status !== 'saving' && options.message) return options.message;
  if (status === 'saved') {
    const time = saveStatusTime(options.savedAt, options);
    return time === '' ? label(strings, 'saved') : fill(label(strings, 'savedAt'), { time });
  }
  if (status === 'offline') {
    const count = saveStatusQueued(options.queued);
    if (count === 0) return label(strings, 'offline');
    return queuedLabel(count, options);
  }
  return label(strings, status);
}

/**
 * What the live region says for a state: empty for `idle` and `saving`,
 * "Saved" without the time and "Offline" without the count, so the time
 * ticking over or another change queuing up is never news. `error` and
 * `conflict` say what they show; `message` replaces any of them.
 */
export function saveStatusMessage(state: unknown, options: SaveStatusTextOptions = {}): string {
  const status = saveStatusState(state);
  if (status === 'idle' || status === 'saving') return '';
  return options.message || label(options.strings, status);
}

/** Whether the visible text changes as time passes, so it needs refreshing. */
export function saveStatusTicks(state: unknown, options: SaveStatusTextOptions = {}): boolean {
  return (
    saveStatusState(state) === 'saved' &&
    !options.message &&
    saveStatusTimestamp(options.savedAt) !== null
  );
}

/** A delay as a whole, non-negative number of ms; the fallback for anything else. */
export function saveStatusDelay(value: unknown, fallback: number): number {
  const delay = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof delay === 'number' && Number.isFinite(delay) && delay >= 0
    ? Math.min(Math.round(delay), MAX_DELAY)
    : fallback;
}

/** Options for {@link createSaveStatusAnnouncer}. */
export interface SaveStatusAnnouncerOptions {
  /** The minimum time between two announcements, in ms. @defaultValue 2000 */
  throttle?: number;
  /** How long a message stays in the live region, in ms. @defaultValue 5000 */
  clearAfter?: number;
  /**
   * Where each message is dispatched from as a bubbling `announce` event,
   * for the page's Announcer (D-073): the root element, or a getter for it.
   * When an Announcer hears it, the component's own region stays empty.
   * Unset, every message goes to `onMessage`.
   */
  announceFrom?: EventTarget | null | (() => EventTarget | null | undefined);
  /**
   * Called with the component's own live region's new text: a message no
   * Announcer heard, or `''` to empty it.
   */
  onMessage: (message: string) => void;
  /** The clock, for tests. Defaults to `Date.now`. */
  now?: () => number;
}

/** The announcer {@link createSaveStatusAnnouncer} returns. */
export interface SaveStatusAnnouncer {
  /** The message said last and not yet cleared (through the Announcer or the own region). */
  readonly message: string;
  /** Takes a new state and its message (from {@link saveStatusMessage}). */
  update(state: unknown, message: string): void;
  /**
   * Records a state as already known without announcing it, such as the one
   * the page loaded with: it's on the page, so it isn't news.
   */
  assume(state: unknown, message: string): void;
  /** Clears the timers. Call it when the component unmounts. */
  destroy(): void;
}

/**
 * Decides what the live region says, and when, for a stream of states (see
 * the rules at the top of this file). Calling `update` with the same state
 * and message again, as a re-render does, changes nothing.
 */
export function createSaveStatusAnnouncer(
  options: SaveStatusAnnouncerOptions,
): SaveStatusAnnouncer {
  const clock = options.now ?? (() => Date.now());
  let message = '';
  /** The last message announced, until `idle` forgets it. */
  let last = '';
  /** When the last announcement reached the region, or -Infinity. */
  let lastAt = Number.NEGATIVE_INFINITY;
  let pending: string | null = null;
  /** A message waiting to go back into a region that had to be emptied first. */
  let repeating: string | null = null;
  let sendTimer: ReturnType<typeof setTimeout> | undefined;
  let clearTimer: ReturnType<typeof setTimeout> | undefined;
  let repeatTimer: ReturnType<typeof setTimeout> | undefined;

  const throttle = () => saveStatusDelay(options.throttle, SAVE_STATUS_THROTTLE);
  const clearAfter = () => saveStatusDelay(options.clearAfter, SAVE_STATUS_CLEAR_AFTER);

  /** Whether the page's Announcer heard `text`. */
  const heard = (text: string): boolean => {
    const source = options.announceFrom;
    const target = typeof source === 'function' ? source() : source;
    return target ? announceFrom(target, text) : false;
  };
  const set = (text: string) => {
    if (text === message) return;
    message = text;
    // The Announcer speaks it; the own region is only the fallback.
    options.onMessage(text !== '' && heard(text) ? '' : text);
  };
  const stop = (timer: ReturnType<typeof setTimeout> | undefined) => {
    if (timer !== undefined) clearTimeout(timer);
    return undefined;
  };
  const drop = () => {
    sendTimer = stop(sendTimer);
    pending = null;
  };
  const dropRepeat = () => {
    repeatTimer = stop(repeatTimer);
    repeating = null;
  };

  const send = (text: string) => {
    drop();
    dropRepeat();
    clearTimer = stop(clearTimer);
    const show = () => {
      // The throttle runs from when the region changes, not when it was scheduled.
      last = text;
      lastAt = clock();
      set(text);
      const after = clearAfter();
      if (after > 0) {
        clearTimer = setTimeout(() => {
          clearTimer = undefined;
          set('');
        }, after);
      }
    };
    if (message === text) {
      // The region still holds this text (idle forgot it, the region didn't):
      // empty it first, or a screen reader hears no change.
      set('');
      repeating = text;
      repeatTimer = setTimeout(() => {
        repeatTimer = undefined;
        repeating = null;
        show();
      }, 100);
    } else {
      show();
    }
  };

  return {
    get message() {
      return message;
    },
    update(state, text) {
      const status = saveStatusState(state);
      if (status === 'idle') {
        drop();
        dropRepeat();
        last = '';
        return;
      }
      if (status === 'saving' || text === '') {
        drop();
        dropRepeat();
        return;
      }
      // The same message is already on its way back into the region.
      if (text === repeating) {
        drop();
        return;
      }
      dropRepeat();
      if (text === last) {
        // Back to what was last said: a waiting announcement is now old news.
        drop();
        return;
      }
      if (text === pending) return;
      drop();
      const wait = lastAt + throttle() - clock();
      if (wait <= 0) {
        send(text);
        return;
      }
      pending = text;
      sendTimer = setTimeout(() => {
        sendTimer = undefined;
        if (pending !== null) send(pending);
      }, wait);
    },
    assume(state, text) {
      drop();
      dropRepeat();
      const status = saveStatusState(state);
      if (status === 'idle') last = '';
      else if (status !== 'saving' && text !== '') last = text;
    },
    destroy() {
      drop();
      dropRepeat();
      clearTimer = stop(clearTimer);
    },
  };
}
