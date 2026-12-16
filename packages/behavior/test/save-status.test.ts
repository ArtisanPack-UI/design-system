// @vitest-environment happy-dom
/**
 * SaveStatus (#156): the text and icon for each state, the relative time,
 * and the announcer's rules (nothing for idle and saving, a message once
 * until it changes, throttled, cleared), through the engine, the Alpine
 * component and the React and Vue hooks.
 */
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';

import {
  createSaveStatusAnnouncer,
  SAVE_STATUS_ICONS,
  SAVE_STATUS_STRINGS,
  SAVE_STATUS_STATES,
  saveStatusDelay,
  saveStatusLabel,
  saveStatusMessage,
  saveStatusQueued,
  saveStatusState,
  saveStatusTicks,
  saveStatusTime,
  saveStatusTimestamp,
  type SaveStatusState,
} from '../src/widgets/save-status';
import { defaultIcons } from '../src/icons';
import { useSaveStatus as useReactSaveStatus } from '../src/react';
import { useSaveStatus as useVueSaveStatus } from '../src/vue';

const NOW = Date.parse('2026-12-14T12:00:00Z');
const ago = (seconds: number) => NOW - seconds * 1000;

afterEach(() => {
  vi.useRealTimers();
});

describe('states, text and icons', () => {
  it('knows six states and falls back to idle', () => {
    expect(SAVE_STATUS_STATES).toEqual(['idle', 'saving', 'saved', 'offline', 'error', 'conflict']);
    expect(saveStatusState('saved')).toBe('saved');
    expect(saveStatusState('SAVED')).toBe('idle');
    expect(saveStatusState(undefined)).toBe('idle');
  });

  it('gives every state an icon from the default set, so it never relies on color', () => {
    for (const state of SAVE_STATUS_STATES) {
      expect(defaultIcons[SAVE_STATUS_ICONS[state]]).toBeTruthy();
      expect(saveStatusLabel(state)).not.toBe('');
    }
    expect(new Set(Object.values(SAVE_STATUS_ICONS)).size).toBe(SAVE_STATUS_STATES.length);
  });

  it('writes each state as text', () => {
    expect(saveStatusLabel('idle')).toBe('All changes saved');
    expect(saveStatusLabel('saving')).toBe('Saving…');
    expect(saveStatusLabel('saved')).toBe('Saved');
    expect(saveStatusLabel('offline')).toBe('Offline');
    expect(saveStatusLabel('offline', { queued: 1 })).toBe('Offline · 1 change waiting');
    expect(saveStatusLabel('offline', { queued: '3' })).toBe('Offline · 3 changes waiting');
    expect(saveStatusLabel('error')).toBe("Couldn't save");
    expect(saveStatusLabel('conflict')).toBe('Changed elsewhere');
  });

  it('picks a |-separated plural form, and takes a Laravel locale (D-093)', () => {
    const strings = { queued: 'zero|one|two {count}|few {count}|many {count}|other {count}' };
    const n = (count: number) => new Intl.NumberFormat('ar').format(count);
    expect(saveStatusLabel('offline', { queued: 2, strings, locale: 'ar' })).toBe(`two ${n(2)}`);
    expect(saveStatusLabel('offline', { queued: 11, strings, locale: 'ar' })).toBe(`many ${n(11)}`);
    expect(saveStatusLabel('offline', { queued: 1000, locale: 'pt_BR' })).toBe(
      'Offline · 1.000 changes waiting',
    );
  });

  it('adds the relative time to saved', () => {
    expect(saveStatusLabel('saved', { savedAt: ago(10), now: NOW })).toBe('Saved just now');
    expect(saveStatusLabel('saved', { savedAt: ago(120), now: NOW, locale: 'en' })).toBe(
      'Saved 2 minutes ago',
    );
    expect(
      saveStatusLabel('saved', { savedAt: new Date(ago(3 * 3600)), now: NOW, locale: 'en' }),
    ).toBe('Saved 3 hours ago');
    expect(
      // Local wall-clock times, so the calendar day holds in any time zone.
      saveStatusLabel('saved', {
        savedAt: new Date(2026, 11, 13, 10).toISOString(),
        now: new Date(2026, 11, 14, 12).getTime(),
        locale: 'en',
      }),
    ).toBe('Saved yesterday');
  });

  it('lets message replace any state but idle and saving', () => {
    expect(saveStatusLabel('error', { message: 'Network timed out' })).toBe('Network timed out');
    expect(saveStatusLabel('saved', { message: 'Draft kept', savedAt: NOW, now: NOW })).toBe(
      'Draft kept',
    );
    expect(saveStatusLabel('saving', { message: 'Ignored' })).toBe('Saving…');
    expect(saveStatusLabel('idle', { message: 'Ignored' })).toBe('All changes saved');
  });

  it('translates through strings and keeps the defaults for unset ones', () => {
    const strings = { savedAt: 'Enregistré {time}', justNow: 'à l’instant', queued: '' };
    expect(saveStatusLabel('saved', { savedAt: NOW, now: NOW, strings })).toBe(
      'Enregistré à l’instant',
    );
    expect(saveStatusLabel('saved', { savedAt: ago(300), now: NOW, strings, locale: 'fr' })).toBe(
      'Enregistré il y a 5 minutes',
    );
    expect(saveStatusLabel('offline', { queued: 2, strings })).toBe(
      SAVE_STATUS_STRINGS.queued.replace('{count}', '2'),
    );
  });
});

