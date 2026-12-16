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
  it('settles at max rows when min is over max, instead of hanging', async () => {
    let api: ReactApi | null = null;
    function Builder() {
      const root = useRef<HTMLFieldSetElement>(null);
      api = useReactBuilder(root, { properties: PROPERTIES, min: 3, max: 2 });
      return createElement('fieldset', { ref: root });
    }
    const host = document.createElement('div');
    const root = createRoot(host);
    await act(async () => root.render(createElement(Builder)));
    expect(api!.conditions).toHaveLength(2);
    expect(api!.canRemove).toBe(false);
    await act(async () => root.unmount());
  });

  it('shows server errors until the field is edited, then the validate() result', async () => {
    let api: ReactApi | null = null;
    const rows: Condition[] = [{ id: 'x', property: 'seats', operator: 'gt', value: '' }];
    function Builder() {
      const root = useRef<HTMLFieldSetElement>(null);
      api = useReactBuilder(root, {
        properties: PROPERTIES,
        defaultValue: rows,
        errors: { x: { value: 'Required', operator: 'Pick one' } },
      });
      return createElement('fieldset', { ref: root });
    }
    const host = document.createElement('div');
    const root = createRoot(host);
    await act(async () => root.render(createElement(Builder)));
    expect(api!.errorFor('x', 'value')).toBe('Required');
    await act(async () => api!.set('x', 'value', 'x'));
    expect(api!.errorFor('x', 'value')).toBe('');
    expect(api!.errorFor('x', 'operator')).toBe('Pick one');
    await act(async () => void api!.validate());
    expect(api!.errorFor('x', 'value')).toBe('Enter a number.');
    expect(api!.errors.x).toEqual({ value: 'Enter a number.' });
    await act(async () => root.unmount());
  });

  it('gives controlled rows without ids an id and pads them to min, reporting the repair once', async () => {
    let api: ReactApi | null = null;
    const changes: Condition[][] = [];
    const value = [{ property: 'plan', operator: 'is', value: 'pro' }] as unknown as Condition[];
    function Builder() {
      const root = useRef<HTMLFieldSetElement>(null);
      api = useReactBuilder(root, {
        properties: PROPERTIES,
        value,
        min: 2,
        onValueChange: (next) => changes.push(next),
      });
      return createElement('fieldset', { ref: root });
    }
    const host = document.createElement('div');
    const root = createRoot(host);
    await act(async () => root.render(createElement(Builder)));
    await act(async () => root.render(createElement(Builder)));
    expect(api!.conditions).toHaveLength(2);
    expect(api!.conditions.every((row) => typeof row.id === 'string' && row.id !== '')).toBe(true);
    expect(api!.conditions[0]).toMatchObject({ property: 'plan', operator: 'is', value: 'pro' });
    expect(changes).toEqual([api!.conditions]);
    await act(async () => root.unmount());
  });

  it('attaches to a root that renders later, and follows a replaced one', async () => {
    let api: ReactApi | null = null;
    function Builder({ ready, version }: { ready: boolean; version: number }) {
      const root = useRef<HTMLFieldSetElement>(null);
      api = useReactBuilder(root, { properties: PROPERTIES });
      if (!ready) return null;
      return createElement(
        'fieldset',
        { ref: root, key: version, id: `root-${version}` },
        api.conditions.map((row) =>
          createElement(
            'div',
            {
              key: row.id,
              'data-scope': 'condition-builder',
              'data-part': 'row',
              'data-id': row.id,
            },
            createElement('input', { id: `v-${row.id}` }),
          ),
        ),
        createElement('button', {
          id: 'add',
          type: 'button',
          'data-scope': 'condition-builder',
          'data-part': 'add',
          onClick: () => api!.add(),
        }),
      );
    }
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(Builder, { ready: false, version: 1 })));
    await act(async () => root.render(createElement(Builder, { ready: true, version: 1 })));
    await act(async () => host.querySelector<HTMLButtonElement>('#add')!.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(document.activeElement?.id).toBe(`v-${api!.conditions[0]!.id}`);
    await act(async () => root.render(createElement(Builder, { ready: true, version: 2 })));
    await act(async () => host.querySelector<HTMLButtonElement>('#add')!.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(host.querySelector('#root-2')).not.toBeNull();
    expect(document.activeElement?.id).toBe(`v-${api!.conditions[1]!.id}`);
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
  it('settles at max rows when min is over max, and pads controlled rows', async () => {
    let clamped: VueApi | null = null;
    let controlled: VueApi | null = null;
    const changes: Condition[][] = [];
    const value = ref([
      { property: 'plan', operator: 'is', value: 'pro' },
    ] as unknown as Condition[]);
    const App = defineComponent({
      setup() {
        const a = ref<HTMLElement | null>(null);
        const b = ref<HTMLElement | null>(null);
        clamped = useVueBuilder(a, { properties: PROPERTIES, min: 3, max: 2 });
        controlled = useVueBuilder(b, () => ({
          properties: PROPERTIES,
          value: value.value,
          min: 2,
          onValueChange: (next: Condition[]) => {
            changes.push(next);
            value.value = next;
          },
        }));
        return () => h('div', [h('fieldset', { ref: a }), h('fieldset', { ref: b })]);
      },
    });
    const host = document.createElement('div');
    const app = createApp(App);
    app.mount(host);
    await nextTick();
    expect(clamped!.conditions.value).toHaveLength(2);
    expect(clamped!.canRemove.value).toBe(false);
    expect(controlled!.conditions.value).toHaveLength(2);
    expect(controlled!.conditions.value.every((row) => typeof row.id === 'string' && row.id)).toBe(
      true,
    );
    expect(changes).toHaveLength(1);
    expect(value.value).toBe(controlled!.conditions.value);
    app.unmount();
  });

  it('shows server errors until the field is edited, then the validate() result', async () => {
    let api: VueApi | null = null;
    const errors = ref({ x: { value: 'Required' } } as Record<string, { value?: string }>);
    const App = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        api = useVueBuilder(root, () => ({
          properties: PROPERTIES,
          defaultValue: [{ id: 'x', property: 'seats', operator: 'gt', value: '' }],
          errors: errors.value,
        }));
        return () => h('fieldset', { ref: root });
      },
    });
    const host = document.createElement('div');
    const app = createApp(App);
    app.mount(host);
    expect(api!.errorFor('x', 'value')).toBe('Required');
    api!.set('x', 'value', 'x');
    expect(api!.errorFor('x', 'value')).toBe('');
    api!.validate();
    expect(api!.errorFor('x', 'value')).toBe('Enter a number.');
    errors.value = { x: { value: 'Taken' } };
    await nextTick();
    expect(api!.errorFor('x', 'value')).toBe('Taken');
    app.unmount();
  });

  it('attaches to a root behind v-if when it renders, and to its replacement', async () => {
    let api: VueApi | null = null;
    const version = ref(0);
    const App = defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        api = useVueBuilder(root, { properties: PROPERTIES });
        return () =>
          version.value === 0
            ? h('p', 'Loading')
            : h('fieldset', { ref: root, key: version.value, id: `root-${version.value}` }, [
                ...api!.conditions.value.map((row) =>
                  h(
                    'div',
                    {
                      key: row.id,
                      'data-scope': 'condition-builder',
                      'data-part': 'row',
                      'data-id': row.id,
                    },
                    [h('input', { id: `v-${row.id}` })],
                  ),
                ),
                h('button', {
                  id: 'add',
                  type: 'button',
                  'data-scope': 'condition-builder',
                  'data-part': 'add',
                  onClick: () => api!.add(),
                }),
              ]);
      },
    });
    const host = document.createElement('div');
    document.body.append(host);
    const app = createApp(App);
    app.mount(host);
    version.value = 1;
    await nextTick();
    host.querySelector<HTMLButtonElement>('#add')!.click();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.activeElement?.id).toBe(`v-${api!.conditions.value[0]!.id}`);
    version.value = 2;
    await nextTick();
    host.querySelector<HTMLButtonElement>('#add')!.click();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(host.querySelector('#root-2')).not.toBeNull();
    expect(document.activeElement?.id).toBe(`v-${api!.conditions.value[1]!.id}`);
    app.unmount();
    host.remove();
  });
});
