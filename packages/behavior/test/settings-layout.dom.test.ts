// @vitest-environment happy-dom
/**
 * SettingsLayout's controller (#184, D-085) and its React and Vue hooks:
 * the root mirrors the save bar, the bar's first appearance is announced
 * once (never on load), and while anything is unsaved links that leave the
 * page, `livewire:navigate` and unload are held until Stay, Discard and
 * leave, or Save and leave.
 */
import { act, createElement, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';

import { settingsLayoutComponent } from '../src/alpine/settings-layout';
import { useSettingsLayout as useReactSettingsLayout } from '../src/react/settings-layout';
import { useSettingsLayout as useVueSettingsLayout } from '../src/vue/settings-layout';
import { ANNOUNCE_EVENT } from '../src/widgets/announcer';
import {
  attachSettingsLayout,
  SETTINGS_LEAVE_EVENT,
  SETTINGS_LEAVE_REQUEST_EVENT,
  type SettingsLayoutOptions,
} from '../src/widgets/settings-layout';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function layout(state = 'clean', changes = 0, errors = 0) {
  document.body.innerHTML = `
    <a id="away" href="/analytics/overview">Overview</a>
    <a id="hash" href="#privacy">Privacy</a>
    <a id="blank" href="/docs" target="_blank">Docs</a>
    <a id="download" href="/export.csv" download>Export</a>
    <a id="off" href="/help" data-settings-guard="off">Help</a>
    <a id="mail" href="mailto:help@example.com">Mail</a>
    <a id="wire" href="/analytics/goals" wire:navigate>Goals</a>
    <a id="wire-off" href="/analytics/help" wire:navigate data-settings-guard="off">Help</a>
    <div id="root" class="apui-settings-layout" data-scope="settings-layout" data-part="root">
      <div id="bar" data-scope="settings-layout" data-part="save-bar" role="region" aria-label="Unsaved changes"
        data-state="${state}" data-changes="${changes}" data-errors="${errors}">
        <a id="in-bar" href="/analytics/settings/help">Why?</a>
      </div>
    </div>`;
  return document.getElementById('root') as HTMLElement;
}

const setBar = (state: string, changes: number, errors = 0) => {
  const bar = document.getElementById('bar')!;
  bar.setAttribute('data-state', state);
  bar.setAttribute('data-changes', String(changes));
  bar.setAttribute('data-errors', String(errors));
};

/**
 * Clicks a link. Returns whether the guard held it; happy-dom would follow
 * a link nothing held, so the click is cancelled afterwards either way.
 */
const click = (id: string, init: MouseEventInit = {}) => {
  const link = document.getElementById(id)!;
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  let held: boolean | undefined;
  const settle = (e: Event) => {
    held = e.defaultPrevented;
    e.preventDefault();
  };
  link.addEventListener('click', settle);
  link.dispatchEvent(event);
  link.removeEventListener('click', settle);
  return { defaultPrevented: held ?? event.defaultPrevented };
};

function announcements() {
  const said: string[] = [];
  const listen = (event: Event) => said.push((event as CustomEvent).detail.message);
  window.addEventListener(ANNOUNCE_EVENT, listen);
  return { said, stop: () => window.removeEventListener(ANNOUNCE_EVENT, listen) };
}

function attach(options: SettingsLayoutOptions = {}, state = 'clean', changes = 0, errors = 0) {
  const root = layout(state, changes, errors);
  const navigate = vi.fn();
  const requests: string[] = [];
  const controller = attachSettingsLayout(root, {
    navigate,
    onLeaveRequest: (href) => requests.push(href),
    ...options,
  });
  return { root, controller, navigate, requests };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('attachSettingsLayout: the save bar', () => {
  it('mirrors the bar on the root and in the snapshot', async () => {
    const { root, controller } = attach();
    expect(root.hasAttribute('data-dirty')).toBe(false);
    expect(controller.snapshot()).toEqual({ state: 'clean', changes: 0, errors: 0 });

    setBar('invalid', 2, 2);
    await flush();
    expect(root.hasAttribute('data-dirty')).toBe(true);
    expect(controller.snapshot()).toEqual({ state: 'invalid', changes: 2, errors: 2 });

    setBar('clean', 0);
    await flush();
    expect(root.hasAttribute('data-dirty')).toBe(false);
    controller.destroy();
  });

  it('hides a clean bar with `hidden`, so headless mode hides it too (D-012)', async () => {
    const { controller } = attach();
    const bar = document.getElementById('bar')!;
    expect(bar.hidden).toBe(true);

    setBar('dirty', 1);
    await flush();
    expect(bar.hidden).toBe(false);
    setBar('saving', 1);
    await flush();
    expect(bar.hidden).toBe(false);

    setBar('clean', 0);
    await flush();
    expect(bar.hidden).toBe(true);
    controller.destroy();
  });

  it('works out the state when the bar has none, and ignores an unknown one', async () => {
    const { controller } = attach();
    const bar = document.getElementById('bar')!;
    bar.removeAttribute('data-state');
    bar.setAttribute('data-changes', '3');
    bar.setAttribute('data-errors', '1');
    controller.update();
    expect(controller.snapshot().state).toBe('invalid');
    bar.setAttribute('data-state', 'weird');
    bar.setAttribute('data-errors', '0');
    controller.update();
    expect(controller.snapshot().state).toBe('dirty');
    controller.destroy();
  });

  it('announces the bar once when it appears, never on load', async () => {
    const { said, stop } = announcements();
    const loaded = attach({}, 'dirty', 1);
    await flush();
    expect(said).toEqual([]);
    loaded.controller.destroy();

    const { controller } = attach();
    setBar('dirty', 1);
    await flush();
    setBar('dirty', 2);
    await flush();
    setBar('invalid', 2, 1);
    await flush();
    expect(said).toEqual([
      '1 unsaved change. Save or discard them with the bar at the bottom of the page.',
    ]);

    setBar('clean', 0);
    await flush();
    setBar('dirty', 3);
    await flush();
    expect(said).toHaveLength(2);
    expect(said[1]).toMatch(/^3 unsaved changes\./);
    controller.destroy();
    stop();
  });

  it('stays quiet with announce: false, and translates the sentence', async () => {
    const { said, stop } = announcements();
    const quiet = attach({ announce: false });
    setBar('dirty', 1);
    await flush();
    expect(said).toEqual([]);
    quiet.controller.destroy();

    const translated = attach({
      strings: { changesOne: '{count} cambio', announce: '{changes}.' },
    });
    setBar('dirty', 1);
    await flush();
    expect(said).toEqual(['1 cambio.']);
    translated.controller.destroy();
    stop();
  });
});

describe('attachSettingsLayout: the leave guard', () => {
  it("doesn't hold anything while clean", () => {
    const { controller, requests } = attach();
    expect(click('away').defaultPrevented).toBe(false);
    expect(controller.requestLeave('/x')).toBe(false);
    expect(requests).toEqual([]);
    controller.destroy();
  });

  it('holds a link that leaves the page while dirty', () => {
    const { root, controller, requests } = attach({}, 'dirty', 2);
    const heard: string[] = [];
    root.addEventListener(SETTINGS_LEAVE_REQUEST_EVENT, (event) =>
      heard.push((event as CustomEvent).detail.href),
    );
    const event = click('away');
    expect(event.defaultPrevented).toBe(true);
    expect(requests).toEqual([new URL('/analytics/overview', location.href).href]);
    expect(heard).toEqual(requests);
    expect(controller.pending()).toBe(requests[0]);
    controller.destroy();
  });

  it('lets through links that keep the page or open elsewhere', () => {
    const { controller, requests } = attach({}, 'dirty', 2);
    for (const id of ['hash', 'blank', 'download', 'off', 'mail', 'in-bar']) {
      expect(click(id).defaultPrevented, id).toBe(false);
    }
    for (const init of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) {
      expect(click('away', init).defaultPrevented).toBe(false);
    }
    expect(requests).toEqual([]);
    controller.destroy();
  });

  it('stops the click reaching wire:navigate and router handlers', () => {
    const { controller } = attach({}, 'dirty', 1);
    const handler = vi.fn();
    document.getElementById('wire')!.addEventListener('click', handler);
    click('wire');
    expect(handler).not.toHaveBeenCalled();
    controller.destroy();
  });

  it('holds livewire:navigate while dirty', () => {
    const { controller, requests } = attach({}, 'dirty', 1);
    const event = new CustomEvent('livewire:navigate', {
      cancelable: true,
      detail: { url: new URL('https://example.test/analytics/bots') },
    });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(requests).toEqual(['https://example.test/analytics/bots']);
    controller.destroy();
  });

  it('asks before unload while dirty, and not after', async () => {
    const { controller } = attach({}, 'dirty', 1);
    const dirty = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);

    setBar('clean', 0);
    await flush();
    const clean = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);
    controller.destroy();
  });

  it('guards nothing with guard: false', () => {
    const { controller, requests } = attach({ guard: false }, 'dirty', 1);
    expect(click('away').defaultPrevented).toBe(false);
    expect(requests).toEqual([]);
    controller.destroy();
  });

  it('stays, with focus back on the link', () => {
    const { controller, navigate } = attach({}, 'dirty', 1);
    click('away');
    controller.stay();
    expect(controller.pending()).toBeNull();
    expect(document.activeElement?.id).toBe('away');
    expect(navigate).not.toHaveBeenCalled();
    controller.destroy();
  });

  it('discards and leaves, unless a leave listener cancels', () => {
    const { root, controller, navigate } = attach({}, 'dirty', 1);
    const details: unknown[] = [];
    const cancel = (event: Event) => {
      details.push((event as CustomEvent).detail);
      event.preventDefault();
    };
    root.addEventListener(SETTINGS_LEAVE_EVENT, cancel);
    click('away');
    controller.discardAndLeave();
    expect(navigate).not.toHaveBeenCalled();
    expect(controller.pending()).toBeNull();
    root.removeEventListener(SETTINGS_LEAVE_EVENT, cancel);

    click('away');
    controller.discardAndLeave();
    const href = new URL('/analytics/overview', location.href).href;
    expect(details).toEqual([{ href, action: 'discard' }]);
    expect(navigate).toHaveBeenCalledWith(href);
    controller.destroy();
  });

  it("doesn't ask again on unload after Discard and leave, until the page changes", async () => {
    const { controller } = attach({}, 'dirty', 1);
    click('away');
    controller.discardAndLeave();
    await flush();
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(false);

    // A client-side route kept the page: a new change turns the guard back on.
    setBar('dirty', 2);
    await flush();
    const again = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(again);
    expect(again.defaultPrevented).toBe(true);
    controller.destroy();
  });

  it('saves and leaves only when the bar is clean afterwards', async () => {
    let fail = true;
    const onSave = vi.fn(async () => {
      setBar(fail ? 'invalid' : 'clean', fail ? 1 : 0, fail ? 1 : 0);
    });
    const { controller, navigate } = attach({ onSave }, 'dirty', 1);

    click('away');
    await expect(controller.saveAndLeave()).resolves.toBe(false);
    expect(navigate).not.toHaveBeenCalled();
    expect(controller.pending()).toBeNull();

    fail = false;
    click('away');
    await expect(controller.saveAndLeave()).resolves.toBe(true);
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(navigate).toHaveBeenCalledWith(new URL('/analytics/overview', location.href).href);
    controller.destroy();
  });

  it('stays when onSave resolves false, throws, or is missing', async () => {
    for (const onSave of [
      async () => false,
      async () => Promise.reject(new Error('no')),
      undefined,
    ]) {
      const { controller, navigate } = attach({ onSave }, 'dirty', 1);
      click('away');
      await expect(controller.saveAndLeave()).resolves.toBe(false);
      expect(navigate).not.toHaveBeenCalled();
      controller.destroy();
    }
  });

  it("doesn't hold the livewire:navigate an exempt wire:navigate link starts", () => {
    const { controller, requests } = attach({}, 'dirty', 1);
    // Livewire turns the click into livewire:navigate for the same address.
    const link = document.getElementById('wire-off')!;
    const navigateFromClick = () => {
      const event = new CustomEvent('livewire:navigate', {
        cancelable: true,
        detail: { url: new URL((link as HTMLAnchorElement).href) },
      });
      document.dispatchEvent(event);
      return event;
    };
    let navigation: Event | undefined;
    link.addEventListener('click', () => {
      navigation = navigateFromClick();
    });
    expect(click('wire-off').defaultPrevented).toBe(false);
    expect(navigation?.defaultPrevented).toBe(false);
    expect(requests).toEqual([]);

    // The pass is used once: the same address from elsewhere is held.
    expect(navigateFromClick().defaultPrevented).toBe(true);
    controller.destroy();
  });

  it('guards again when navigating throws', () => {
    const navigate = vi.fn(() => {
      throw new Error('router failed');
    });
    const { controller } = attach({ navigate }, 'dirty', 1);
    click('away');
    expect(() => controller.discardAndLeave()).toThrow('router failed');
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    expect(click('away').defaultPrevented).toBe(true);
    controller.destroy();
  });

  it("doesn't leave for an earlier request after Stay or a newer request", async () => {
    let finish: (() => void) | undefined;
    const onSave = () =>
      new Promise<void>((resolve) => {
        finish = () => {
          setBar('clean', 0);
          resolve();
        };
      });
    const { controller, navigate, requests } = attach({ onSave }, 'dirty', 1);
    click('away');
    const saving = controller.saveAndLeave();
    click('wire');
    expect(requests).toHaveLength(2);
    finish!();
    await expect(saving).resolves.toBe(false);
    expect(navigate).not.toHaveBeenCalled();
    controller.destroy();
  });

  it('keeps a newer request when an earlier save fails', async () => {
    let fail: (() => void) | undefined;
    const onSave = () =>
      new Promise<boolean>((resolve) => {
        fail = () => resolve(false);
      });
    const { controller } = attach({ onSave }, 'dirty', 1);
    click('away');
    const saving = controller.saveAndLeave();
    click('wire');
    fail!();
    await expect(saving).resolves.toBe(false);
    expect(controller.pending()).toBe(new URL('/analytics/goals', location.href).href);
    controller.destroy();
  });

  it('stops guarding once destroyed', () => {
    const { root, controller, requests } = attach({}, 'dirty', 1);
    controller.destroy();
    expect(click('away').defaultPrevented).toBe(false);
    expect(requests).toEqual([]);
    expect(root.hasAttribute('data-dirty')).toBe(false);
  });
});

