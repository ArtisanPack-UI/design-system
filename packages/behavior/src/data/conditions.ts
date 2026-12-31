/**
 * ConditionBuilder's data (#183, G50, D-084): rows of property, operator and
 * value, limited to the properties a registry marks as filterable. Goal and
 * funnel-step types use it ("plan is pro" on signup_completed), and every
 * stack edits the same shape with these helpers.
 *
 * Shapes follow GlobalBar's (D-074): a property is a ReportDimension with a
 * type that picks the value control, and the text operators are the same
 * keys (`is`, `is_not`, `contains`, `not_contains`).
 *
 * Conditions arrive from a browser, so a server treats them as untrusted:
 * check each property and operator against the registry
 * (`validateConditions`), map properties to columns or JSON paths through the
 * registry, and never use a property key as a column name or a value as SQL.
 */
import { normalizeLocale, pluralForm } from '../i18n';

/** How a property's value is entered and compared. */
export type ConditionValueType = 'text' | 'url' | 'number' | 'enum' | 'boolean';

/** A property a registry offers to conditions, such as an event's `plan`. */
export interface ConditionProperty {
  /** The key stored in a condition, such as `plan`. Letters, digits, `_`, `-` and `.`. */
  key: string;
  /** The name people read, such as Plan. */
  label: string;
  /** How its value is entered and compared. @defaultValue 'text' */
  type?: ConditionValueType;
  /** The operators it takes. Defaults by type (`CONDITION_OPERATORS`). */
  operators?: string[];
  /** Labels for operators the strings don't name. */
  operatorLabels?: Record<string, string>;
  /** Known values and their labels; an `enum` property offers only these. */
  values?: { value: string; label: string }[];
  /** A group in the property list, such as Event or Page. */
  group?: string;
  /** False leaves it out of the list: the registry doesn't index it. @defaultValue true */
  filterable?: boolean;
  /** The package that registered it, such as `artisanpack-ui/forms`. */
  package?: string;
}

/** One row: `property` `operator` `value`. */
export interface Condition {
  /** A stable id for the row (keys, focus, per-row errors). */
  id: string;
  property: string;
  operator: string;
  /** Always a string; a number property holds its digits. */
  value: string;
}

/** Per-row errors, keyed by the condition's id. */
export type ConditionErrors = Record<
  string,
  { property?: string; operator?: string; value?: string }
>;

