// @vitest-environment happy-dom
/**
 * LiveIndicator (#179, D-078): the text for each state and the short relative
 * time, the announcement rules (each pause, failure and resume once; hidden
 * and updating never), and the controller, the Alpine component and the
 * React and Vue hooks that keep the time current and send the announcements
 * through the bubbling `announce` event, never a live region of their own.
 */
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, defineComponent, h, nextTick, reactive, ref } from 'vue';

import { liveIndicatorComponent } from '../src/alpine/live-indicator';
import { useLiveIndicator as useReactLiveIndicator } from '../src/react/live-indicator';
import { useLiveIndicator as useVueLiveIndicator } from '../src/vue/live-indicator';
import {
  attachLiveIndicator,
  createLiveIndicatorAnnouncer,
  LIVE_INDICATOR_STRINGS,
  liveIndicatorLabel,
  liveIndicatorRefresh,
  liveIndicatorRetryIn,
  liveIndicatorState,
  liveIndicatorTicks,
  liveIndicatorTime,
  type LiveIndicatorState,
} from '../src/widgets/live-indicator';

const NOW = Date.parse('2026-12-15T13:46:08Z');
const ago = (seconds: number) => new Date(NOW - seconds * 1000).toISOString();
/** What Intl itself writes, so the tests hold on every runtime's ICU data. */
const narrow = (value: number, unit: Intl.RelativeTimeFormatUnit, locale = 'en') =>
  new Intl.RelativeTimeFormat(locale, { numeric: 'always', style: 'narrow' }).format(value, unit);

describe('liveIndicatorTime and liveIndicatorLabel', () => {
  it('reads how long ago, short: just now, then seconds, minutes, hours and days', () => {
    const at = (seconds: number) => liveIndicatorTime(ago(seconds), { now: NOW, locale: 'en' });
    expect(at(0)).toBe('just now');
    expect(at(1)).toBe('just now');
    expect(at(3)).toBe(narrow(-3, 'second'));
    expect(at(45)).toBe(narrow(-45, 'second'));
    expect(at(125)).toBe(narrow(-2, 'minute'));
    expect(at(3 * 3600 + 20)).toBe(narrow(-3, 'hour'));
    expect(at(50 * 3600)).toBe(narrow(-2, 'day'));
    // A clock ahead of this one, and no time at all.
    expect(liveIndicatorTime(new Date(NOW + 60_000), { now: NOW })).toBe('just now');
    expect(liveIndicatorTime(null, { now: NOW })).toBe('');
    expect(liveIndicatorTime('not a date', { now: NOW })).toBe('');
  });

  it('follows the locale, and falls back for one Intl rejects', () => {
    expect(liveIndicatorTime(ago(3), { now: NOW, locale: 'de' })).toBe(narrow(-3, 'second', 'de'));
    expect(liveIndicatorTime(ago(3), { now: NOW, locale: 'not_a-locale!' })).toBeTruthy();
  });

  it('writes each state, with and without the time', () => {
    const text = (state: LiveIndicatorState, seconds?: number) =>
      liveIndicatorLabel(state, {
        updatedAt: seconds === undefined ? undefined : ago(seconds),
        now: NOW,
        locale: 'en',
      });
    const s3 = narrow(-3, 'second');
    const s45 = narrow(-45, 'second');
    expect(text('live', 3)).toBe(`Live · updated ${s3}`);
    expect(text('live')).toBe('Live');
    expect(text('paused', 3)).toBe(`Paused · updated ${s3}`);
    expect(text('paused')).toBe('Paused');
    expect(text('hidden', 3)).toBe('Live · paused while this tab is hidden');
    expect(text('updating', 3)).toBe('Live · updating…');
    expect(text('error', 45)).toBe(`Live · last updated ${s45}`);
    expect(text('error')).toBe("Couldn't update");
  });

  it('takes replacement strings, keeping the built-in ones it leaves out', () => {
    expect(
      liveIndicatorLabel('live', {
        updatedAt: ago(0),
        now: NOW,
        strings: { liveAt: 'En direct · {time}', justNow: "à l'instant", hidden: '' },
      }),
    ).toBe("En direct · à l'instant");
    expect(liveIndicatorLabel('hidden', { strings: { hidden: '' } })).toBe(
      LIVE_INDICATOR_STRINGS.hidden,
    );
  });

  it('reads unknown states as live, and only whole, non-negative retry times', () => {
    expect(liveIndicatorState('nope')).toBe('live');
    expect(liveIndicatorState('error')).toBe('error');
    expect(liveIndicatorRetryIn('10')).toBe(10);
    expect(liveIndicatorRetryIn(9.6)).toBe(10);
    expect(liveIndicatorRetryIn(-1)).toBeNull();
    expect(liveIndicatorRetryIn('')).toBeNull();
    expect(liveIndicatorRetryIn(Number.NaN)).toBeNull();
  });

  it('ticks only while the time shows: every second under a minute, then every 30 seconds', () => {
    expect(liveIndicatorTicks('live', { updatedAt: ago(3) })).toBe(true);
    expect(liveIndicatorTicks('error', { updatedAt: ago(3) })).toBe(true);
    expect(liveIndicatorTicks('paused', { updatedAt: ago(3) })).toBe(true);
    expect(liveIndicatorTicks('hidden', { updatedAt: ago(3) })).toBe(false);
    expect(liveIndicatorTicks('updating', { updatedAt: ago(3) })).toBe(false);
    expect(liveIndicatorTicks('live', {})).toBe(false);
    expect(liveIndicatorRefresh(ago(3), NOW)).toBe(1000);
    expect(liveIndicatorRefresh(ago(90), NOW)).toBe(30_000);
  });
});

