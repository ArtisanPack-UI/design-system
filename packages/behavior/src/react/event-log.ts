/**
 * `useEventLog` for the React adapter (#180, D-079): attaches EventLog's
 * controller to a rendered shell and keeps it in step with the props.
 * Render the list empty; the controller owns its rows, never React.
 *
 *   const ref = useRef<HTMLDivElement>(null);
 *   const log = useEventLog(ref, { entries, locale, paused, onPausedChange });
 *
 * `entries` can be the whole latest list on every render: ids already taken
 * in are skipped. Strings, locale, time zone and the limits apply without
 * reattaching. Returns the controller (null until mounted).
 */
import { type RefObject, useEffect, useRef } from 'react';

import {
  attachEventLog,
  type EventLogController,
  type EventLogControllerOptions,
} from '../widgets/event-log';
import { useRootEffect } from './root-effect';

/** The options that apply without reattaching. */
const SETTINGS = [
  'strings',
  'locale',
  'pluralLocale',
  'timeZone',
  'cap',
  'interval',
  'groupAbove',
  'groupWindow',
  'highlight',
] as const;

/** `useEventLog`'s options: the controller's, plus the pause callback. */
export interface UseEventLogOptions extends EventLogControllerOptions {
  /** Called when the Pause button or Show changes the user's pause. */
  onPausedChange?: (paused: boolean) => void;
}

/** Attaches the controller while mounted. */
export function useEventLog(
  root: RefObject<HTMLElement | null>,
  options: UseEventLogOptions = {},
): RefObject<EventLogController | null> {
  const controller = useRef<EventLogController | null>(null);
  const latest = useRef(options);
  latest.current = options;

  useRootEffect(root, (element) => {
    const { onPausedChange: _ignored, ...rest } = latest.current;
    const attached = attachEventLog(element, rest);
    controller.current = attached;
    const onPaused = (event: Event) =>
      latest.current.onPausedChange?.(Boolean((event as CustomEvent).detail));
    element.addEventListener('paused-change', onPaused);
    return () => {
      element.removeEventListener('paused-change', onPaused);
      attached.destroy();
      if (controller.current === attached) controller.current = null;
    };
  });

  const {
    entries,
    paused,
    strings,
    locale,
    pluralLocale,
    timeZone,
    cap,
    interval,
    groupAbove,
    groupWindow,
    highlight,
  } = options;
  // Content, not identity: inline objects are new every render. Unset keys stay in it (as
  // null), so going back to unset resets an option instead of keeping the old value.
  const settings = JSON.stringify(
    { strings, locale, pluralLocale, timeZone, cap, interval, groupAbove, groupWindow, highlight },
    (_key, value: unknown) => (value === undefined ? null : value),
  );

  useEffect(() => {
    if (entries?.length) controller.current?.push(entries);
  }, [entries]);

  useEffect(() => {
    if (paused !== undefined) controller.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    const parsed = JSON.parse(settings) as Record<string, unknown>;
    controller.current?.setOptions(
      Object.fromEntries(
        SETTINGS.map((key) => [key, parsed[key] ?? undefined]),
      ) as Partial<EventLogControllerOptions>,
    );
  }, [settings]);

  return controller;
}