describe('apuiSettingsLayout (Alpine)', () => {
  it('opens on a held link and saves through $wire', async () => {
    const root = layout('dirty', 1);
    const data = settingsLayoutComponent({ navigate: vi.fn() } as never) as ReturnType<
      typeof settingsLayoutComponent
    > & { $el: HTMLElement; $wire: { call: (m: string) => Promise<void> } };
    const call = vi.fn(async () => setBar('clean', 0));
    Object.assign(data, { $el: root, $wire: { call } });
    data.init.call(data as never);

    click('away');
    expect(data.leaving).toBe(true);
    expect(data.leaveHref).toBe(new URL('/analytics/overview', location.href).href);

    data.stay.call(data as never);
    expect(data.leaving).toBe(false);
    expect(data.leaveHref).toBeNull();

    click('away');
    await expect(data.saveAndLeave.call(data as never)).resolves.toBe(true);
    expect(call).toHaveBeenCalledWith('save');
    data.destroy();
  });

  it('clears leaveHref on discardAndLeave, even when a leave listener cancels it', () => {
    const root = layout('dirty', 1);
    const navigate = vi.fn();
    const data = settingsLayoutComponent({ navigate } as never) as ReturnType<
      typeof settingsLayoutComponent
    > & { $el: HTMLElement };
    Object.assign(data, { $el: root });
    data.init.call(data as never);
    root.addEventListener('leave', (event) => event.preventDefault());

    click('away');
    expect(data.leaveHref).not.toBeNull();
    data.discardAndLeave.call(data as never);
    expect(navigate).not.toHaveBeenCalled();
    expect(data.leaving).toBe(false);
    expect(data.leaveHref).toBeNull();
    data.destroy();
  });
});

