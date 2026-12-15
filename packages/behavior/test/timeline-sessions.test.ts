/**
 * Timeline's grouped sessions (#180, D-080): sessions grouped by day, then
 * device, newest first, with the session's time range, events in the order
 * they happened, linked sessions and meta, in the locale and time zone.
 */
import { groupTimelineSessions, type TimelineSessionInput } from '../src/data/timeline-sessions';

const desktop = { key: 'desktop', label: 'Desktop · Chrome · macOS', icon: 'monitor' };
const mobile = { key: 'mobile', label: 'Mobile · Safari · iOS', icon: 'smartphone' };

const sessions: TimelineSessionInput[] = [
  {
    id: 'old',
    start: '2026-11-03T16:15:00Z',
    end: '2026-11-03T16:31:00Z',
    device: desktop,
    linked: true,
    meta: ['Source: Organic search · google.com', { label: 'Landing:', value: '/' }],
  },
  {
    id: 'morning',
    start: '2026-12-14T14:12:00Z',
    end: '2026-12-14T14:15:00Z',
    device: mobile,
  },
  {
    id: 'signup',
    start: '2026-12-14T19:40:00Z',
    end: '2026-12-14T19:52:00Z',
    device: desktop,
    badge: { label: 'Signup · $240', icon: 'target', color: 'success' },
    meta: ['Source: Email · newsletter', { label: 'Landing:', value: '/pricing' }, '6 page views'],
    events: [
      { time: '2026-12-14T19:51:00Z', title: 'Goal completed: Signup ($240)', icon: 'target' },
      { time: '2026-12-14T19:40:00Z', title: 'Page view /pricing', icon: 'eye' },
      { time: '2026-12-14T19:44:00Z', title: 'Event plan_toggle' },
    ],
  },
  {
    id: 'friday',
    start: '2026-12-13T03:04:00Z',
    end: '2026-12-13T03:10:00Z',
    device: mobile,
    linked: true,
  },
];

const options = { locale: 'en-US', timeZone: 'America/Chicago' };

describe('groupTimelineSessions', () => {
  it('groups by day in the time zone, newest first, then by device', () => {
    const days = groupTimelineSessions(sessions, options);
    expect(days.map((d) => d.key)).toEqual(['2026-12-14', '2026-12-12', '2026-11-03']);
    expect(days[0]!.label).toBe('Monday, December 14, 2026');
    // In Chicago the 03:04 UTC session is Friday evening.
    expect(days[1]!.label).toBe('Saturday, December 12, 2026');
    expect(days[0]!.devices.map((d) => d.key)).toEqual(['desktop', 'mobile']);
  });

  it('gives each session its time range, badge, meta and events oldest first', () => {
    const session = groupTimelineSessions(sessions, options)[0]!.devices[0]!.sessions[0]!;
    expect(session.id).toBe('signup');
    expect(session.time).toMatch(/^1:40\s?[–-]\s?1:52\s?PM$/);
    expect(session.datetime).toBe('2026-12-14T19:40:00.000Z');
    expect(session.badge).toEqual({ label: 'Signup · $240', icon: 'target', color: 'success' });
    expect(session.meta).toEqual([
      { value: 'Source: Email · newsletter' },
      { label: 'Landing:', value: '/pricing' },
      { value: '6 page views' },
    ]);
    expect(session.events.map((e) => e.title)).toEqual([
      'Page view /pricing',
      'Event plan_toggle',
      'Goal completed: Signup ($240)',
    ]);
    expect(session.events[0]!.time).toBe('1:40 PM');
    expect(session.linked).toBe(false);
  });

  it('marks linked sessions and keeps a device that appears twice in one group', () => {
    const days = groupTimelineSessions(
      [...sessions, { id: 'later', start: '2026-12-14T20:30:00Z', device: desktop }],
      options,
    );
    expect(days[0]!.devices[0]!.sessions.map((s) => s.id)).toEqual(['later', 'signup']);
    expect(days.at(-1)!.devices[0]!.sessions[0]!.linked).toBe(true);
  });

  it('skips sessions without a valid start and events without a time or title', () => {
    const days = groupTimelineSessions(
      [
        { id: 'bad', start: 'never', device: desktop },
        {
          id: 'ok',
          start: '2026-12-14T19:40:00Z',
          device: desktop,
          events: [
            { time: 'x', title: 'No time' },
            { time: '2026-12-14T19:41:00Z', title: 5 as unknown as string },
            { time: '2026-12-14T19:42:00Z', title: 'Kept' },
          ],
        },
      ],
      options,
    );
    expect(days).toHaveLength(1);
    expect(days[0]!.devices[0]!.sessions[0]!.events.map((e) => e.title)).toEqual(['Kept']);
  });

  it('falls back when the locale or time zone is not valid', () => {
    expect(() =>
      groupTimelineSessions(sessions, { locale: 'not a locale!!', timeZone: 'Not/AZone' }),
    ).not.toThrow();
  });

  it('keeps the locale and ISO day keys when only the time zone is invalid', () => {
    const days = groupTimelineSessions(sessions, { locale: 'fr-FR', timeZone: 'Mars/Olympus' });
    for (const day of days) expect(day.key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(days[0]!.label).toMatch(/décembre/);
  });
});