/** The operators each type takes when the property doesn't list its own. */
export const CONDITION_OPERATORS: Record<ConditionValueType, string[]> = {
  text: ['is', 'is_not', 'contains', 'not_contains', 'starts_with'],
  url: ['is', 'is_not', 'contains', 'not_contains', 'starts_with'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  enum: ['is', 'is_not'],
  boolean: ['is'],
};

/** Over this many known values, an enum's value is a Combobox rather than a Select. */
export const CONDITION_SELECT_LIMIT = 12;

/** ConditionBuilder's built-in text. Livewire translates each through __(). */
export const CONDITION_STRINGS = {
  label: 'Conditions',
  property: 'Property',
  operator: 'Condition',
  value: 'Value',
  add: 'Add condition',
  /** The row's name: `{index}` is its position, from 1. */
  row: 'Condition {index}',
  /** The remove button: `{index}` and `{condition}`, such as "plan is pro". */
  remove: 'Remove condition {index}: {condition}',
  /** Shown once max is reached, in place of Add. */
  limit: 'Up to {max} conditions.',
  /** `limit` when `max` is one (the locale's `one` plural category). */
  limitOne: 'Up to {max} condition.',
  hint: 'Only properties the registry marks as filterable.',
  /** A row whose property isn't chosen yet reads as this in remove's name. */
  empty: 'empty',
  yes: 'Yes',
  no: 'No',
  added: 'Condition added.',
  removed: 'Condition removed.',
  /** Errors. */
  propertyRequired: 'Choose a property.',
  operatorInvalid: 'Choose a condition this property takes.',
  valueRequired: 'Enter a value.',
  valueNumber: 'Enter a number.',
  valueNotListed: 'Choose one of the listed values.',
  /** `{max}` is the longest a value may be, in characters. */
  valueTooLong: 'Use {max} characters or fewer.',
  operators: {
    is: 'is',
    is_not: 'is not',
    contains: 'contains',
    not_contains: 'does not contain',
    starts_with: 'starts with',
    eq: 'equals',
    neq: 'does not equal',
    gt: 'is greater than',
    gte: 'is at least',
    lt: 'is less than',
    lte: 'is at most',
  } as Record<string, string>,
};

export type ConditionStrings = Partial<Omit<typeof CONDITION_STRINGS, 'operators'>> & {
  operators?: Record<string, string>;
};

const KEY = /^[A-Za-z0-9_.-]+$/;

/** Whether `key` is the object's own, never one it inherits (`constructor`, `toString`). */
const own = (object: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(object, key);

/** A property's type, or `text` for none or one this module doesn't know (`date`, `string`). */
const typeOf = (property: ConditionProperty): ConditionValueType =>
  typeof property.type === 'string' && own(CONDITION_OPERATORS, property.type)
    ? property.type
    : 'text';

/** A plain decimal: digits with an optional sign and fraction. No hex, binary, octal or exponent. */
const DECIMAL = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;

const strings = (overrides: ConditionStrings = {}) => ({
  ...CONDITION_STRINGS,
  ...overrides,
  operators: { ...CONDITION_STRINGS.operators, ...overrides.operators },
});

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, name: string) =>
    own(values, name) ? String(values[name]) : match,
  );

/**
 * The properties a builder offers: filterable ones with a valid key and a
 * label, the first registration of a key winning, in order.
 */
export function conditionProperties(
  ...lists: ReadonlyArray<ReadonlyArray<ConditionProperty | null | undefined> | null | undefined>
): ConditionProperty[] {
  const seen = new Set<string>();
  const out: ConditionProperty[] = [];
  for (const list of lists) {
    for (const property of list ?? []) {
      if (!property || typeof property.key !== 'string' || !KEY.test(property.key)) continue;
      if (typeof property.label !== 'string' || property.filterable === false) continue;
      if (seen.has(property.key)) continue;
      seen.add(property.key);
      // An unknown type is treated as text everywhere, so list it as text.
      out.push(
        property.type === undefined || typeOf(property) === property.type
          ? property
          : { ...property, type: 'text' },
      );
    }
  }
  return out;
}

const find = (properties: readonly ConditionProperty[], key: string) =>
  properties.find((property) => property.key === key);

/** The operators a property takes. */
export function conditionOperators(property: ConditionProperty | undefined): string[] {
  if (!property) return [];
  const listed = property.operators?.filter((operator) => typeof operator === 'string' && operator);
  return listed?.length ? listed : CONDITION_OPERATORS[typeOf(property)];
}

/** An operator's label: the property's own, then the strings', then the key. */
export function conditionOperatorLabel(
  operator: string,
  property?: ConditionProperty,
  overrides: ConditionStrings = {},
): string {
  const labels = property?.operatorLabels;
  if (labels && own(labels, operator) && typeof labels[operator] === 'string') {
    return labels[operator];
  }
  const operators = strings(overrides).operators;
  return own(operators, operator) && typeof operators[operator] === 'string'
    ? operators[operator]
    : operator;
}

/** The control a row's value uses, chosen by the property's type. */
export interface ConditionValueControl {
  control: 'input' | 'select' | 'combobox' | 'none';
  /** For `input`: the input's type. */
  inputType?: 'text' | 'number' | 'url';
  /** Paths and URLs stay left to right. */
  dir?: 'ltr';
  /** For `select` and `combobox`: the options. */
  options?: { value: string; label: string }[];
}

