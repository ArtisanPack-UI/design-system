// @vitest-environment happy-dom
/**
 * EventLog (#180, D-079) through the React and Vue hooks: attached on mount
 * with the first entries, later entries lists push only what's new, changed
 * strings and paused apply without reattaching, onPausedChange fires from
 * the Pause button, and unmounting stops the controller.
 */
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, defineComponent, h, nextTick, reactive, ref } from 'vue';

import { useEventLog as useReactEventLog } from '../src/react/event-log';
import { useEventLog as useVueEventLog } from '../src/vue/event-log';
import type { EventLogEntry } from '../src/data/event-log';

const T0 = Date.UTC(2026, 11, 14, 19, 46, 0);
const entry = (id: string, offset: number): EventLogEntry => ({
  id,
  time: T0 + offset,
  type: 'pageview',
  label: 'Page view',
  target: `/${id}`,
});

type Make = (tag: string, props: Record<string, unknown>, ...children: unknown[]) => unknown;

const parts = (make: Make): never[] =>
  [
    make(
      'div',
      { key: 't', 'data-scope': 'event-log', 'data-part': 'toolbar' },
      make('p', { 'data-scope': 'event-log', 'data-part': 'status' }),
      make(
        'button',
        { type: 'button', 'data-scope': 'event-log', 'data-part': 'pauseTrigger' },
        make('span', { 'data-scope': 'event-log', 'data-part': 'pauseLabel' }),
      ),
    ),
    make('ol', { key: 'l', 'data-scope': 'event-log', 'data-part': 'list' }),
  ] as never[];

const targets = () =>
  [...document.querySelectorAll('[data-part="target"]')].map((el) => el.textContent);
const label = () => document.querySelector('[data-part="pauseLabel"]')!.textContent;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('React useEventLog', () => {
  it('attaches, pushes only new entries, applies strings and paused, and fires onPausedChange', () => {
    const changes: boolean[] = [];
    type Props = { entries: EventLogEntry[]; strings?: Record<string, string>; paused?: boolean };
    function Log(props: Props) {
      const root = useRef<HTMLDivElement>(null);
      useEventLog(root, props);
      return createElement(
        'div',
        { ref: root, className: 'apui-event-log' },
        ...parts(createElement as unknown as Make),
      );
    }
    const useEventLog = (root: React.RefObject<HTMLDivElement | null>, props: Props) =>
      useReactEventLog(root, {
        ...props,
        interval: 0,
        onPausedChange: (paused) => changes.push(paused),
      });
    const container = document.createElement('div');
    document.body.append(container);
    const app = createRoot(container);
    act(() => app.render(createElement(Log, { entries: [entry('a', 0)] })));
    expect(targets()).toEqual(['/a']);

    act(() =>
      app.render(
        createElement(Log, {
          entries: [entry('a', 0), entry('b', 10)],
          strings: { pause: 'Pausieren' },
        }),
      ),
    );
    act(() => vi.advanceTimersByTime(10));
    expect(targets()).toEqual(['/b', '/a']);
    expect(label()).toBe('Pausieren');

    act(() => (document.querySelector('[data-part="pauseTrigger"]') as HTMLElement).click());
    expect(changes).toEqual([true]);
    expect(label()).toBe('Resume');

    act(() =>
      app.render(
        createElement(Log, {
          entries: [entry('a', 0), entry('b', 10)],
          strings: { pause: 'Pausieren' },
          paused: false,
        }),
      ),
    );
    expect(label()).toBe('Pausieren');

    // Unsetting strings goes back to the built-in ones instead of keeping the old.
    act(() =>
      app.render(createElement(Log, { entries: [entry('a', 0), entry('b', 10)], paused: false })),
    );
    expect(label()).toBe('Pause updates');

    act(() => app.unmount());
    expect(document.querySelector('[data-part="list"]')).toBeNull();
  });
});

describe('Vue useEventLog', () => {
  it('attaches, follows reactive options and tears down on unmount', async () => {
    const changes: boolean[] = [];
    const state = reactive<{ entries: EventLogEntry[]; strings: Record<string, string> }>({
      entries: [entry('a', 0)],
      strings: {},
    });
    const Log = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        useVueEventLog(root, () => ({
          entries: state.entries,
          strings: state.strings,
          interval: 0,
          onPausedChange: (paused: boolean) => changes.push(paused),
        }));
        return () => h('div', { ref: root, class: 'apui-event-log' }, parts(h as unknown as Make));
      },
    });
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp(Log);
    app.mount(container);
    expect(targets()).toEqual(['/a']);

    state.entries = [...state.entries, entry('b', 10)];
    state.strings = { pause: 'Pausieren' };
    await nextTick();
    vi.advanceTimersByTime(10);
    expect(targets()).toEqual(['/b', '/a']);
    expect(label()).toBe('Pausieren');

    (document.querySelector('[data-part="pauseTrigger"]') as HTMLElement).click();
    expect(changes).toEqual([true]);

    app.unmount();
    state.entries = [...state.entries, entry('c', 20)];
    await nextTick();
    vi.advanceTimersByTime(10);
    expect(document.querySelector('[data-part="list"]')).toBeNull();
  });
});
