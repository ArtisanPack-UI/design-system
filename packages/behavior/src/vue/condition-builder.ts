/**
 * `useConditionBuilder` for the Vue adapter (#183, D-084): ConditionBuilder's
 * rows on the shared helpers (`data/conditions`), with the controller
 * (`widgets/condition-builder`) moving focus and announcing adds and removals.
 *
 *   const root = ref<HTMLElement | null>(null);
 *   const model = defineModel<Condition[]>({ default: () => [] });
 *   const builder = useConditionBuilder(root, () => ({
 *     value: model.value, onValueChange: (next) => (model.value = next),
 *     properties: props.properties, max: props.max,
 *   }));
 *
 * Options are an object, a ref or a getter, read whenever they're used, so
 * changed properties, limits and strings apply at once. Without `value` the
 * rows are kept here, from `defaultValue`.
 */
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  type Ref,
  shallowRef,
  toValue,
  watch,
} from 'vue';

import {
  addCondition,
  type Condition,
  type ConditionErrors,
  conditionLimitText,
  conditionOperatorLabel,
  conditionOperators,
  conditionProperties,
  type ConditionProperty,
  conditionRemoveLabel,
  conditionRowLabel,
  type ConditionStrings,
  conditionValueControl,
  type ConditionValueControl,
  removeCondition,
  updateCondition,
  validateConditions,
} from '../data/conditions';
import {
  attachConditionBuilder,
  type ConditionBuilderController,
} from '../widgets/condition-builder';

export interface UseConditionBuilderOptions {
  /** The rows, controlled. Pair with `onValueChange` (v-model). */
  value?: Condition[];
  /** The rows to start from, uncontrolled. */
  defaultValue?: Condition[];
  /** Called with the new rows after every change. */
  onValueChange?: (value: Condition[]) => void;
  properties?: ConditionProperty[];
  /** @defaultValue 0 */
  min?: number;
  max?: number;
  strings?: ConditionStrings;
  /** @defaultValue true */
  announce?: boolean;
}

export interface ConditionBuilderApi {
  conditions: ComputedRef<Condition[]>;
  properties: ComputedRef<ConditionProperty[]>;
  canAdd: ComputedRef<boolean>;
  canRemove: ComputedRef<boolean>;
  limitText: ComputedRef<string>;
  add(): void;
  remove(id: string): void;
  set(id: string, field: 'property' | 'operator' | 'value', value: string): void;
  validate(): ConditionErrors;
  operators(row: Condition): { value: string; label: string }[];
  control(row: Condition): ConditionValueControl;
  rowLabel(index: number): string;
  removeLabel(index: number, row: Condition): string;
}

/** The rows, their helpers and the focus controller for a ConditionBuilder. */
export function useConditionBuilder(
  root: Ref<HTMLElement | null>,
  options: MaybeRefOrGetter<UseConditionBuilderOptions> = {},
): ConditionBuilderApi {
  const opts = () => toValue(options);
  const properties = computed(() => conditionProperties(opts().properties));
  const start = () => {
    let rows = opts().defaultValue ?? [];
    while (rows.length < (opts().min ?? 0))
      rows = addCondition(rows, properties.value, { max: opts().max });
    return rows;
  };
  const own: Ref<Condition[]> = shallowRef(start());
  const conditions = computed(() => opts().value ?? own.value);
  let controller: ConditionBuilderController | null = null;

  onMounted(() => {
    if (!root.value) return;
    controller = attachConditionBuilder(root.value, {
      announce: opts().announce,
      strings: opts().strings,
    });
  });
  watch(
    () => [opts().announce, opts().strings?.added, opts().strings?.removed] as const,
    ([announce, added, removed]) =>
      controller?.setOptions({ announce, strings: { added, removed } }),
  );
  // A patch may land before the observer runs: settle a pending move after it.
  watch(conditions, () => controller?.update(), { flush: 'post' });
  onBeforeUnmount(() => {
    controller?.destroy();
    controller = null;
  });

  const commit = (next: Condition[]) => {
    if (opts().value === undefined) own.value = next;
    opts().onValueChange?.(next);
  };
  const find = (key: string) => properties.value.find((property) => property.key === key);
  const strings = () => opts().strings ?? {};

  return {
    conditions,
    properties,
    canAdd: computed(() => opts().max === undefined || conditions.value.length < opts().max!),
    canRemove: computed(() => conditions.value.length > (opts().min ?? 0)),
    limitText: computed(() => {
      const max = opts().max;
      return max === undefined ? '' : conditionLimitText(max, strings());
    }),
    add: () => commit(addCondition(conditions.value, properties.value, { max: opts().max })),
    remove: (id) => commit(removeCondition(conditions.value, id, { min: opts().min })),
    set: (id, field, value) =>
      commit(
        updateCondition(conditions.value, id, { [field]: String(value ?? '') }, properties.value),
      ),
    validate: () => validateConditions(conditions.value, properties.value, strings()),
    operators: (row) => {
      const property = find(row.property);
      return conditionOperators(property).map((operator) => ({
        value: operator,
        label: conditionOperatorLabel(operator, property, strings()),
      }));
    },
    control: (row) => conditionValueControl(find(row.property), strings()),
    rowLabel: (index) => conditionRowLabel(index, strings()),
    removeLabel: (index, row) => conditionRemoveLabel(index, row, properties.value, strings()),
  };
}