/** The value control for a property (none until a property is chosen). */
export function conditionValueControl(
  property: ConditionProperty | undefined,
  overrides: ConditionStrings = {},
): ConditionValueControl {
  if (!property) return { control: 'none' };
  const type = typeOf(property);
  if (type === 'boolean') {
    const text = strings(overrides);
    return {
      control: 'select',
      options: [
        { value: 'true', label: text.yes },
        { value: 'false', label: text.no },
      ],
    };
  }
  if (type === 'enum' || (property.values?.length && type !== 'number')) {
    const options = property.values ?? [];
    return { control: options.length > CONDITION_SELECT_LIMIT ? 'combobox' : 'select', options };
  }
  if (type === 'number') return { control: 'input', inputType: 'number' };
  if (type === 'url') return { control: 'input', inputType: 'url', dir: 'ltr' };
  return { control: 'input', inputType: 'text' };
}

let counter = 0;

function lengthLimit(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : CONDITION_VALUE_MAX_LENGTH;
}

/** A new row id, unique on the page. */
export function conditionId(): string {
  const random = (globalThis.crypto as Crypto | undefined)?.randomUUID?.();
  counter += 1;
  return random ? `c-${random}` : `c-${Date.now().toString(36)}-${counter}`;
}

/** A new row: the first property and its first operator, no value. */
export function createCondition(
  properties: readonly ConditionProperty[],
  id: string = conditionId(),
): Condition {
  const property = properties[0];
  return {
    id,
    property: property?.key ?? '',
    operator: conditionOperators(property)[0] ?? '',
    value: '',
  };
}

/** The rows with a new one at the end, unless `max` is reached. */
export function addCondition(
  conditions: readonly Condition[],
  properties: readonly ConditionProperty[],
  options: { max?: number; id?: string } = {},
): Condition[] {
  if (options.max !== undefined && conditions.length >= options.max) return [...conditions];
  return [...conditions, createCondition(properties, options.id)];
}

/** The rows without `id`, unless that would go under `min`. */
export function removeCondition(
  conditions: readonly Condition[],
  id: string,
  options: { min?: number } = {},
): Condition[] {
  if (conditions.length <= (options.min ?? 0)) return [...conditions];
  return conditions.filter((condition) => condition.id !== id);
}

/**
 * The fewest rows to keep: `min` as a finite whole number, never under 0 and
 * never over `max`, so `min > max`, `Infinity` or `NaN` can't make a pad loop
 * run forever.
 */
export function conditionMin(min: number | undefined, max?: number): number {
  const whole = Math.max(0, Math.floor(Number(min) || 0));
  if (typeof max === 'number' && Number.isFinite(max))
    return Math.min(whole, Math.max(0, Math.floor(max)));
  return Number.isFinite(whole) ? whole : 0;
}

/** Pads `conditions` with new rows up to `min` (clamped by `conditionMin`, so never past `max`). */
export function padConditions(
  conditions: readonly Condition[],
  properties: readonly ConditionProperty[],
  options: { min?: number; max?: number } = {},
): Condition[] {
  const min = conditionMin(options.min, options.max);
  const rows = [...conditions];
  while (rows.length < min) rows.push(createCondition(properties));
  return rows;
}

/**
 * A bound value as rows the adapters can render: not an array gives `[]`,
 * rows without a string id go through `sanitizeConditions`, and the result is
 * padded to `min`. The same array comes back when nothing needed repair, so
 * an adapter can tell whether to report the repaired value.
 */
export function repairConditions(
  input: unknown,
  properties: readonly ConditionProperty[],
  options: { min?: number; max?: number } = {},
): Condition[] {
  let rows = Array.isArray(input) ? (input as Condition[]) : [];
  if (rows.some((row) => !row || typeof row.id !== 'string' || !row.id)) {
    rows = sanitizeConditions(rows, properties);
  }
  return rows.length < conditionMin(options.min, options.max)
    ? padConditions(rows, properties, options)
    : rows;
}

