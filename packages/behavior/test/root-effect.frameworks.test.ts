// @vitest-environment happy-dom
/**
 * The root attachment the React and Vue hooks share (ADAPTER-3): a root that
 * renders after the first commit gets attached then, a replaced root (a `key`
 * change, `v-if`/`v-else`) is attached and the old one torn down, and
 * unmounting tears the last one down. Then each hook that uses it, with a
 * root that renders late.
 */
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';

import { useAnnouncer as useReactAnnouncer } from '../src/react/announcer';
import { useEventLog as useReactEventLog } from '../src/react/event-log';
import { useGlobalBar as useReactGlobalBar } from '../src/react/global-bar';
import { useRootEffect } from '../src/react/root-effect';
import { useSettingsLayout as useReactSettingsLayout } from '../src/react/settings-layout';
import { useTruncateMiddle as useReactTruncate } from '../src/react/truncate-middle';
import { useAnnouncer as useVueAnnouncer } from '../src/vue/announcer';
import { useEventLog as useVueEventLog } from '../src/vue/event-log';
import { useGlobalBar as useVueGlobalBar } from '../src/vue/global-bar';
import { watchRoot } from '../src/vue/root-effect';
import { useSettingsLayout as useVueSettingsLayout } from '../src/vue/settings-layout';
import { useTruncateMiddle as useVueTruncate } from '../src/vue/truncate-middle';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('React useRootEffect', () => {
  it('attaches a late root, follows a replaced one and tears down on unmount', async () => {
    const log: string[] = [];
    function Host({ version }: { version: number }) {
      const root = useRef<HTMLDivElement>(null);
      useRootEffect(root, (element) => {
        log.push(`attach ${element.id}`);
        return () => log.push(`detach ${element.id}`);
      });
      return version === 0
        ? null
        : createElement('div', { ref: root, key: version, id: `r${version}` });
    }
    const container = document.createElement('div');
    const app = createRoot(container);
    await act(async () => app.render(createElement(Host, { version: 0 })));
    expect(log).toEqual([]);
    await act(async () => app.render(createElement(Host, { version: 1 })));
    await act(async () => app.render(createElement(Host, { version: 1 })));
    expect(log).toEqual(['attach r1']);
    await act(async () => app.render(createElement(Host, { version: 2 })));
    expect(log).toEqual(['attach r1', 'detach r1', 'attach r2']);
    await act(async () => app.render(createElement(Host, { version: 0 })));
    expect(log.at(-1)).toBe('detach r2');
    await act(async () => app.render(createElement(Host, { version: 3 })));
    await act(async () => app.unmount());
    expect(log.slice(-2)).toEqual(['attach r3', 'detach r3']);
  });
});

describe('Vue watchRoot', () => {
  it('attaches on mount, follows v-if and a replaced root, and tears down on unmount', async () => {
    const log: string[] = [];
    const version = ref(1);
    let mountedSaw = '';
    const App = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        watchRoot(root, (element) => {
          log.push(`attach ${element.id}`);
          return () => log.push(`detach ${element.id}`);
        });
        return () =>
          version.value === 0
            ? h('p')
            : h('div', { ref: root, key: version.value, id: `r${version.value}` });
      },
      mounted() {
        mountedSaw = log.join();
      },
    });
    const host = document.createElement('div');
    const app = createApp(App);
    app.mount(host);
    // Attached synchronously on mount, as `onMounted` code expects.
    expect(mountedSaw).toBe('attach r1');
    version.value = 2;
    await nextTick();
    expect(log).toEqual(['attach r1', 'detach r1', 'attach r2']);
    version.value = 0;
    await nextTick();
    expect(log.at(-1)).toBe('detach r2');
    version.value = 3;
    await nextTick();
    app.unmount();
    expect(log.slice(-2)).toEqual(['attach r3', 'detach r3']);
  });
});