describe('createLiveIndicatorAnnouncer', () => {
  it('announces each pause, failure and resume once, and never hidden or updating', () => {
    const announcer = createLiveIndicatorAnnouncer();
    announcer.assume('live');
    const say = (state: LiveIndicatorState, retryIn?: number) =>
      announcer.update(state, { retryIn, locale: 'en' });
    expect(say('live')).toBe('');
    expect(say('updating')).toBe('');
    expect(say('paused')).toBe('Live updates paused.');
    expect(say('paused')).toBe('');
    expect(say('updating')).toBe('Live updates resumed.');
    expect(say('live')).toBe('');
    expect(say('error', 10)).toBe('Live updates failed. Retrying in 10 seconds.');
    // Still failing on the next try: not said again.
    expect(say('error', 20)).toBe('');
    expect(say('live')).toBe('Live updates resumed.');
    expect(say('hidden')).toBe('');
    expect(say('updating')).toBe('');
    expect(say('error')).toBe('Live updates failed.');
  });

  it('keeps hidden out of the comparison, so a failure the tab was hidden through still resolves', () => {
    const announcer = createLiveIndicatorAnnouncer();
    announcer.assume('error');
    expect(announcer.update('hidden')).toBe('');
    expect(announcer.update('updating')).toBe('Live updates resumed.');
  });

  it("doesn't announce the state it starts in, and starting hidden counts as running", () => {
    const paused = createLiveIndicatorAnnouncer();
    paused.assume('paused');
    expect(paused.update('paused')).toBe('');
    const hidden = createLiveIndicatorAnnouncer();
    hidden.assume('hidden');
    expect(hidden.update('live')).toBe('');
    expect(hidden.update('paused')).toBe('Live updates paused.');
  });

  it('formats the retry for the locale, and takes the page’s own wording', () => {
    const announcer = createLiveIndicatorAnnouncer();
    announcer.assume('live');
    expect(
      announcer.update('error', {
        retryIn: 1500,
        locale: 'de',
        strings: { announceError: 'Realtime: neuer Versuch in {seconds} Sekunden.' },
      }),
    ).toBe(`Realtime: neuer Versuch in ${new Intl.NumberFormat('de').format(1500)} Sekunden.`);
  });

  it('says one second in the singular', () => {
    const announcer = createLiveIndicatorAnnouncer();
    announcer.assume('live');
    expect(announcer.update('error', { retryIn: 1, locale: 'en' })).toBe(
      'Live updates failed. Retrying in 1 second.',
    );
  });

  it('never lets the English singular shadow a translated announcement', () => {
    const announcer = createLiveIndicatorAnnouncer();
    announcer.assume('live');
    expect(
      announcer.update('error', {
        retryIn: 1,
        locale: 'de',
        strings: { announceError: 'Neuer Versuch in {seconds} Sekunden.' },
      }),
    ).toBe('Neuer Versuch in 1 Sekunden.');
  });

  it('picks a |-separated plural form for Arabic', () => {
    const announcer = createLiveIndicatorAnnouncer();
    announcer.assume('live');
    const strings = {
      announceError: 'z|o|ثانيتين|{seconds} ثوانٍ|{seconds} ثانية|{seconds} ثانية',
    };
    expect(announcer.update('error', { retryIn: 2, locale: 'ar', strings })).toBe('ثانيتين');
  });
});