/**
 * The rows with `id` changed. A new property keeps the operator only if the
 * property takes it, else takes its first; it keeps the value only when the
 * type is the same and an enum still lists it.
 */
export function updateCondition(
  conditions: readonly Condition[],
  id: string,
  patch: Partial<Omit<Condition, 'id'>>,
  properties: readonly ConditionProperty[],
): Condition[] {
  return conditions.map((condition) => {
    if (condition.id !== id) return condition;
    const next = { ...condition, ...patch, id: condition.id };
    if (patch.property !== undefined && patch.property !== condition.property) {
      const before = find(properties, condition.property);
      const after = find(properties, next.property);
      const operators = conditionOperators(after);
      if (patch.operator === undefined || !operators.includes(next.operator)) {
        next.operator = operators.includes(condition.operator)
          ? condition.operator
          : (operators[0] ?? '');
      }
      if (patch.value === undefined) {
        const sameType = (before ? typeOf(before) : 'text') === (after ? typeOf(after) : 'text');
        const listed =
          !after?.values?.length || after.values.some((option) => option.value === condition.value);
        if (!sameType || !listed) next.value = '';
      }
    }
    return next;
  });
}

/** The longest value the helpers keep or accept, in characters, unless `maxLength` says otherwise. */
export const CONDITION_VALUE_MAX_LENGTH = 1000;

/** A row id the helpers keep: short, and never a name an object already has. */
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Options for `sanitizeConditions`: the most rows kept and the longest value. */
export interface SanitizeConditionsOptions {
  /** Rows past this many are dropped. Unset, every row is kept. */
  max?: number;
  /** Values are cut to this many characters. @defaultValue 1000 */
  maxLength?: number;
}

/**
 * The rows in the shape the helpers expect, from untrusted input: each value a
 * string cut to `maxLength`, at most `max` rows, and ids that are short and
 * safe (others get a new one). A property the registry doesn't list, or an
 * operator it doesn't take, is emptied, not dropped, so `validateConditions`
 * reports it; a server rejects the request when it reports anything.
 */
export function sanitizeConditions(
  input: unknown,
  properties: readonly ConditionProperty[],
  options: SanitizeConditionsOptions = {},
): Condition[] {
  if (!Array.isArray(input)) return [];
  const max =
    typeof options.max === 'number' && Number.isFinite(options.max)
      ? Math.max(0, Math.floor(options.max))
      : Infinity;
  const maxLength = lengthLimit(options.maxLength);
  const out: Condition[] = [];
  const ids = new Set<string>();
  for (const raw of input) {
    if (out.length >= max) break;
    if (!raw || typeof raw !== 'object') continue;
    const row = raw as Record<string, unknown>;
    const property = typeof row.property === 'string' ? row.property : '';
    const operator = typeof row.operator === 'string' ? row.operator : '';
    const value = (
      typeof row.value === 'string'
        ? row.value
        : typeof row.value === 'number'
          ? String(row.value)
          : ''
    ).slice(0, maxLength);
    let id =
      typeof row.id === 'string' &&
      SAFE_ID.test(row.id) &&
      !(row.id in Object.prototype) &&
      !ids.has(row.id)
        ? row.id
        : conditionId();
    while (ids.has(id)) id = conditionId();
    ids.add(id);
    const known = find(properties, property);
    out.push({
      id,
      property: known ? property : '',
      operator: known && conditionOperators(known).includes(operator) ? operator : '',
      value,
    });
  }
  return out;
}

/**
 * Each row's problems, keyed by id: a missing or unknown property, an
 * operator the property doesn't take, a missing value, a number that isn't
 * one, an enum value that isn't listed, a value longer than `maxLength`
 * (1000). An empty object, with no prototype, when every row is complete: a
 * server rejects the request whenever it has a key.
 */