describe('time and number helpers', () => {
  it('reads dates, epoch ms (also as an attribute string) and ISO strings', () => {
    expect(saveStatusTimestamp(NOW)).toBe(NOW);
    expect(saveStatusTimestamp(String(NOW))).toBe(NOW);
    expect(saveStatusTimestamp('2026-12-14T12:00:00Z')).toBe(NOW);
    expect(saveStatusTimestamp(new Date(NOW))).toBe(NOW);
    expect(saveStatusTimestamp(-8.64e15)).toBe(-8.64e15);
    expect(saveStatusTimestamp(8.64e15)).toBe(8.64e15);
    for (const bad of [
      null,
      undefined,
      '',
      'soon',
      Number.NaN,
      new Date('nope'),
      -8.64e15 - 1,
      1e20,
      '100000000000000000000',
    ]) {
      expect(saveStatusTimestamp(bad)).toBeNull();
    }
  });

  it('reads a future save (a clock ahead) as just now, and no time as nothing', () => {
    expect(saveStatusTime(NOW + 60_000, { now: NOW })).toBe('just now');
    expect(saveStatusTime(null, { now: NOW })).toBe('');
    expect(saveStatusTime(ago(90), { now: NOW, locale: 'not a locale!' })).toMatch(/minute/);
  });

  it('counts queued changes as whole, non-negative numbers', () => {
    expect([saveStatusQueued(3.7), saveStatusQueued('2'), saveStatusQueued(-1)]).toEqual([3, 2, 0]);
    expect([saveStatusQueued('x'), saveStatusQueued(null)]).toEqual([0, 0]);
  });

  it('ticks only while saved shows a time', () => {
    expect(saveStatusTicks('saved', { savedAt: NOW })).toBe(true);
    expect(saveStatusTicks('saved', {})).toBe(false);
    expect(saveStatusTicks('saved', { savedAt: NOW, message: 'Kept' })).toBe(false);
    expect(saveStatusTicks('saving', { savedAt: NOW })).toBe(false);
  });

  it('reads delays as whole, non-negative ms', () => {
    expect([saveStatusDelay('500', 1), saveStatusDelay(-1, 7), saveStatusDelay('x', 7)]).toEqual([
      500, 7, 7,
    ]);
  });
});

describe('saveStatusMessage', () => {
  it('says nothing for idle and saving, and leaves out the time and the count', () => {
    expect(saveStatusMessage('idle')).toBe('');
    expect(saveStatusMessage('saving')).toBe('');
    expect(saveStatusMessage('saved', { savedAt: ago(120), now: NOW })).toBe('Saved');
    expect(saveStatusMessage('offline', { queued: 4 })).toBe('Offline');
    expect(saveStatusMessage('error')).toBe("Couldn't save");
    expect(saveStatusMessage('conflict', { message: 'Sam edited this' })).toBe('Sam edited this');
  });
});

