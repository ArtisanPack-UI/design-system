/**
 * The `apuiConditionBuilder` Alpine component (#183, D-084): ConditionBuilder's
 * rows for Livewire, on the shared helpers (`data/conditions`) and controller
 * (`widgets/condition-builder`).
 *
 *   <fieldset class="apui-condition-builder" data-scope="condition-builder" data-part="root"
 *             x-data="apuiConditionBuilder({ value: $wire.entangle('conditions'), properties: @js($properties), max: 5 })">
 *     <template x-for="(row, index) in value" :key="row.id">
 *       <div data-scope="condition-builder" data-part="row" :data-id="row.id" role="group" :aria-label="rowLabel(index)">…</div>
 *     </template>
 *     <button data-scope="condition-builder" data-part="add" x-show="canAdd" x-on:click="add()">…</button>
 *   </fieldset>
 *
 * Every change replaces `value` and dispatches a bubbling `value-change`
 * from the root with `{ value }` (the rows), like every other Alpine
 * `value-change`, so an entangled property follows it. Focus moves to a new
 * row, or after a removal to the next row, else Add, else the previous
 * row, and the change is
 * announced through the page's Announcer.
 */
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

export interface ConditionBuilderAlpineOptions {
  /** The rows. Pass `$wire.entangle('conditions')` to bind them; it's kept raw so the interceptor reaches Alpine. */
  value?: Condition[] | unknown;
  /** The registry's properties; only filterable ones are offered. */
  properties?: ConditionProperty[];
  /** Fewest rows; remove is hidden at this count. @defaultValue 0 */
  min?: number;
  /** Most rows; Add gives way to the limit text at this count. */
  max?: number;
  /** Per-row errors from the server, keyed by row id. */
  errors?: ConditionErrors;
  strings?: ConditionStrings;
  /** Catalogue language for the condition limit. */
  pluralLocale?: string;
  /** Announces adds and removals. @defaultValue true */
  announce?: boolean;
}

type Self = {
  $el: HTMLElement;
  value: Condition[];
  errors: ConditionErrors;
  /** The filterable properties, on the reactive object so `setProperties` re-renders. */
  registry: ConditionProperty[];
  $watch: (name: string, callback: (value: unknown) => void) => void;
};

/** The Alpine data for ConditionBuilder's root. */
export function conditionBuilderComponent(options: ConditionBuilderAlpineOptions = {}) {
  let controller: ConditionBuilderController | null = null;
  // The root, kept at init: a method run from a child's handler has that child as `$el`.
  let root: HTMLElement | null = null;
  const max = options.max;
  const min = conditionMin(options.min, max);
  const strings = options.strings ?? {};
  const find = (registry: ConditionProperty[], key: string) =>
    registry.find((property) => property.key === key);

  return {
    // Raw, not copied: a `$wire.entangle()` interceptor has to reach Alpine intact.
    value: (options.value ?? []) as Condition[],
    errors: (options.errors ?? {}) as ConditionErrors,
    registry: conditionProperties(options.properties),

    init(this: Self) {
      const repaired = repairConditions(this.value, this.registry, { min, max });
      if (repaired !== this.value) this.value = repaired;
      root = this.$el;
      controller = attachConditionBuilder(this.$el, {
        announce: options.announce,
        strings: { added: strings.added, removed: strings.removed },
      });
    },
    destroy() {
      controller?.destroy();
      controller = null;
      root = null;
    },

    get properties(): ConditionProperty[] {
      return (this as unknown as Self).registry;
    },
    /** Replaces the registry (packages registered more), keeping rows as they are; the options re-render. */
    setProperties(this: Self, next: ConditionProperty[]) {
      this.registry = conditionProperties(next);
    },
    get canAdd(): boolean {
      return max === undefined || (this as unknown as Self).value.length < max;
    },
    get canRemove(): boolean {
      return (this as unknown as Self).value.length > min;
    },
    get limitText(): string {
      return max === undefined
        ? ''
        : conditionLimitText(max, strings, undefined, options.pluralLocale);
    },

    commit(this: Self, next: Condition[]) {
      this.value = next;
      (root ?? this.$el).dispatchEvent(
        new CustomEvent('value-change', { bubbles: true, detail: { value: next } }),
      );
    },
    add(this: Self & { commit(next: Condition[]): void }) {
      this.commit(addCondition(this.value, this.registry, { max }));
    },
    remove(this: Self & { commit(next: Condition[]): void }, id: string) {
      this.commit(removeCondition(this.value, id, { min }));
    },
    set(
      this: Self & { commit(next: Condition[]): void },
      id: string,
      field: 'property' | 'operator' | 'value',
      value: string,
    ) {
      this.commit(updateCondition(this.value, id, { [field]: String(value ?? '') }, this.registry));
      if (this.errors[id]?.[field]) {
        const { [field]: _cleared, ...rest } = this.errors[id]!;
        this.errors = { ...this.errors, [id]: rest };
      }
    },
    /** Checks every row; shows and returns the errors (empty when valid). */
    validate(this: Self): ConditionErrors {
      this.errors = validateConditions(this.value, this.registry, strings);
      return this.errors;
    },

    operators(this: Self, row: Condition): { value: string; label: string }[] {
      const property = find(this.registry, row.property);
      return conditionOperators(property).map((operator) => ({
        value: operator,
        label: conditionOperatorLabel(operator, property, strings),
      }));
    },
    control(this: Self, row: Condition): ConditionValueControl {
      return conditionValueControl(find(this.registry, row.property), strings);
    },
    rowLabel(index: number): string {
      return conditionRowLabel(index, strings);
    },
    removeLabel(this: Self, index: number, row: Condition): string {
      return conditionRemoveLabel(index, row, this.registry, strings);
    },
    errorFor(this: Self, id: string, field: 'property' | 'operator' | 'value'): string {
      return this.errors[id]?.[field] ?? '';
    },
  };
}
