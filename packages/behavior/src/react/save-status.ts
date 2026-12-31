/**
 * `useSaveStatus` for the React adapter (#156), on the same text, icons and
 * announcer as the Alpine component, so SaveStatus reads and announces the
 * same in every stack.
 *
 *   const save = useSaveStatus({ status, savedAt, queued });
 *   <span className="apui-save-status" data-state={save.status}>
 *     <span data-scope="save-status" data-part="icon" dangerouslySetInnerHTML={{ __html: iconSvg(save.icon) }} />
 *     <span data-scope="save-status" data-part="label">{save.label}</span>
 *     <span className="apui-sr-only" data-scope="save-status" data-part="announcer" role="status">{save.announcement}</span>
 *   </span>
 *
 * Announcements go to the page's Announcer (D-073); `announcement` is the
 * fallback live region's text, filled only when no Announcer heard one.
 * The state the component mounts with isn't announced: it's already on the page.
 * The relative time shows after mount, so a server render (in its own locale
 * and clock) hydrates without a mismatch.
 */
import { useEffect, useRef, useState } from 'react';

import {
  createSaveStatusAnnouncer,
  SAVE_STATUS_ICONS,
  SAVE_STATUS_REFRESH,
  saveStatusLabel,
  saveStatusMessage,
  saveStatusState,
  saveStatusTicks,
  type SaveStatusAnnouncer,
  type SaveStatusStrings,
  type SaveStatusState,
  type SaveStatusTime,
} from '../widgets/save-status';

/** Options for `useSaveStatus`: the component's props. */
export interface UseSaveStatusOptions {
  /** The save's state. @defaultValue 'idle' */
  status?: SaveStatusState;
  /** When the last save finished, for `saved`. */
  savedAt?: SaveStatusTime;
  /** How many changes are waiting, for `offline`. */
  queued?: number;
  /** Replaces the state's text, such as the reason a save failed. */
  message?: string | null;
  /** BCP 47 locale for the relative time. */
  locale?: string;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string;
  /** Replacement strings. */
  strings?: SaveStatusStrings;
  /** The minimum time between two announcements, in ms. @defaultValue 2000 */
  throttle?: number;
}

/** What `useSaveStatus` returns. */
export interface UseSaveStatusResult {
  /** The state, `idle` for an unknown one. */
  status: SaveStatusState;
  /** The visible text. */
  label: string;
  /** The state's icon name. */
  icon: string;
  /** The fallback live region's text: empty while the page's Announcer speaks. */
  announcement: string;
}

/** The text, icon and announcement for a SaveStatus. Timers stop on unmount. */
export function useSaveStatus(options: UseSaveStatusOptions = {}): UseSaveStatusResult {
  const status = saveStatusState(options.status);
  // No clock until mount, so the server's render and the first client
  // render agree: "Saved" without the time, which appears after mount.
  const [now, setNow] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const throttle = useRef(options.throttle);
  throttle.current = options.throttle;
  const announcer = useRef<SaveStatusAnnouncer | null>(null);
  const mounted = useRef(false);

  const text = {
    savedAt: options.savedAt,
    queued: options.queued,
    message: options.message,
    locale: options.locale,
    pluralLocale: options.pluralLocale,
    strings: options.strings,
  };
  const message = saveStatusMessage(status, text);
  const ticks = saveStatusTicks(status, text);

  useEffect(() => {
    announcer.current ??= createSaveStatusAnnouncer({
      get throttle() {
        return throttle.current;
      },
      // The page's Announcer (D-073) listens on window; the own region is the fallback.
      announceFrom: () => (typeof window === 'undefined' ? null : window),
      onMessage: setAnnouncement,
    });
    if (mounted.current) {
      announcer.current.update(status, message);
    } else {
      mounted.current = true;
      announcer.current.assume(status, message);
    }
  }, [status, message]);

  useEffect(
    () => () => {
      announcer.current?.destroy();
      announcer.current = null;
      mounted.current = false;
    },
    [],
  );

  // A new save (or state) restarts the clock, then it ticks while the time shows.
  useEffect(() => {
    setNow(Date.now());
    if (!ticks) return undefined;
    const timer = setInterval(() => setNow(Date.now()), SAVE_STATUS_REFRESH);
    return () => clearInterval(timer);
  }, [
    ticks,
    status,
    options.savedAt instanceof Date ? options.savedAt.getTime() : options.savedAt,
  ]);

  return {
    status,
    label: saveStatusLabel(
      status,
      now === null ? { ...text, savedAt: undefined } : { ...text, now },
    ),
    icon: SAVE_STATUS_ICONS[status],
    announcement,
  };
}
