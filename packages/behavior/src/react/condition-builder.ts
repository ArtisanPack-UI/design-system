/**
 * `useConditionBuilder` for the React adapter (#183, D-084): ConditionBuilder's
 * rows on the shared helpers (`data/conditions`), with the controller
 * (`widgets/condition-builder`) moving focus and announcing adds and removals.
 *
 *   const root = useRef<HTMLFieldSetElement>(null);
 *   const builder = useConditionBuilder(root, { value, onValueChange, properties, max: 5 });
 *   builder.conditions.map((row, index) => (
 *     <div key={row.id} data-scope="condition-builder" data-part="row" data-id={row.id}
 *          role="group" aria-label={builder.rowLabel(index)}>…</div>
 *   ));
 *
 * Controlled with `value` and `onValueChange`, or uncontrolled from
 * `defaultValue`. Properties, limits and strings are read on every render.
 */
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';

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
  /** The rows, controlled. Pair with `onValueChange`. */
  value?: Condition[];
  /** The rows to start from, uncontrolled. */
  defaultValue?: Condition[];
  /** Called with the new rows after every change. */
  onValueChange?: (value: Condition[]) => void;
  /** The registry's properties; only filterable ones are offered. */
  properties?: ConditionProperty[];
  /** Fewest rows. @defaultValue 0 */
  min?: number;
  /** Most rows. */
  max?: number;
  strings?: ConditionStrings;
  /** Announces adds and removals. @defaultValue true */
  announce?: boolean;
}

export interface ConditionBuilderApi {
  conditions: Condition[];
  properties: ConditionProperty[];
  canAdd: boolean;
  canRemove: boolean;
  limitText: string;
  add(): void;
  remove(id: string): void;
  set(id: string, field: 'property' | 'operator' | 'value', value: string): void;
  /** Checks every row and returns the errors (empty when valid). */
  validate(): ConditionErrors;
  operators(row: Condition): { value: string; label: string }[];
  control(row: Condition): ConditionValueControl;
  rowLabel(index: number): string;
  removeLabel(index: number, row: Condition): string;
}

/** The rows, their helpers and the focus controller for a ConditionBuilder. */
export function useConditionBuilder(
  root: RefObject<HTMLElement | null>,
  options: UseConditionBuilderOptions = {},
): ConditionBuilderApi {
  const { min = 0, max, strings = {} } = options;
  const properties = useMemo(() => conditionProperties(options.properties), [options.properties]);
  const [own, setOwn] = useState<Condition[]>(() => {
    let rows = options.defaultValue ?? [];
    while (rows.length < min) rows = addCondition(rows, properties, { max });
    return rows;
  });
  const conditions = options.value ?? own;
  const latest = useRef({ conditions, options });
  latest.current = { conditions, options };
  const controller = useRef<ConditionBuilderController | null>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const attached = attachConditionBuilder(element, {
      announce: latest.current.options.announce,
      strings: latest.current.options.strings,
    });
    controller.current = attached;
    return () => {
      attached.destroy();
      controller.current = null;
    };
  }, [root]);

  const { announce } = options;
  const added = strings.added;
  const removed = strings.removed;
  useEffect(() => {
    controller.current?.setOptions({ announce, strings: { added, removed } });
  }, [announce, added, removed]);

  // A render may commit before the observer runs: settle a pending move now.
  useEffect(() => {
    controller.current?.update();
  }, [conditions]);

  const commit = (next: Condition[]) => {
    if (latest.current.options.value === undefined) setOwn(next);
    latest.current.options.onValueChange?.(next);
  };
  const find = (key: string) => properties.find((property) => property.key === key);

  return {
    conditions,
    properties,
    canAdd: max === undefined || conditions.length < max,
    canRemove: conditions.length > min,
    limitText: max === undefined ? '' : conditionLimitText(max, strings),
    add: () => commit(addCondition(latest.current.conditions, properties, { max })),
    remove: (id) => commit(removeCondition(latest.current.conditions, id, { min })),
    set: (id, field, value) =>
      commit(
        updateCondition(
          latest.current.conditions,
          id,
          { [field]: String(value ?? '') },
          properties,
        ),
      ),
    validate: () => validateConditions(latest.current.conditions, properties, strings),
    operators: (row) => {
      const property = find(row.property);
      return conditionOperators(property).map((operator) => ({
        value: operator,
        label: conditionOperatorLabel(operator, property, strings),
      }));
    },
    control: (row) => conditionValueControl(find(row.property), strings),
    rowLabel: (index) => conditionRowLabel(index, strings),
    removeLabel: (index, row) => conditionRemoveLabel(index, row, properties, strings),
  };
}
