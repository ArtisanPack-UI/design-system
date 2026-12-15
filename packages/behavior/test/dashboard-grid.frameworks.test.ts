// @vitest-environment happy-dom
/**
 * DashboardGrid (#153) through the React and Vue hooks: the server render
 * carries the wide cells in reading order, the controller runs on the root
 * after mount, and the layout is controlled (a change the consumer doesn't
 * take is undone).
 */
import { act, createElement, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';

import { useDashboardGrid as useReactDashboardGrid } from '../src/react';
import { useDashboardGrid as useVueDashboardGrid } from '../src/vue';
import {
  createDashboardGrid,
  DASHBOARD_SIZES,
  type DashboardItem,
  type DashboardLayout,
} from '../src/widgets/dashboard-grid';

const LAYOUT: DashboardItem[] = [
  { id: 'orders', x: 4, y: 0, w: 4, h: 4, size: 'm' },
  { id: 'revenue', x: 0, y: 0, w: 4, h: 4, size: 'm' },
];

const key = (target: Element, name: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }),
  );

const cellOf = (container: Element, id: string) => {
  const el = container.querySelector<HTMLElement>(`[data-widget-id="${id}"]`)!;
  return [el.style.getPropertyValue('--apui-_col'), el.style.getPropertyValue('--apui-_row')];
};