describe('React useSettingsLayout', () => {
  it('opens on a held link and leaves after a save that clears the bar', async () => {
    const navigate = vi.fn();
    let api: ReturnType<typeof useReactSettingsLayout> | undefined;
    let setChanges: ((n: number) => void) | undefined;
    function Page() {
      const root = useRef<HTMLDivElement>(null);
      const [changes, set] = useState(1);
      setChanges = set;
      api = useReactSettingsLayout(root, {
        navigate,
        onSave: async () => {
          set(0);
        },
      });
      return createElement(
        'div',
        { ref: root, 'data-scope': 'settings-layout', 'data-part': 'root' },
        createElement('a', { id: 'r-away', href: '/analytics/pages' }, 'Pages'),
        createElement('div', {
          'data-scope': 'settings-layout',
          'data-part': 'save-bar',
          'data-state': changes ? 'dirty' : 'clean',
          'data-changes': changes,
          'data-errors': 0,
        }),
      );
    }
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => root.render(createElement(Page)));

    await act(async () => {
      click('r-away');
    });
    expect(api!.leaving).toBe(true);
    act(() => api!.stay());
    expect(api!.leaving).toBe(false);

    await act(async () => {
      click('r-away');
    });
    // Not inside act(): act holds renders until its callback settles, and the
    // hook waits for the render that shows the save.
    const leaving = api!.saveAndLeave();
    await act(async () => {
      await flush();
    });
    await expect(leaving).resolves.toBe(true);
    expect(navigate).toHaveBeenCalledWith(new URL('/analytics/pages', location.href).href);

    // Unmounted, the guard is gone: a dirty page no longer holds unload.
    await act(async () => setChanges!(2));
    act(() => root.unmount());
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(false);
  });
});

