/**
 * Timeline's grouped sessions (#180, G26, D-080): one person's sessions,
 * newest first, grouped by day, then by device, each session with its
 * source, landing page, counts and nested events.
 *
 * `groupTimelineSessions` turns a flat list of sessions into Timeline's
 * `days` prop, so every stack groups, orders and words them the same:
 *
 * - Days newest first, named in the locale and the time zone (`dateStyle:
 *   'full'`: "Sunday, December 14, 2026").
 * - Within a day, devices by their newest session; within a device,
 *   sessions newest first; within a session, events oldest first, as they
 *   happened.
 * - A session's time is its start and end on that day's clock
 *   ("1:40 – 1:52 PM", from `Intl.DateTimeFormat.formatRange`).
 * - `linked` marks a session from before sign-in that was linked to the
 *   person; the timeline dashes it and labels it.
 *
 * Every string the helper returns is plain text; a renderer sets it as
 * text. Pages, sources and event names are visitor-controlled.
 */

/** A session, as the app passes it in. */
export interface TimelineSessionInput {
  id: string | number;
  /** When it started: ISO, epoch ms or a `Date`. */
  start: string | number | Date;
  /** When it ended. */
  end?: string | number | Date;
  /** The device it was on: a class, browser family and OS, never a raw user agent. */
  device: { key?: string; label: string; icon?: string };
  /** A goal or note on the session, such as "Signup · $240". */
  badge?: { label: string; icon?: string; color?: string };
  /** From before sign-in, linked to the person. */
  linked?: boolean;
  /** Facts about it: a string, or a label and a value (the value is set apart, left to right for paths). */
  meta?: ReadonlyArray<string | { label: string; value: string }>;
  /** What happened in it. */
  events?: ReadonlyArray<{
    id?: string | number;
    time: string | number | Date;
    title: string;
    icon?: string;
  }>;
}

/** An event row in a session. */
export interface TimelineSessionEvent {
  id: string;
  /** The visible time, such as 1:40 PM. */
  time: string;
  /** ISO, for the time element. */
  datetime: string;
  title: string;
  icon?: string;
}

/** A session, ready to render. */
export interface TimelineSession {
  id: string;
  /** The visible start and end, such as 1:40 – 1:52 PM. */
  time: string;
  /** ISO start, for the time element. */
  datetime: string;
  badge?: { label: string; icon?: string; color?: string };
  linked: boolean;
  meta: Array<{ label?: string; value: string }>;
  events: TimelineSessionEvent[];
}

/** A device's sessions on one day. */
export interface TimelineDevice {
  key: string;
  label: string;
  icon?: string;
  sessions: TimelineSession[];
}

/** One day of sessions: Timeline's `days` prop takes a list of these. */
export interface TimelineDay {
  /** The day as an ISO date, in the time zone. */
  key: string;
  /** The visible day, such as Sunday, December 14, 2026. */
  label: string;
  devices: TimelineDevice[];
}

/** The helper's options. */
export interface TimelineSessionOptions {
  /** BCP 47 locale for the day names and times. */
  locale?: string;
  /** The IANA time zone days and times are in. @defaultValue the browser's */
  timeZone?: string;
}

function toTime(value: unknown): number | null {
  const time =
    value instanceof Date
      ? value.getTime()
      : typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim() !== ''
          ? Date.parse(value)
          : NaN;
  return Number.isFinite(time) && Math.abs(time) <= 8.64e15 ? time : null;
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : typeof value === 'number' ? String(value) : undefined;

/** A formatter, dropping a time zone, then a locale, that `Intl` doesn't know: the locale outlives a bad zone. */
function formatter(
  options: Intl.DateTimeFormatOptions,
  { locale, timeZone }: TimelineSessionOptions,
) {
  for (const [loc, zone] of [
    [locale, timeZone],
    [locale, undefined],
    [undefined, timeZone],
    [undefined, undefined],
  ] as const) {
    try {
      return new Intl.DateTimeFormat(loc, { ...options, timeZone: zone });
    } catch {
      // Try the next, plainer one.
    }
  }
  return new Intl.DateTimeFormat();
}

/** Groups sessions into Timeline's `days`: by day, then device, newest first. */
export function groupTimelineSessions(
  sessions: ReadonlyArray<TimelineSessionInput>,
  options: TimelineSessionOptions = {},
): TimelineDay[] {
  const dayKey = formatter(
    { year: 'numeric', month: '2-digit', day: '2-digit' },
    { ...options, locale: 'en-CA' },
  );
  const dayName = formatter({ dateStyle: 'full' }, options);
  const clock = formatter({ hour: 'numeric', minute: '2-digit' }, options);

  const valid = sessions
    .map((session) => ({ session, start: toTime(session?.start) }))
    .filter(
      (item): item is { session: TimelineSessionInput; start: number } =>
        item.start !== null && !!item.session && typeof item.session === 'object',
    )
    .sort((a, b) => b.start - a.start);

  const days = new Map<string, { day: TimelineDay; devices: Map<string, TimelineDevice> }>();
  for (const { session, start } of valid) {
    // The ISO date from its parts, so the key never depends on how a locale writes a date.
    const parts = dayKey.formatToParts(start);
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const key = `${part('year')}-${part('month')}-${part('day')}`;
    let entry = days.get(key);
    if (!entry) {
      entry = { day: { key, label: dayName.format(start), devices: [] }, devices: new Map() };
      days.set(key, entry);
    }
    const label = text(session.device?.label) ?? '';
    const deviceKey = text(session.device?.key) ?? label;
    let device = entry.devices.get(deviceKey);
    if (!device) {
      device = { key: deviceKey, label, icon: text(session.device?.icon), sessions: [] };
      entry.devices.set(deviceKey, device);
      entry.day.devices.push(device);
    }

    const end = toTime(session.end);
    let time = clock.format(start);
    if (end !== null && end > start) {
      try {
        time = (
          clock as Intl.DateTimeFormat & { formatRange(a: number, b: number): string }
        ).formatRange(start, end);
      } catch {
        time = `${clock.format(start)} – ${clock.format(end)}`;
      }
    }

    const events = (Array.isArray(session.events) ? session.events : [])
      .map((event, index) => ({ event, at: toTime(event?.time), index }))
      .filter((item) => item.at !== null && typeof item.event?.title === 'string')
      .sort((a, b) => (a.at as number) - (b.at as number) || a.index - b.index)
      .map(({ event, at, index }) => ({
        id: text(event.id) ?? `${String(session.id)}-${index}`,
        time: clock.format(at as number),
        datetime: new Date(at as number).toISOString(),
        title: event.title,
        icon: text(event.icon),
      }));

    const badge =
      session.badge && typeof session.badge.label === 'string'
        ? {
            label: session.badge.label,
            icon: text(session.badge.icon),
            color: text(session.badge.color),
          }
        : undefined;

    device.sessions.push({
      id: String(session.id),
      time,
      datetime: new Date(start).toISOString(),
      badge,
      linked: session.linked === true,
      meta: (Array.isArray(session.meta) ? session.meta : [])
        .map((item) =>
          typeof item === 'string'
            ? { value: item }
            : item && typeof item.value === 'string'
              ? { label: text(item.label), value: item.value }
              : null,
        )
        .filter((item): item is { label?: string; value: string } => item !== null),
      events,
    });
  }
  // Sessions arrive newest first, so each device's first session is its newest and devices keep that order.
  return [...days.values()].map(({ day }) => day);
}