describe('React', () => {
  type Props = { initial: DashboardLayout; accept: boolean; seen: DashboardLayout[] };

  function Dashboard({ initial, accept, seen }: Props) {
    const [layout, setLayout] = useState(initial);
    const grid = useReactDashboardGrid({
      layout,
      editing: true,
      onLayoutChange: (next) => {
        seen.push(next);
        if (accept) setLayout(next);
      },
    });
    return createElement(
      'div',
      {
        ref: grid.ref,
        className: 'apui-dashboard-grid',
        'data-scope': 'dashboard-grid',
        'data-part': 'root',
        'data-editing': '',
      },
      createElement(
        'div',
        { 'data-scope': 'dashboard-grid', 'data-part': 'grid', role: 'list' },
        grid.order.map((id) =>
          createElement(
            'div',
            {
              key: id,
              className: 'apui-dashboard-widget',
              'data-scope': 'dashboard-widget',
              'data-part': 'root',
              role: 'listitem',
              'data-widget-id': id,
              style: grid.itemStyle(id),
            },
            createElement(
              'button',
              {
                type: 'button',
                'data-scope': 'dashboard-widget',
                'data-part': 'grip',
                'aria-label': grid.gripLabel(id),
              },
              grid.sizeLabel(id),
            ),
          ),
        ),
      ),
    );
  }

  it('renders the wide cells in reading order on the server', () => {
    const html = renderToString(
      createElement(Dashboard, { initial: LAYOUT, accept: true, seen: [] }),
    );
    expect(html.indexOf('data-widget-id="revenue"')).toBeLessThan(
      html.indexOf('data-widget-id="orders"'),
    );
    expect(html).toContain('--apui-_col:5;--apui-_row:1;--apui-_w:4;--apui-_h:4');
    expect(html).toContain('aria-label="Move revenue"');
    expect(html).toContain('>Medium</button>');
  });

  it('moves by keyboard, re-renders in the new order and keeps focus on the grip', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const el = document.createElement('div');
    document.body.append(el);
    const root = createRoot(el);
    const seen: DashboardLayout[] = [];
    await act(() =>
      root.render(
        createElement(
          StrictMode,
          null,
          createElement(Dashboard, { initial: LAYOUT, accept: true, seen }),
        ),
      ),
    );
    const grip = () =>
      el.querySelector<HTMLElement>('[data-widget-id="revenue"] [data-part="grip"]')!;
    grip().focus();
    await act(async () => {
      key(grip(), ' ');
      key(grip(), 'ArrowDown');
      key(grip(), 'ArrowDown');
      key(grip(), 'ArrowDown');
      key(grip(), 'ArrowDown');
      key(grip(), 'Enter');
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(seen).toHaveLength(1);
    expect(seen[0]!.find((item) => item.id === 'revenue')).toMatchObject({ x: 0, y: 4 });
    expect(
      [...el.querySelectorAll('[data-widget-id]')].map((node) =>
        node.getAttribute('data-widget-id'),
      ),
    ).toEqual(['orders', 'revenue']);
    expect(cellOf(el, 'revenue')).toEqual(['1', '5']);
    expect(document.activeElement).toBe(grip());
    await act(() => root.unmount());
    el.remove();
  });

  it("undoes a change the consumer doesn't take", async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const root = createRoot(el);
    const seen: DashboardLayout[] = [];
    await act(() =>
      root.render(createElement(Dashboard, { initial: LAYOUT, accept: false, seen })),
    );
    const grip = el.querySelector<HTMLElement>('[data-widget-id="orders"] [data-part="grip"]')!;
    grip.focus();
    await act(async () => {
      key(grip, 'Enter');
      key(grip, 'ArrowDown');
      key(grip, 'Enter');
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(seen).toHaveLength(1);
    expect(cellOf(el, 'orders')).toEqual(['5', '1']);
    await act(() => root.unmount());
    el.remove();
  });
});

describe('Vue', () => {
  const Dashboard = defineComponent({
    props: {
      accept: { type: Boolean, default: true },
      loading: { type: Boolean, default: false },
    },
    emits: ['change'],
    setup(props, { emit }) {
      const layout = ref<DashboardLayout>(LAYOUT);
      const root = ref<HTMLElement | null>(null);
      const grid = useVueDashboardGrid(root, () => ({
        layout: layout.value,
        editing: true,
        onLayoutChange: (next) => {
          emit('change', next);
          if (props.accept) layout.value = next;
        },
      }));
      return () =>
        props.loading
          ? h('p', 'Loading')
          : h(
              'div',
              {
                ref: root,
                class: 'apui-dashboard-grid',
                'data-scope': 'dashboard-grid',
                'data-part': 'root',
              },
              h(
                'div',
                { 'data-scope': 'dashboard-grid', 'data-part': 'grid', role: 'list' },
                grid.order.value.map((id) =>
                  h(
                    'div',
                    {
                      key: id,
                      class: 'apui-dashboard-widget',
                      'data-scope': 'dashboard-widget',
                      'data-part': 'root',
                      'data-widget-id': id,
                      style: grid.itemStyle(id),
                    },
                    h(
                      'button',
                      { type: 'button', 'data-scope': 'dashboard-widget', 'data-part': 'grip' },
                      grid.removeLabel(id),
                    ),
                  ),
                ),
              ),
            );
    },
  });

  it('renders the wide cells in reading order on the server', async () => {
    const html = await renderVue(createSSRApp(Dashboard));
    expect(html.indexOf('data-widget-id="revenue"')).toBeLessThan(
      html.indexOf('data-widget-id="orders"'),
    );
    expect(html).toContain('--apui-_col:5;--apui-_row:1;--apui-_w:4;--apui-_h:4;');
    expect(html).toContain('Remove revenue');
  });

  it('moves by keyboard, and undoes a change the consumer does not take', async () => {
    for (const accept of [true, false]) {
      const el = document.createElement('div');
      document.body.append(el);
      const changes: DashboardLayout[] = [];
      const app = createApp(Dashboard, {
        accept,
        onChange: (next: DashboardLayout) => changes.push(next),
      });
      app.mount(el);
      await nextTick();
      const grip = el.querySelector<HTMLElement>('[data-widget-id="revenue"] [data-part="grip"]')!;
      grip.focus();
      key(grip, ' ');
      key(grip, 'ArrowRight', {});
      key(grip, 'ArrowDown');
      key(grip, ' ');
      await nextTick();
      await nextTick();
      expect(changes).toHaveLength(1);
      expect(changes[0]!.find((item) => item.id === 'revenue')).toMatchObject({ x: 1, y: 1 });
      expect(cellOf(el, 'revenue')).toEqual(accept ? ['2', '2'] : ['1', '1']);
      app.unmount();
      el.remove();
    }
  });

  it('starts editing on a root that renders after mount, behind a v-if', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const changes: DashboardLayout[] = [];
    const loading = ref(true);
    const app = createApp({
      render: () =>
        h(Dashboard, {
          loading: loading.value,
          onChange: (next: DashboardLayout) => changes.push(next),
        }),
    });
    app.mount(el);
    await nextTick();
    loading.value = false;
    await nextTick();
    await nextTick();
    const grip = el.querySelector<HTMLElement>('[data-widget-id="revenue"] [data-part="grip"]')!;
    grip.focus();
    key(grip, ' ');
    key(grip, 'ArrowDown');
    key(grip, ' ');
    await nextTick();
    expect(changes).toHaveLength(1);
    app.unmount();
    el.remove();
  });
});

describe('controller options', () => {
  const mount = () => {
    const root = document.createElement('div');
    root.innerHTML = `<div data-scope="dashboard-grid" data-part="grid">${LAYOUT.map(
      (item) =>
        `<div data-scope="dashboard-widget" data-part="root" data-widget-id="${item.id}">` +
        `<button type="button" data-scope="dashboard-widget" data-part="grip"></button></div>`,
    ).join('')}</div>`;
    document.body.append(root);
    const changes: DashboardLayout[] = [];
    const grid = createDashboardGrid(root, {
      layout: LAYOUT,
      editing: true,
      onLayoutChange: (next) => changes.push(next),
    });
    const grip = root.querySelector<HTMLElement>('[data-widget-id="revenue"] [data-part="grip"]')!;
    grip.focus();
    key(grip, ' ');
    key(grip, 'ArrowDown');
    return { root, grid, grip, changes };
  };

  it('drops a held widget when the column count changes', () => {
    const { root, grid, grip, changes } = mount();
    grid.update({ columns: 6 });
    expect(grid.active).toBeNull();
    key(grip, 'Escape');
    expect(changes).toEqual([]);
    grid.destroy();
    root.remove();
  });

  it('keeps a held widget when the same columns and sizes come again', () => {
    const { root, grid, grip, changes } = mount();
    grid.update({ columns: 12, sizes: DASHBOARD_SIZES.map((size) => ({ ...size })) });
    expect(grid.active).toBe('revenue');
    key(grip, ' ');
    expect(changes).toHaveLength(1);
    grid.destroy();
    root.remove();
  });
});