describe('React useSettingsLayout teardown', () => {
  it('settles a save that finishes after unmount', async () => {
    let finish: (() => void) | undefined;
    let api: ReturnType<typeof useReactSettingsLayout> | undefined;
    function Page() {
      const root = useRef<HTMLDivElement>(null);
      api = useReactSettingsLayout(root, {
        navigate: vi.fn(),
        onSave: () =>
          new Promise<void>((resolve) => {
            finish = resolve;
          }),
      });
      return createElement(
        'div',
        { ref: root, 'data-scope': 'settings-layout', 'data-part': 'root' },
        createElement('a', { id: 't-away', href: '/analytics/pages' }, 'Pages'),
        createElement('div', {
          'data-scope': 'settings-layout',
          'data-part': 'save-bar',
          'data-state': 'dirty',
          'data-changes': 1,
          'data-errors': 0,
        }),
      );
    }
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => root.render(createElement(Page)));
    await act(async () => {
      click('t-away');
    });
    const saving = api!.saveAndLeave();
    act(() => root.unmount());
    finish!();
    await expect(saving).resolves.toBe(false);
  });
});

describe('Vue useSettingsLayout', () => {
  it('opens on a held link and discards and leaves', async () => {
    const navigate = vi.fn();
    let api: ReturnType<typeof useVueSettingsLayout> | undefined;
    const Page = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        const changes = ref(2);
        api = useVueSettingsLayout(root, () => ({ navigate }));
        return () =>
          h('div', { ref: root, 'data-scope': 'settings-layout', 'data-part': 'root' }, [
            h('a', { id: 'v-away', href: '/analytics/audience' }, 'Audience'),
            h('div', {
              'data-scope': 'settings-layout',
              'data-part': 'save-bar',
              'data-state': changes.value ? 'dirty' : 'clean',
              'data-changes': changes.value,
              'data-errors': 0,
            }),
          ]);
      },
    });
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp(Page);
    app.mount(container);
    await nextTick();

    click('v-away');
    expect(api!.leaving.value).toBe(true);
    api!.discardAndLeave();
    expect(api!.leaving.value).toBe(false);
    expect(navigate).toHaveBeenCalledWith(new URL('/analytics/audience', location.href).href);
    app.unmount();
  });
});
