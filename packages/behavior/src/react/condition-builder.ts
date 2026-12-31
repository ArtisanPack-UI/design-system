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
 * Rows without ids are given ids and padded to `min`; a controlled value that
 * needed that is reported once through `onValueChange`. Server `errors` show
 * through `errorFor(id, field)` until that field is edited.
 */
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';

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
import { useRootEffect } from './root-effect';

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
  /** Per-row errors from the server, keyed by row id; replaced whenever this changes. */
  errors?: ConditionErrors;
  strings?: ConditionStrings;
  /** Catalogue language for the condition limit. */
  pluralLocale?: string;
  /** Announces adds and removals. @defaultValue true */
  announce?: boolean;
}

type Field = 'property' | 'operator' | 'value';

export interface ConditionBuilderApi {
  conditions: Condition[];
  properties: ConditionProperty[];
  /** The errors shown: the server's, then `validate()`'s; a field's clears when it's edited. */
  errors: ConditionErrors;
  canAdd: boolean;
  canRemove: boolean;
  limitText: string;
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
  root: RefObject<HTMLElement | null>,
  options: UseConditionBuilderOptions = {},
): ConditionBuilderApi {
  const { max, strings = {} } = options;
  const min = conditionMin(options.min, max);
  const properties = useMemo(() => conditionProperties(options.properties), [options.properties]);
  const [own, setOwn] = useState<Condition[]>(() =>
    repairConditions(options.defaultValue ?? [], properties, { min, max }),
  );
  // A controlled value missing ids or rows, repaired once per value the parent passes.
  const controlled = options.value;
  const repaired = useMemo(
    () =>
      controlled === undefined ? undefined : repairConditions(controlled, properties, { min, max }),
    // Not on `properties`: an inline list is new every render, and new ids would never settle.
    [controlled, min, max],
  );
  const conditions = repaired ?? own;
  const [errors, setErrors] = useState<ConditionErrors>(() => options.errors ?? {});
  const latest = useRef({ conditions, errors, options });
  latest.current = { conditions, errors, options };
  const controller = useRef<ConditionBuilderController | null>(null);

  useRootEffect(root, (element) => {
    const attached = attachConditionBuilder(element, {
      announce: latest.current.options.announce,
      strings: latest.current.options.strings,
    });
    controller.current = attached;
    return () => {
      attached.destroy();
      if (controller.current === attached) controller.current = null;
    };
  });

  const { announce } = options;
  const added = strings.added;
  const removed = strings.removed;
  useEffect(() => {
    controller.current?.setOptions({ announce, strings: { added, removed } });
  }, [announce, added, removed]);

  // Give the parent the ids (and padding) it renders keys from.
  useEffect(() => {
    if (repaired !== undefined && repaired !== controlled) {
      latest.current.options.onValueChange?.(repaired);
    }
  }, [repaired, controlled]);

  // New errors from the server replace the shown ones. Content, not identity: inline objects are new every render.
  const serverErrors = options.errors === undefined ? undefined : JSON.stringify(options.errors);
  useEffect(() => {
    const next = latest.current.options.errors;
    if (next !== undefined) setErrors(next);
  }, [serverErrors]);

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
    errors,
    canAdd: max === undefined || conditions.length < max,
    canRemove: conditions.length > min,
    limitText:
      max === undefined ? '' : conditionLimitText(max, strings, undefined, options.pluralLocale),
    add: () => commit(addCondition(latest.current.conditions, properties, { max })),
    remove: (id) => commit(removeCondition(latest.current.conditions, id, { min })),
    set: (id, field, value) => {
      commit(
        updateCondition(
          latest.current.conditions,
          id,
          { [field]: String(value ?? '') },
          properties,
        ),
      );
      const current = latest.current.errors;
      if (current[id]?.[field]) {
        const { [field]: _cleared, ...rest } = current[id]!;
        const next = { ...current, [id]: rest };
        latest.current.errors = next;
        setErrors(next);
      }
    },
    validate: () => {
      const next = validateConditions(latest.current.conditions, properties, strings);
      latest.current.errors = next;
      setErrors(next);
      return next;
    },
    errorFor: (id, field) => errors[id]?.[field] ?? '',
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
