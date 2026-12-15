// @vitest-environment happy-dom
/**
 * ConditionBuilder (#183, D-084) and TruncateMiddle (#182, D-083) through
 * the React and Vue adapters: uncontrolled and controlled rows, min and max,
 * changed options applied without attaching again, and the controllers torn
 * down on unmount.
 */
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';

import type { Condition, ConditionProperty } from '../src/data/conditions';
import {
  type ConditionBuilderApi as ReactApi,
  useConditionBuilder as useReactBuilder,
} from '../src/react/condition-builder';
import { useTruncateMiddle as useReactTruncate } from '../src/react/truncate-middle';
import {
  type ConditionBuilderApi as VueApi,
  useConditionBuilder as useVueBuilder,
} from '../src/vue/condition-builder';
import { useTruncateMiddle as useVueTruncate } from '../src/vue/truncate-middle';

const PROPERTIES: ConditionProperty[] = [
  { key: 'plan', label: 'Plan', type: 'enum', values: [{ value: 'pro', label: 'Pro' }] },
  { key: 'seats', label: 'Seats', type: 'number' },
];

describe('React', () => {
  it('keeps its own rows within min and max, and reports changes', async () => {
    let api: ReactApi | null = null;
    const changes: Condition[][] = [];
    function Builder() {
      const root = useRef<HTMLFieldSetElement>(null);
      api = useReactBuilder(root, {
        properties: PROPERTIES,
        min: 1,
        max: 2,
        onValueChange: (next) => changes.push(next),
      });
      return createElement('fieldset', {
        ref: root,
        'data-scope': 'condition-builder',
        'data-part': 'root',
      });
    }
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(Builder)));
    expect(api!.conditions).toHaveLength(1);
    expect(api!.canRemove).toBe(false);
    await act(async () => api!.add());
    expect(api!.conditions).toHaveLength(2);
    expect(api!.canAdd).toBe(false);
    expect(api!.limitText).toBe('Up to 2 conditions.');
    const second = api!.conditions[1]!.id;
    await act(async () => api!.set(second, 'property', 'seats'));
    expect(api!.conditions[1]).toMatchObject({ property: 'seats', operator: 'eq', value: '' });
    expect(api!.control(api!.conditions[1]!)).toEqual({ control: 'input', inputType: 'number' });
    expect(api!.validate()[second]).toEqual({ value: 'Enter a value.' });
    await act(async () => api!.remove(second));
    expect(api!.conditions).toHaveLength(1);
    expect(changes).toHaveLength(3);
    await act(async () => root.unmount());
    host.remove();
  });

  it('follows a controlled value and applies changed truncate options', async () => {
    let api: ReactApi | null = null;
    let truncated: boolean | null = null;
    let value: Condition[] = [{ id: 'x', property: 'plan', operator: 'is', value: 'pro' }];
    function Builder({ disabled }: { disabled: boolean }) {
      const root = useRef<HTMLFieldSetElement>(null);
      const span = useRef<HTMLSpanElement>(null);
      api = useReactBuilder(root, {
        properties: PROPERTIES,
        value,
        onValueChange: () => undefined,
      });
      truncated = useReactTruncate(span, { disabled });
      return createElement(
        'fieldset',
        { ref: root },
        createElement('span', { ref: span, className: 'apui-truncate-middle' }, 'x'),
      );
    }
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(Builder, { disabled: false })));
    // Controlled: add reports but doesn't change the rows until the parent does.
    await act(async () => api!.add());
    expect(api!.conditions).toHaveLength(1);
    value = [...value, { id: 'y', property: 'seats', operator: 'gt', value: '3' }];
    await act(async () => root.render(createElement(Builder, { disabled: true })));
    expect(api!.conditions.map((c) => c.id)).toEqual(['x', 'y']);
    expect(truncated).toBe(false);
    await act(async () => root.unmount());
    host.remove();
  });
});

describe('Vue', () => {
  it('keeps its own rows, reads options from a getter and tears down', async () => {
    let api: VueApi | null = null;
    const max = ref(2);
    const App = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        const span = ref<HTMLElement | null>(null);
        api = useVueBuilder(root, () => ({ properties: PROPERTIES, min: 1, max: max.value }));
        const truncated = useVueTruncate(span, { disabled: false });
        return () =>
          h('fieldset', { ref: root }, [
            h('span', {
              ref: span,
              class: 'apui-truncate-middle',
              'data-truncated': String(truncated.value),
            }),
          ]);
      },
    });
    const host = document.createElement('div');
    document.body.append(host);
    const app = createApp(App);
    app.mount(host);
    await nextTick();
    expect(api!.conditions.value).toHaveLength(1);
    api!.add();
    api!.add();
    expect(api!.conditions.value).toHaveLength(2);
    max.value = 3;
    expect(api!.canAdd.value).toBe(true);
    api!.add();
    expect(api!.conditions.value).toHaveLength(3);
    expect(api!.rowLabel(2)).toBe('Condition 3');
    app.unmount();
    host.remove();
  });
});