/** Each hook, with its root rendered only after the first commit. */
describe('hooks with a root that renders late', () => {
  type Make = (tag: string, props: Record<string, unknown>) => unknown;
  const regions = (make: Make): never[] =>
    [
      make('div', { key: 'p', 'data-scope': 'announcer', 'data-part': 'polite' }),
      make('div', { key: 'a', 'data-scope': 'announcer', 'data-part': 'assertive' }),
    ] as never[];

  it('React: EventLog, GlobalBar, Announcer, TruncateMiddle and SettingsLayout attach', async () => {
    vi.useFakeTimers();
    const seen: Record<string, unknown> = {};
    function Page({ ready }: { ready: boolean }) {
      const log = useRef<HTMLDivElement>(null);
      const bar = useRef<HTMLDivElement>(null);
      const live = useRef<HTMLDivElement>(null);
      const cut = useRef<HTMLSpanElement>(null);
      const settings = useRef<HTMLFormElement>(null);
      seen.log = useReactEventLog(log, { interval: 0 });
      seen.bar = useReactGlobalBar(bar);
      seen.say = useReactAnnouncer(live, { delay: 0, clearAfter: 0 });
      useReactTruncate(cut);
      seen.settings = useReactSettingsLayout(settings, {});
      if (!ready) return null;
      return createElement(
        'div',
        null,
        createElement(
          'div',
          { ref: log, id: 'log' },
          createElement('ol', { 'data-scope': 'event-log', 'data-part': 'list' }),
        ),
        createElement('div', { ref: bar, id: 'bar' }),
        createElement('div', { ref: live, id: 'live' }, regions(createElement as unknown as Make)),
        createElement('span', { ref: cut, id: 'cut' }, 'value'),
        createElement('form', { ref: settings, id: 'settings' }),
      );
    }
    const container = document.createElement('div');
    document.body.append(container);
    const app = createRoot(container);
    act(() => app.render(createElement(Page, { ready: false })));
    expect((seen.log as { current: unknown }).current).toBeNull();
    expect((seen.bar as { current: unknown }).current).toBeNull();
    act(() => app.render(createElement(Page, { ready: true })));
    expect((seen.log as { current: unknown }).current).not.toBeNull();
    expect((seen.bar as { current: unknown }).current).not.toBeNull();
    act(() => (seen.say as (message: string) => void)('Ready'));
    act(() => vi.advanceTimersByTime(50));
    expect(container.querySelector('#live [data-part="polite"]')!.textContent).toBe('Ready');
    act(() => app.unmount());
    vi.useRealTimers();
  });

  it('Vue: EventLog, GlobalBar, Announcer, TruncateMiddle and SettingsLayout attach', async () => {
    vi.useFakeTimers();
    const ready = ref(false);
    const seen: Record<string, unknown> = {};
    const App = defineComponent({
      setup() {
        const log = ref<HTMLElement | null>(null);
        const bar = ref<HTMLElement | null>(null);
        const live = ref<HTMLElement | null>(null);
        const cut = ref<HTMLElement | null>(null);
        const settings = ref<HTMLElement | null>(null);
        seen.log = useVueEventLog(log, { interval: 0 });
        seen.bar = useVueGlobalBar(bar);
        seen.say = useVueAnnouncer(live, { delay: 0, clearAfter: 0 });
        useVueTruncate(cut);
        seen.settings = useVueSettingsLayout(settings, {});
        return () =>
          ready.value
            ? h('div', [
                h('div', { ref: log, id: 'log' }, [
                  h('ol', { 'data-scope': 'event-log', 'data-part': 'list' }),
                ]),
                h('div', { ref: bar, id: 'bar' }),
                h('div', { ref: live, id: 'live' }, regions(h as unknown as Make)),
                h('span', { ref: cut, id: 'cut' }, 'value'),
                h('form', { ref: settings, id: 'settings' }),
              ])
            : h('p');
      },
    });
    const host = document.createElement('div');
    document.body.append(host);
    const app = createApp(App);
    app.mount(host);
    expect((seen.log as { value: unknown }).value).toBeNull();
    ready.value = true;
    await nextTick();
    expect((seen.log as { value: unknown }).value).not.toBeNull();
    expect((seen.bar as { value: unknown }).value).not.toBeNull();
    (seen.say as (message: string) => void)('Ready');
    vi.advanceTimersByTime(50);
    expect(host.querySelector('#live [data-part="polite"]')!.textContent).toBe('Ready');
    app.unmount();
    vi.useRealTimers();
  });
});
