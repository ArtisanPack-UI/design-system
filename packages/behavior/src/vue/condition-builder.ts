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
 * rows are kept here, from `defaultValue`. Rows without ids are given ids and
 * padded to `min`; a controlled value that needed that is reported once
 * through `onValueChange`. Server `errors` show through `errorFor(id, field)`
 * until that field is edited.
 */
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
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
  conditionMin,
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
  repairConditions,
  updateCondition,
  validateConditions,
} from '../data/conditions';
import {
  attachConditionBuilder,
  type ConditionBuilderController,
} from '../widgets/condition-builder';
import { watchRoot } from './root-effect';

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
  /** Per-row errors from the server, keyed by row id; replaced whenever this changes. */
  errors?: ConditionErrors;
  strings?: ConditionStrings;
  /** Catalogue language for the condition limit. */
  pluralLocale?: string;
  /** @defaultValue true */
  announce?: boolean;
}

type Field = 'property' | 'operator' | 'value';

export interface ConditionBuilderApi {
  conditions: ComputedRef<Condition[]>;
  properties: ComputedRef<ConditionProperty[]>;
  /** The errors shown: the server's, then `validate()`'s; a field's clears when it's edited. */
  errors: Ref<ConditionErrors>;
  canAdd: ComputedRef<boolean>;
  canRemove: ComputedRef<boolean>;
  limitText: ComputedRef<string>;
  add(): void;
  remove(id: string): void;
  set(id: string, field: Field, value: string): void;
  /** Checks every row; shows and returns the errors (empty when valid). */
  validate(): ConditionErrors;
  /** A row's error for one field, or `''`. */
  errorFor(id: string, field: Field): string;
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
  const min = () => conditionMin(opts().min, opts().max);
  const own: Ref<Condition[]> = shallowRef(
    repairConditions(opts().defaultValue ?? [], properties.value, { min: min(), max: opts().max }),
  );
  // A controlled value missing ids or rows, repaired until the parent takes the repair.
  const repaired = computed(() => {
    const value = opts().value;
    return value === undefined
      ? undefined
      : repairConditions(value, properties.value, { min: min(), max: opts().max });
  });
  const conditions = computed(() => repaired.value ?? own.value);
  const errors: Ref<ConditionErrors> = shallowRef(opts().errors ?? {});
  let controller: ConditionBuilderController | null = null;

  watchRoot(root, (element) => {
    const attached = attachConditionBuilder(element, {
      announce: opts().announce,
      strings: opts().strings,
    });
    controller = attached;
    return () => {
      attached.destroy();
      if (controller === attached) controller = null;
    };
  });
  // Give the parent the ids (and padding) it renders keys from.
  watch(
    repaired,
    (rows) => {
      const value = opts().value;
      if (rows !== undefined && value !== undefined && rows !== value) opts().onValueChange?.(rows);
    },
    { immediate: true },
  );
  // New errors from the server replace the shown ones.
  watch(
    () => opts().errors,
    (next) => {
      if (next !== undefined) errors.value = next;
    },
  );
  watch(
    () => [opts().announce, opts().strings?.added, opts().strings?.removed] as const,
    ([announce, added, removed]) =>
      controller?.setOptions({ announce, strings: { added, removed } }),
  );
  // A patch may land before the observer runs: settle a pending move after it.
  watch(conditions, () => controller?.update(), { flush: 'post' });

  const commit = (next: Condition[]) => {
    if (opts().value === undefined) own.value = next;
    opts().onValueChange?.(next);
  };
  const find = (key: string) => properties.value.find((property) => property.key === key);
  const strings = () => opts().strings ?? {};

  return {
    conditions,
    properties,
    errors,
    canAdd: computed(() => opts().max === undefined || conditions.value.length < opts().max!),
    canRemove: computed(() => conditions.value.length > min()),
    limitText: computed(() => {
      const max = opts().max;
      return max === undefined
        ? ''
        : conditionLimitText(max, strings(), undefined, opts().pluralLocale);
    }),
    add: () => commit(addCondition(conditions.value, properties.value, { max: opts().max })),
    remove: (id) => commit(removeCondition(conditions.value, id, { min: min() })),
    set: (id, field, value) => {
      commit(
        updateCondition(conditions.value, id, { [field]: String(value ?? '') }, properties.value),
      );
      if (errors.value[id]?.[field]) {
        const { [field]: _cleared, ...rest } = errors.value[id]!;
        errors.value = { ...errors.value, [id]: rest };
      }
    },
    validate: () => {
      errors.value = validateConditions(conditions.value, properties.value, strings());
      return errors.value;
    },
    errorFor: (id, field) => errors.value[id]?.[field] ?? '',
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
