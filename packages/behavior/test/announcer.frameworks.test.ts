// @vitest-environment happy-dom
/**
 * Announcer (#175, D-073) through the React and Vue hooks: attached on
 * mount, `announce` and bubbling `announce` events speak into the polite
 * region, and unmounting stops listening.
 */
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, defineComponent, h, ref } from 'vue';

import { useAnnouncer as useReactAnnouncer } from '../src/react/announcer';
import { useAnnouncer as useVueAnnouncer } from '../src/vue/announcer';
import { announceFrom } from '../src/widgets/announcer';

const regions = () => [
  createElement('div', {
    key: 'p',
    'data-scope': 'announcer',
    'data-part': 'polite',
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  }),
  createElement('div', {
    key: 'a',
    'data-scope': 'announcer',
    'data-part': 'assertive',
    'aria-live': 'assertive',
    'aria-atomic': 'true',
  }),
];

const polite = (container: Element) => container.querySelector('[data-part="polite"]')!.textContent;
const assertive = (container: Element) =>
  container.querySelector('[data-part="assertive"]')!.textContent;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('React useAnnouncer', () => {
  it('speaks through announce() and announce events while mounted', () => {
    let say: ((m: string, p?: 'polite' | 'assertive') => void) | undefined;
    function Shell() {
      const root = useRef<HTMLDivElement>(null);
      say = useReactAnnouncer(root, { delay: 10, clearAfter: 0 });
      return createElement(
        'div',
        { ref: root, className: 'apui-announcer', 'data-scope': 'announcer', 'data-part': 'root' },
        regions(),
      );
    }
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    act(() => root.render(createElement(Shell)));

    act(() => say!('Report updated.'));
    act(() => vi.advanceTimersByTime(20));
    expect(polite(container)).toBe('Report updated.');

    act(() => say!('Retrying.', 'assertive'));
    act(() => vi.advanceTimersByTime(20));
    expect(assertive(container)).toBe('Retrying.');

    announceFrom(document.body, 'Filter removed.');
    act(() => vi.advanceTimersByTime(20));
    expect(polite(container)).toBe('Filter removed.');

    act(() => root.unmount());
    announceFrom(window, 'After unmount.');
    vi.advanceTimersByTime(20);
    expect(container.textContent).toBe('');
  });
});

describe('Vue useAnnouncer', () => {
  it('speaks through announce() and announce events while mounted', () => {
    let say: ((m: string) => void) | undefined;
    const Shell = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        say = useVueAnnouncer(root, () => ({ delay: 10, clearAfter: 0 }));
        return () =>
          h(
            'div',
            { ref: root, class: 'apui-announcer', 'data-scope': 'announcer', 'data-part': 'root' },
            [
              h('div', {
                'data-scope': 'announcer',
                'data-part': 'polite',
                role: 'status',
                'aria-live': 'polite',
                'aria-atomic': 'true',
              }),
              h('div', {
                'data-scope': 'announcer',
                'data-part': 'assertive',
                'aria-live': 'assertive',
                'aria-atomic': 'true',
              }),
            ],
          );
      },
    });
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp(Shell);
    app.mount(container);

    say!('Report updated.');
    vi.advanceTimersByTime(20);
    expect(polite(container)).toBe('Report updated.');

    announceFrom(document.body, 'Filter added.');
    vi.advanceTimersByTime(20);
    expect(polite(container)).toBe('Filter added.');

    app.unmount();
    announceFrom(window, 'After unmount.');
    vi.advanceTimersByTime(20);
    expect(container.textContent).toBe('');
  });
});
