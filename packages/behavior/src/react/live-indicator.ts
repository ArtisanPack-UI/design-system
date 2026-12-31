/**
 * `useLiveIndicator` for the React adapter (#179, D-078), on the same text
 * and announcement rules as the Alpine component. It returns the state and
 * the visible text, keeps the time current while it shows, and sends each
 * pause, failure and resume once to the page's Announcer from `ref` (the
 * bubbling `announce` event). It never owns a live region.
 *
 *   const ref = useRef<HTMLSpanElement>(null);
 *   const live = useLiveIndicator(ref, { state, updatedAt, retryIn });
 *   <span ref={ref} className="apui-live-indicator" data-scope="live-indicator" data-part="root" data-state={live.state}>
 *     <span data-scope="live-indicator" data-part="dot" aria-hidden="true" />
 *     <span data-scope="live-indicator" data-part="label">{live.label}</span>
 *   </span>
 *
 * The state it mounts with isn't announced: it's already on the page. The
 * time shows after mount, so a server render hydrates without a mismatch.
 */
import { type RefObject, useEffect, useRef, useState } from 'react';

import { announceFrom } from '../widgets/announcer';
import {
  createLiveIndicatorAnnouncer,
  liveIndicatorLabel,
  liveIndicatorRefresh,
  liveIndicatorState,
  liveIndicatorTicks,
  liveIndicatorTimestamp,
  type LiveIndicatorAnnouncer,
  type LiveIndicatorStrings,
  type LiveIndicatorState,
  type LiveIndicatorTime,
} from '../widgets/live-indicator';

/** Options for `useLiveIndicator`: the component's props. */
export interface UseLiveIndicatorOptions {
  /** The state. @defaultValue 'live' */
  state?: LiveIndicatorState;
  /** When the data on screen was last updated. */
  updatedAt?: LiveIndicatorTime;
  /** Seconds until the next try, for `error`. */
  retryIn?: number | null;
  /** BCP 47 locale for the relative time. */
  locale?: string;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string;
  /** Replacement strings. */
  strings?: LiveIndicatorStrings;
  /** Sends state changes to the page's Announcer. @defaultValue true */
  announce?: boolean;
}

/** What `useLiveIndicator` returns. */
export interface UseLiveIndicatorResult {
  /** The state, `live` for an unknown one. */
  state: LiveIndicatorState;
  /** The visible text. */
  label: string;
}

/** The text for a LiveIndicator, and its announcements. Timers stop on unmount. */
export function useLiveIndicator(
  ref: RefObject<HTMLElement | null>,
  options: UseLiveIndicatorOptions = {},
): UseLiveIndicatorResult {
  const state = liveIndicatorState(options.state);
  const time = liveIndicatorTimestamp(options.updatedAt);
  const [now, setNow] = useState<number | null>(null);
  const latest = useRef(options);
  latest.current = options;
  const announcer = useRef<LiveIndicatorAnnouncer | null>(null);

  useEffect(() => {
    if (!announcer.current) {
      announcer.current = createLiveIndicatorAnnouncer();
      announcer.current.assume(state);
      return;
    }
    const { retryIn, strings, locale, pluralLocale, announce } = latest.current;
    const message = announcer.current.update(state, { retryIn, strings, locale, pluralLocale });
    if (message && announce !== false && ref.current) announceFrom(ref.current, message);
  }, [state, ref]);

  // A new state or time restarts the clock, then it ticks while the time shows.
  useEffect(() => {
    setNow(Date.now());
    if (!liveIndicatorTicks(state, { updatedAt: time })) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      timer = setTimeout(() => {
        setNow(Date.now());
        tick();
      }, liveIndicatorRefresh(time));
    };
    tick();
    return () => clearTimeout(timer);
  }, [state, time]);

  return {
    state,
    label: liveIndicatorLabel(state, {
      updatedAt: now === null ? undefined : time,
      locale: options.locale,
      strings: options.strings,
      now: now ?? undefined,
    }),
  };
}
