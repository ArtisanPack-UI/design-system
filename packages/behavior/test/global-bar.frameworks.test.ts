// @vitest-environment happy-dom
/**
 * GlobalBar (#176, D-074) through the React and Vue hooks: the controller
 * attaches to the root after mount, copies the URL the options give (read
 * at copy time), announces through the bubbling `announce` event, and is
 * torn down on unmount.
 */
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';

import { useGlobalBar as useReactGlobalBar } from '../src/react/global-bar';
import { useGlobalBar as useVueGlobalBar } from '../src/vue/global-bar';
import type { GlobalBarController } from '../src/widgets/global-bar';

function clipboard() {
  const written: string[] = [];
  return { written, clipboard: { writeText: async (text: string) => void written.push(text) } };
}

describe('React', () => {
  it('attaches after mount, copies the current URL and announces', async () => {
    const { written, clipboard: board } = clipboard();
    let url = 'https://acme.com/a?range=7d';
    let copied = 'Copied';
    let controller: GlobalBarController | null = null;

    function Bar() {
      const root = useRef<HTMLDivElement>(null);
      const bar = useReactGlobalBar(root, {
        clipboard: board,
        url: () => url,
        copiedFor: 10,
        strings: { copied },
      });
      controller = bar.current;
      return createElement(
        'div',
        {
          ref: root,
          className: 'apui-global-bar',
          'data-scope': 'global-bar',
          'data-part': 'root',
        },
        createElement(
          'button',
          { type: 'button', id: 'copy', 'data-scope': 'global-bar', 'data-part': 'copyLink' },
          createElement(
            'span',
            { 'data-scope': 'global-bar', 'data-part': 'copyLabel' },
            'Copy link',
          ),
        ),
      );
    }

    const host = document.createElement('div');
    document.body.append(host);
    const announced: unknown[] = [];
    host.addEventListener('announce', (event) => announced.push((event as CustomEvent).detail));
    const root = createRoot(host);
    await act(async () => root.render(createElement(Bar)));
    await act(async () => root.render(createElement(Bar)));
    expect(controller).not.toBeNull();

    url = 'https://acme.com/a?range=28d';
    await act(async () => {
      host.querySelector<HTMLButtonElement>('#copy')!.click();
      await Promise.resolve();
    });
    expect(written).toEqual(['https://acme.com/a?range=28d']);
    expect(host.querySelector('#copy')!.textContent).toBe('Copied');
    expect(announced).toEqual([{ message: 'Link to this view copied', politeness: 'polite' }]);

    // Changed strings apply without re-attaching.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    copied = 'Kopiert';
    await act(async () => root.render(createElement(Bar)));
    await act(async () => {
      host.querySelector<HTMLButtonElement>('#copy')!.click();
      await Promise.resolve();
    });
    expect(host.querySelector('#copy')!.textContent).toBe('Kopiert');

    await act(async () => root.unmount());
    host.remove();
  });
});

describe('Vue', () => {
  it('attaches after mount, copies the current URL and is torn down on unmount', async () => {
    const { written, clipboard: board } = clipboard();
    const url = ref('https://acme.com/b?range=7d');
    const copied = ref('Copied');
    let controller: { value: GlobalBarController | null } | null = null;

    const Bar = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        controller = useVueGlobalBar(root, () => ({
          clipboard: board,
          url: () => url.value,
          copiedFor: 10,
          strings: { copied: copied.value },
        }));
        return () =>
          h(
            'div',
            {
              ref: root,
              class: 'apui-global-bar',
              'data-scope': 'global-bar',
              'data-part': 'root',
            },
            [
              h(
                'button',
                { type: 'button', id: 'copy', 'data-scope': 'global-bar', 'data-part': 'copyLink' },
                [h('span', { 'data-scope': 'global-bar', 'data-part': 'copyLabel' }, 'Copy link')],
              ),
            ],
          );
      },
    });

    const host = document.createElement('div');
    document.body.append(host);
    const app = createApp(Bar);
    app.mount(host);
    await nextTick();
    expect(controller!.value).not.toBeNull();

    url.value = 'https://acme.com/b?range=90d';
    host.querySelector<HTMLButtonElement>('#copy')!.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(written).toEqual(['https://acme.com/b?range=90d']);
    expect(host.querySelector('#copy')!.textContent).toBe('Copied');

    // Changed strings apply without re-attaching.
    await new Promise((resolve) => setTimeout(resolve, 20));
    copied.value = 'Kopiert';
    await nextTick();
    host.querySelector<HTMLButtonElement>('#copy')!.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(host.querySelector('#copy')!.textContent).toBe('Kopiert');

    app.unmount();
    expect(controller!.value).toBeNull();
    host.remove();
  });
});