describe('createSaveStatusAnnouncer', () => {
  const setup = (options: { throttle?: number; clearAfter?: number } = {}) => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const said: string[] = [];
    const announcer = createSaveStatusAnnouncer({
      ...options,
      onMessage: (text) => said.push(text),
    });
    const to = (state: SaveStatusState, queued = 0) =>
      announcer.update(state, saveStatusMessage(state, { queued }));
    return { announcer, said, to };
  };

  it('says "Saved" once, not after every autosave', () => {
    const { said, to, announcer } = setup();
    to('saving');
    to('saved');
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(3000);
      to('saving');
      to('saved');
    }
    expect(said.filter(Boolean)).toEqual(['Saved']);
    announcer.destroy();
  });

  it('announces a change of meaning, and "Saved" again after it', () => {
    const { said, to, announcer } = setup({ clearAfter: 0 });
    to('saved');
    vi.advanceTimersByTime(3000);
    to('offline', 1);
    to('offline', 2);
    to('offline', 3);
    vi.advanceTimersByTime(3000);
    to('saving');
    to('saved');
    vi.advanceTimersByTime(3000);
    to('error');
    vi.advanceTimersByTime(3000);
    to('saving');
    to('error');
    vi.advanceTimersByTime(3000);
    to('conflict');
    expect(said).toEqual(['Saved', 'Offline', 'Saved', "Couldn't save", 'Changed elsewhere']);
    announcer.destroy();
  });

  it('keeps announcements a throttle apart, the newest replacing one that waits', () => {
    const { said, to, announcer } = setup({ throttle: 1000, clearAfter: 0 });
    to('error');
    expect(said).toEqual(["Couldn't save"]);
    vi.advanceTimersByTime(100);
    to('offline');
    vi.advanceTimersByTime(100);
    to('conflict');
    expect(said).toEqual(["Couldn't save"]);
    vi.advanceTimersByTime(799);
    expect(said).toEqual(["Couldn't save"]);
    vi.advanceTimersByTime(1);
    expect(said).toEqual(["Couldn't save", 'Changed elsewhere']);
    announcer.destroy();
  });

  it('drops a waiting announcement when saving starts again or the state goes back', () => {
    const { said, to, announcer } = setup({ throttle: 1000, clearAfter: 0 });
    to('saved');
    to('error');
    to('saving');
    vi.advanceTimersByTime(200);
    expect(said).toEqual(['Saved']);
    to('offline');
    to('saved');
    vi.advanceTimersByTime(2000);
    expect(said).toEqual(['Saved']);
    announcer.destroy();
  });

  it('empties the region after clearAfter', () => {
    const { said, to, announcer } = setup({ clearAfter: 500 });
    to('saved');
    expect(announcer.message).toBe('Saved');
    vi.advanceTimersByTime(500);
    expect(announcer.message).toBe('');
    expect(said).toEqual(['Saved', '']);
    announcer.destroy();
  });

  it('forgets on idle, so the next save is announced, emptying the region first', () => {
    const { said, to, announcer } = setup({ clearAfter: 0 });
    to('saved');
    vi.advanceTimersByTime(3000);
    to('idle');
    to('saved');
    expect(said).toEqual(['Saved', '']);
    vi.advanceTimersByTime(100);
    expect(said).toEqual(['Saved', '', 'Saved']);
    announcer.destroy();
  });

  it('assumes the starting state without announcing it', () => {
    const { said, to, announcer } = setup();
    announcer.assume('saved', 'Saved');
    to('saved');
    expect(said).toEqual([]);
    to('error');
    expect(said).toEqual(["Couldn't save"]);
    announcer.destroy();
  });

  it('sends nothing after destroy', () => {
    const { said, to, announcer } = setup({ throttle: 1000 });
    to('error');
    to('offline');
    announcer.destroy();
    vi.advanceTimersByTime(10_000);
    expect(said).toEqual(["Couldn't save"]);
  });
});