export function validateConditions(
  conditions: readonly Condition[],
  properties: readonly ConditionProperty[],
  overrides: ConditionStrings = {},
  options: { maxLength?: number } = {},
): ConditionErrors {
  const text = strings(overrides);
  const maxLength = lengthLimit(options.maxLength);
  // No prototype: a row id such as `__proto__` is a key like any other, never hidden.
  const errors: ConditionErrors = Object.create(null) as ConditionErrors;
  for (const condition of conditions) {
    const row: ConditionErrors[string] = {};
    const property = find(properties, condition.property);
    if (!property) row.property = text.propertyRequired;
    else {
      if (!conditionOperators(property).includes(condition.operator))
        row.operator = text.operatorInvalid;
      const value = String(condition.value ?? '').trim();
      const type = typeOf(property);
      if (!value) row.value = text.valueRequired;
      else if (String(condition.value ?? '').length > maxLength)
        row.value = text.valueTooLong.replace('{max}', String(maxLength));
      else if (type === 'number' && !DECIMAL.test(value)) row.value = text.valueNumber;
      else if (type === 'boolean' && value !== 'true' && value !== 'false')
        row.value = text.valueNotListed;
      else if (
        (type === 'enum' || (property.values?.length && type !== 'number')) &&
        !(property.values ?? []).some((option) => option.value === value)
      ) {
        row.value = text.valueNotListed;
      }
    }
    if (Object.keys(row).length) errors[condition.id] = row;
  }
  return errors;
}

/** "plan is pro": the row as words, with the value's label where it has one. */
export function describeCondition(
  condition: Condition,
  properties: readonly ConditionProperty[],
  overrides: ConditionStrings = {},
): string {
  const text = strings(overrides);
  const property = find(properties, condition.property);
  if (!property) return text.empty;
  const control = conditionValueControl(property, overrides);
  const value =
    control.options?.find((option) => option.value === condition.value)?.label ?? condition.value;
  return [property.label, conditionOperatorLabel(condition.operator, property, overrides), value]
    .filter(Boolean)
    .join(' ');
}

/** The row's name ("Condition 2"), `index` from 0. */
export function conditionRowLabel(index: number, overrides: ConditionStrings = {}): string {
  return fill(strings(overrides).row, { index: index + 1 });
}

/** The remove button's name ("Remove condition 2: plan is pro"). */
export function conditionRemoveLabel(
  index: number,
  condition: Condition,
  properties: readonly ConditionProperty[],
  overrides: ConditionStrings = {},
): string {
  return fill(strings(overrides).remove, {
    index: index + 1,
    condition: describeCondition(condition, properties, overrides),
  });
}

/**
 * The text shown in place of Add once `max` is reached: "Up to 1 condition."
 * or "Up to 5 conditions.", by the catalogue's plural rules. A translated
 * `limit` may carry more forms separated by `|` (D-093).
 */
export function conditionLimitText(
  max: number,
  overrides: ConditionStrings = {},
  locale?: string | null,
  pluralLocale?: string | null,
): string {
  const loc = normalizeLocale(pluralLocale) ?? normalizeLocale(locale);
  let category: Intl.LDMLPluralRule;
  try {
    category = new Intl.PluralRules(loc).select(max);
  } catch {
    category = new Intl.PluralRules().select(max);
  }
  const ownOne = overrides.limitOne;
  const ownBase = overrides.limit;
  // The caller's own forms win; an English `limitOne` never shadows a translated `limit`.
  const text =
    category === 'one'
      ? typeof ownOne === 'string' && ownOne !== ''
        ? ownOne
        : typeof ownBase === 'string' && ownBase !== ''
          ? ownBase
          : CONDITION_STRINGS.limitOne
      : typeof ownBase === 'string' && ownBase !== ''
        ? ownBase
        : CONDITION_STRINGS.limit;
  return fill(pluralForm(text, max, loc), { max });
}