/** A server-rendered indicator, as Livewire UI Components renders it. */
function rendered(state: string, updatedAt?: string, retryIn?: number): HTMLElement {
  const root = document.createElement('span');
  root.className = 'apui-live-indicator';
  root.dataset.scope = 'live-indicator';
  root.dataset.part = 'root';
  root.dataset.state = state;
  if (updatedAt) root.dataset.updatedAt = updatedAt;
  if (retryIn !== undefined) root.dataset.retryIn = String(retryIn);
  root.innerHTML =
    '<span data-scope="live-indicator" data-part="dot" aria-hidden="true"></span><span data-scope="live-indicator" data-part="label">Live</span>';
  document.body.append(root);
  return root;
}

const labelOf = (root: Element) => root.querySelector('[data-part="label"]')!.textContent ?? '';

/** Collects what reaches the page's Announcer. */
function listen() {
  const heard: { message: string; politeness?: string }[] = [];
  const onAnnounce = (event: Event) =>
    heard.push((event as CustomEvent<{ message: string; politeness?: string }>).detail);
  document.addEventListener('announce', onAnnounce);
  return { heard, stop: () => document.removeEventListener('announce', onAnnounce) };
}

const flush = () => new Promise<void>((resolve) => queueMicrotask(resolve));

describe('attachLiveIndicator', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('writes the text, keeps the time current and stops on destroy', () => {
    const root = rendered('live', ago(3));
    const live = attachLiveIndicator(root, { locale: 'en' });
    expect(labelOf(root)).toBe(`Live · updated ${narrow(-3, 'second')}`);
    vi.advanceTimersByTime(2000);
    expect(labelOf(root)).toBe(`Live · updated ${narrow(-5, 'second')}`);
    live.destroy();
    vi.advanceTimersByTime(5000);
    expect(labelOf(root)).toBe(`Live · updated ${narrow(-5, 'second')}`);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('follows a re-render of its attributes and announces each change once, never on load', async () => {
    const { heard, stop } = listen();
    const root = rendered('error', ago(45), 10);
    const live = attachLiveIndicator(root, { locale: 'en' });
    expect(heard).toEqual([]);

    root.dataset.retryIn = '20';
    await flush();
    expect(heard).toEqual([]);

    root.dataset.state = 'live';
    root.dataset.updatedAt = ago(0);
    await flush();
    expect(labelOf(root)).toBe('Live · updated just now');
    expect(heard).toEqual([{ message: 'Live updates resumed.', politeness: 'polite' }]);

    root.dataset.state = 'hidden';
    await flush();
    expect(labelOf(root)).toBe('Live · paused while this tab is hidden');
    expect(heard).toHaveLength(1);
    // No time while hidden, so nothing ticks.
    expect(vi.getTimerCount()).toBe(0);

    live.update({ state: 'paused' });
    expect(root.dataset.state).toBe('paused');
    expect(heard.at(-1)?.message).toBe('Live updates paused.');
    live.update({ state: 'error', retryIn: 30 });
    expect(root.dataset.retryIn).toBe('30');
    expect(heard.at(-1)?.message).toBe('Live updates failed. Retrying in 30 seconds.');
    await flush();
    // update() applied it already; the observer doesn't run it twice.
    expect(heard).toHaveLength(3);
    live.destroy();
    stop();
  });

  it('stays quiet with announce off, and takes new strings without a state change', () => {
    const { heard, stop } = listen();
    const root = rendered('live', ago(3));
    const live = attachLiveIndicator(root, { locale: 'en', announce: false });
    live.update({ state: 'paused' });
    expect(heard).toEqual([]);
    live.update({ strings: { pausedAt: 'Angehalten · {time}' } });
    expect(labelOf(root)).toBe(`Angehalten · ${narrow(-3, 'second')}`);
    expect(live.label).toBe(labelOf(root));
    live.destroy();
    live.update({ state: 'live' });
    expect(root.dataset.state).toBe('paused');
    stop();
  });

  it('writes text, never markup, from strings', () => {
    const root = rendered('live');
    attachLiveIndicator(root, { strings: { live: '<img src=x onerror=alert(1)>' } }).destroy();
    expect(root.querySelector('img')).toBeNull();
    expect(labelOf(root)).toBe('<img src=x onerror=alert(1)>');
  });

  it('runs as the apuiLiveIndicator Alpine component, with set() from script', () => {
    const { heard, stop } = listen();
    const root = rendered('live', ago(3));
    const component = liveIndicatorComponent({ locale: 'en' });
    component.init.call({ $el: root });
    component.set('error', { retryIn: 10, updatedAt: ago(45) });
    expect(root.dataset.state).toBe('error');
    expect(labelOf(root)).toBe(`Live · last updated ${narrow(-45, 'second')}`);
    expect(heard.at(-1)?.message).toBe('Live updates failed. Retrying in 10 seconds.');
    component.destroy();
    expect(vi.getTimerCount()).toBe(0);
    stop();
  });
});

describe('useLiveIndicator', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('React: shows the time after mount, ticks, announces changes and stops on unmount', () => {
    const { heard, stop } = listen();
    function Indicator(props: { state: LiveIndicatorState; retryIn?: number; locale?: string }) {
      const ref = useRef<HTMLSpanElement>(null);
      const live = useReactLiveIndicator(ref, {
        state: props.state,
        updatedAt: ago(3),
        retryIn: props.retryIn,
        locale: props.locale ?? 'en',
      });
      return createElement(
        'span',
        { ref, className: 'apui-live-indicator', 'data-state': live.state },
        createElement('span', { 'data-scope': 'live-indicator', 'data-part': 'label' }, live.label),
      );
    }
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    const render = (props: { state: LiveIndicatorState; retryIn?: number }) =>
      act(() => root.render(createElement(Indicator, props)));
    const setProps = render;
    render({ state: 'live' });
    expect(labelOf(container)).toBe(`Live · updated ${narrow(-3, 'second')}`);
    act(() => vi.advanceTimersByTime(1000));
    expect(labelOf(container)).toBe(`Live · updated ${narrow(-4, 'second')}`);
    expect(heard).toEqual([]);

    setProps({ state: 'error', retryIn: 10 });
    expect(heard).toEqual([
      { message: 'Live updates failed. Retrying in 10 seconds.', politeness: 'polite' },
    ]);
    setProps({ state: 'error', retryIn: 20 });
    expect(heard).toHaveLength(1);
    setProps({ state: 'live' });
    expect(heard.at(-1)?.message).toBe('Live updates resumed.');

    act(() => root.unmount());
    expect(vi.getTimerCount()).toBe(0);
    stop();
  });

  it('Vue: follows its options, ticks, announces changes and stops on unmount', async () => {
    const { heard, stop } = listen();
    const props = reactive({ state: 'live' as LiveIndicatorState, locale: 'en' });
    let label: { value: string } | undefined;
    const Indicator = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        const live = useVueLiveIndicator(root, () => ({
          state: props.state,
          updatedAt: ago(3),
          retryIn: 10,
          locale: props.locale,
        }));
        label = live.label;
        return () =>
          h('span', { ref: root, class: 'apui-live-indicator', 'data-state': live.state.value }, [
            h('span', { 'data-scope': 'live-indicator', 'data-part': 'label' }, live.label.value),
          ]);
      },
    });
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp(Indicator);
    app.mount(container);
    await nextTick();
    expect(labelOf(container)).toBe(`Live · updated ${narrow(-3, 'second')}`);
    vi.advanceTimersByTime(1000);
    await nextTick();
    expect(labelOf(container)).toBe(`Live · updated ${narrow(-4, 'second')}`);

    props.state = 'paused';
    await nextTick();
    expect(heard).toEqual([{ message: 'Live updates paused.', politeness: 'polite' }]);
    props.locale = 'de';
    await nextTick();
    expect(labelOf(container)).toBe(`Paused · updated ${narrow(-4, 'second', 'de')}`);

    // The clock stops with the component: (happy-dom keeps a timer of its own, so count the text.)
    app.unmount();
    const last = label!.value;
    vi.advanceTimersByTime(5000);
    expect(label!.value).toBe(last);
    stop();
  });
});