describe('apuiSaveStatus', () => {
  const mount = async (attributes: Record<string, string>, options = {}) => {
    const { saveStatusComponent } = await import('../src/alpine/save-status');
    const root = document.createElement('span');
    for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value);
    const component = Object.assign(saveStatusComponent(options), { $root: root });
    component.init();
    return { root, component };
  };
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('reads the server-rendered state without announcing it', async () => {
    const { component } = await mount({
      'data-state': 'saved',
      'data-saved-at': new Date(Date.now() - 120_000).toISOString(),
    });
    expect(component.status).toBe('saved');
    expect(component.label).toBe('Saved 2 minutes ago');
    expect(component.icon).toContain(defaultIcons.check);
    expect(component.announcement).toBe('');
    component.destroy();
  });

  it('announces when a re-render changes the attributes, and not again for the same text', async () => {
    const { root, component } = await mount({ 'data-state': 'saving' }, { throttle: 0 });
    root.setAttribute('data-state', 'saved');
    await flush();
    expect(component.announcement).toBe('Saved');
    root.setAttribute('data-state', 'offline');
    root.setAttribute('data-queued', '2');
    await flush();
    expect(component.label).toBe('Offline · 2 changes waiting');
    expect(component.announcement).toBe('Offline');
    root.setAttribute('data-queued', '3');
    await flush();
    expect(component.label).toBe('Offline · 3 changes waiting');
    expect(component.announcement).toBe('Offline');
    component.destroy();
  });

  it('set() writes the attributes, as a server render would', async () => {
    const { root, component } = await mount(
      { 'data-state': 'idle' },
      { throttle: 0, strings: { error: 'Échec' } },
    );
    component.set('error', { message: 'Network down' });
    await flush();
    expect(root.getAttribute('data-state')).toBe('error');
    expect(root.getAttribute('data-message')).toBe('Network down');
    expect(component.announcement).toBe('Network down');
    component.set('saved', { savedAt: new Date(NOW) });
    await flush();
    expect(root.getAttribute('data-saved-at')).toBe('2026-12-14T12:00:00.000Z');
    expect(root.hasAttribute('data-message')).toBe(false);
    component.set('offline', { savedAt: new Date('nope'), queued: 0 });
    await flush();
    expect(root.hasAttribute('data-saved-at')).toBe(false);
    expect(root.hasAttribute('data-queued')).toBe(false);
    component.destroy();
  });
});

describe('useSaveStatus', () => {
  it('React: text, icon, and announcements after mount only', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const seen: ReturnType<typeof useReactSaveStatus>[] = [];
    type Props = NonNullable<Parameters<typeof useReactSaveStatus>[0]>;
    const Probe = (props: Props) => {
      seen.push(useReactSaveStatus(props));
      return null;
    };
    const el = document.createElement('div');
    const root = createRoot(el);
    const render = (props: Props) =>
      act(() => root.render(createElement(StrictMode, null, createElement(Probe, props))));

    await render({ status: 'saved', savedAt: Date.now() - 120_000, locale: 'en', throttle: 0 });
    let last = seen.at(-1)!;
    expect([last.label, last.icon, last.announcement]).toEqual([
      'Saved 2 minutes ago',
      'check',
      '',
    ]);

    await render({ status: 'saving', throttle: 0 });
    await render({ status: 'saved', savedAt: Date.now(), throttle: 0 });
    expect(seen.at(-1)!.announcement).toBe('');

    await render({ status: 'error', throttle: 0 });
    last = seen.at(-1)!;
    expect([last.label, last.icon, last.announcement]).toEqual([
      "Couldn't save",
      'circle-alert',
      "Couldn't save",
    ]);
    await act(() => root.unmount());
  });

  it('Vue: text, icon, and announcements after mount only', async () => {
    const props = ref<Parameters<typeof useVueSaveStatus>[0] & object>({
      status: 'offline',
      queued: 2,
      throttle: 0,
    });
    let api: ReturnType<typeof useVueSaveStatus> | undefined;
    const Host = defineComponent({
      setup() {
        api = useVueSaveStatus(() => props.value as never);
        return () => h('span');
      },
    });
    const el = document.createElement('div');
    const app = createApp(Host);
    app.mount(el);
    expect([api!.label.value, api!.icon.value, api!.announcement.value]).toEqual([
      'Offline · 2 changes waiting',
      'cloud-off',
      '',
    ]);
    props.value = { status: 'offline', queued: 3, throttle: 0 };
    await nextTick();
    expect(api!.announcement.value).toBe('');
    props.value = { status: 'conflict', throttle: 0 };
    await nextTick();
    expect([api!.label.value, api!.announcement.value]).toEqual([
      'Changed elsewhere',
      'Changed elsewhere',
    ]);
    app.unmount();
  });
});

describe('review fixes', () => {
  /** A local wall-clock time, so calendar-day cases hold in any time zone. */
  const local = (day: number, hour: number, minute = 0) =>
    new Date(2026, 11, day, hour, minute).getTime();
  const time = (savedAt: number, now: number) => saveStatusTime(savedAt, { now, locale: 'en' });

  it('steps through the relative-time boundaries', () => {
    expect(time(ago(44), NOW)).toBe('just now');
    expect(time(ago(45), NOW)).toBe('1 minute ago');
    expect(time(ago(59 * 60), NOW)).toBe('59 minutes ago');
    expect(time(ago(59.5 * 60), NOW)).toBe('1 hour ago');
    expect(time(ago(23.6 * 3600), NOW)).toBe('23 hours ago');
  });

  it('counts days by the calendar after a day, then weeks, months and years', () => {
    // 80 minutes across midnight is still hours, not yesterday.
    expect(time(local(13, 23, 0), local(14, 0, 20))).toBe('1 hour ago');
    expect(time(local(13, 23, 0), local(14, 23, 30))).toBe('yesterday');
    expect(time(local(12, 23, 0), local(14, 0, 30))).toBe('2 days ago');
    expect(time(local(1, 12), local(14, 12))).toBe('2 weeks ago');
    expect(time(new Date(2026, 6, 14).getTime(), local(14, 12))).toBe('5 months ago');
    expect(time(new Date(2024, 11, 14).getTime(), local(14, 12))).toBe('2 years ago');
  });

  it('picks the queued form by plural category and formats the count', () => {
    const ru = {
      queuedOne: 'Офлайн · {count} изменение',
      queuedFew: 'Офлайн · {count} изменения',
      queuedMany: 'Офлайн · {count} изменений',
      queued: 'Офлайн · {count} изм.',
    };
    const label = (queued: number) =>
      saveStatusLabel('offline', { queued, locale: 'ru', strings: ru });
    expect([label(1), label(3), label(5), label(21)]).toEqual([
      'Офлайн · 1 изменение',
      'Офлайн · 3 изменения',
      'Офлайн · 5 изменений',
      'Офлайн · 21 изменение',
    ]);
    // A category with no label of its own falls back to queued.
    expect(
      saveStatusLabel('offline', { queued: 2, locale: 'ar', strings: { queued: '{count} x' } }),
    ).toBe(`${new Intl.NumberFormat('ar').format(2)} x`);
    expect(saveStatusLabel('offline', { queued: 1200, locale: 'en' })).toBe(
      'Offline · 1,200 changes waiting',
    );
  });

  it('clamps delays to what setTimeout honors', () => {
    expect(saveStatusDelay(1e12, 0)).toBe(2_147_483_647);
  });

  it('still empties the region when clearAfter is shorter than the repeat gap', () => {
    vi.useFakeTimers();
    const announcer = createSaveStatusAnnouncer({
      clearAfter: 50,
      throttle: 0,
      onMessage: () => {},
    });
    announcer.update('saved', 'Saved');
    announcer.update('idle', '');
    announcer.update('saved', 'Saved');
    vi.advanceTimersByTime(1000);
    expect(announcer.message).toBe('');
    announcer.destroy();
  });

  it('apuiSaveStatus stops announcing and ticking after destroy', async () => {
    vi.useFakeTimers();
    const { saveStatusComponent } = await import('../src/alpine/save-status');
    const root = document.createElement('span');
    root.setAttribute('data-state', 'saved');
    root.setAttribute('data-saved-at', String(Date.now()));
    const component = Object.assign(saveStatusComponent({ throttle: 0 }), { $root: root });
    component.init();
    expect(vi.getTimerCount()).toBe(1);
    component.destroy();
    expect(vi.getTimerCount()).toBe(0);
    root.setAttribute('data-state', 'error');
    await vi.runAllTimersAsync();
    expect(component.announcement).toBe('');
  });

  it('renders saved without the time on the server, in React and Vue', async () => {
    const savedAt = Date.now() - 120_000;
    const ReactProbe = () =>
      createElement('span', null, useReactSaveStatus({ status: 'saved', savedAt }).label);
    expect(renderToString(createElement(ReactProbe))).toBe('<span>Saved</span>');
    const VueProbe = defineComponent({
      setup() {
        const save = useVueSaveStatus({ status: 'saved', savedAt });
        return () => h('span', save.label.value);
      },
    });
    expect(await renderVue(createSSRApp(VueProbe))).toBe('<span>Saved</span>');
  });

  it('drops a waiting announcement when React or Vue unmounts', async () => {
    vi.useFakeTimers();
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const said: string[] = [];
    const ReactProbe = (props: { status: 'saved' | 'error' }) => {
      const save = useReactSaveStatus({ ...props, throttle: 5000 });
      if (save.announcement && said.at(-1) !== save.announcement) said.push(save.announcement);
      return null;
    };
    const root = createRoot(document.createElement('div'));
    await act(() => root.render(createElement(ReactProbe, { status: 'saved' })));
    await act(() => root.render(createElement(ReactProbe, { status: 'error' })));
    await act(() => root.render(createElement(ReactProbe, { status: 'saved' })));
    await act(() => root.render(createElement(ReactProbe, { status: 'error' })));
    await act(() => root.unmount());
    vi.runAllTimers();

    const status = ref<'saved' | 'error'>('saved');
    let api: ReturnType<typeof useVueSaveStatus> | undefined;
    const app = createApp(
      defineComponent({
        setup() {
          api = useVueSaveStatus(() => ({ status: status.value, throttle: 5000 }));
          return () => h('span');
        },
      }),
    );
    app.mount(document.createElement('div'));
    status.value = 'error';
    await nextTick();
    status.value = 'saved';
    await nextTick();
    status.value = 'error';
    await nextTick();
    const before = api!.announcement.value;
    app.unmount();
    vi.runAllTimers();
    expect(api!.announcement.value).toBe(before);
    expect(said).toEqual(["Couldn't save"]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('Vue restarts the minute refresh when a new save lands', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const savedAt = ref(NOW - 120_000);
    let api: ReturnType<typeof useVueSaveStatus> | undefined;
    const app = createApp(
      defineComponent({
        setup() {
          api = useVueSaveStatus(() => ({ status: 'saved', savedAt: savedAt.value, locale: 'en' }));
          return () => h('span');
        },
      }),
    );
    app.mount(document.createElement('div'));
    expect(api!.label.value).toBe('Saved 2 minutes ago');
    vi.advanceTimersByTime(60_000);
    expect(api!.label.value).toBe('Saved 3 minutes ago');
    savedAt.value = Date.now();
    await nextTick();
    expect(api!.label.value).toBe('Saved just now');
    expect(vi.getTimerCount()).toBe(1);
    app.unmount();
  });
});

describe('CodeRabbit fixes', () => {
  const setup = (throttle = 2000) => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const said: string[] = [];
    const announcer = createSaveStatusAnnouncer({
      throttle,
      clearAfter: 0,
      onMessage: (text) => said.push(text),
    });
    return { said, announcer };
  };

  it('cancels a repeat that is waiting when saving starts', () => {
    const { said, announcer } = setup();
    announcer.update('error', "Couldn't save");
    vi.advanceTimersByTime(2000);
    announcer.update('idle', '');
    announcer.update('error', "Couldn't save");
    expect(said).toEqual(["Couldn't save", '']);
    vi.advanceTimersByTime(50);
    announcer.update('saving', '');
    vi.advanceTimersByTime(1000);
    expect(said).toEqual(["Couldn't save", '']);
    // Nothing was said, so the same error after the save is news again.
    vi.advanceTimersByTime(2000);
    announcer.update('error', "Couldn't save");
    expect(said).toEqual(["Couldn't save", '', "Couldn't save"]);
    announcer.destroy();
  });

  it('keeps a waiting repeat when the same message arrives again', () => {
    const { said, announcer } = setup();
    announcer.update('saved', 'Saved');
    vi.advanceTimersByTime(3000);
    announcer.update('idle', '');
    announcer.update('saved', 'Saved');
    announcer.update('saved', 'Saved');
    vi.advanceTimersByTime(100);
    expect(said).toEqual(['Saved', '', 'Saved']);
    announcer.destroy();
  });

  it('measures the throttle from when a repeat reaches the region', () => {
    const { said, announcer } = setup();
    announcer.update('saved', 'Saved');
    vi.advanceTimersByTime(3000);
    announcer.update('idle', '');
    announcer.update('saved', 'Saved');
    vi.advanceTimersByTime(100); // "Saved" is back at t=3100.
    vi.advanceTimersByTime(100);
    announcer.update('error', "Couldn't save");
    vi.advanceTimersByTime(1899);
    expect(said.at(-1)).toBe('Saved');
    vi.advanceTimersByTime(1);
    expect(said.at(-1)).toBe("Couldn't save");
    announcer.destroy();
  });

  it('apuiSaveStatus set() ignores a time outside the Date range', async () => {
    const { saveStatusComponent } = await import('../src/alpine/save-status');
    const root = document.createElement('span');
    const component = Object.assign(saveStatusComponent(), { $root: root });
    component.init();
    expect(() => component.set('saved', { savedAt: 1e20 })).not.toThrow();
    expect(root.getAttribute('data-state')).toBe('saved');
    expect(root.hasAttribute('data-saved-at')).toBe(false);
    component.destroy();
  });
});

describe('through the page Announcer (D-073)', () => {
  afterEach(() => vi.useRealTimers());

  it("dispatches each message from the root and leaves its own region empty when it's heard", () => {
    vi.useFakeTimers();
    const root = document.createElement('span');
    document.body.append(root);
    const heard: unknown[] = [];
    const listener = (event: Event) => {
      heard.push((event as CustomEvent).detail);
      event.preventDefault();
    };
    window.addEventListener('announce', listener);
    const said: string[] = [];
    const announcer = createSaveStatusAnnouncer({
      throttle: 0,
      announceFrom: root,
      onMessage: (text) => said.push(text),
    });
    try {
      announcer.assume('saved', 'Saved');
      announcer.update('error', "Couldn't save");
      expect(heard).toEqual([{ message: "Couldn't save", politeness: 'polite' }]);
      expect(said.filter(Boolean)).toEqual([]);
      // The rules still apply: the same message isn't said twice in a row.
      announcer.update('error', "Couldn't save");
      expect(heard).toHaveLength(1);
    } finally {
      window.removeEventListener('announce', listener);
      announcer.destroy();
      root.remove();
    }
  });

  it('falls back to its own region when no Announcer heard it', () => {
    vi.useFakeTimers();
    const root = document.createElement('span');
    const said: string[] = [];
    const announcer = createSaveStatusAnnouncer({
      throttle: 0,
      announceFrom: () => root,
      onMessage: (text) => said.push(text),
    });
    announcer.update('offline', 'Offline');
    expect(said).toEqual(['Offline']);
    announcer.destroy();
  });
});
