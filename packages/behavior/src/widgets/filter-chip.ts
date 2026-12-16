/**
 * FilterChip (#154): the compact trigger in a filter bar. A pill that shows a
 * filter's name, its current value ("Label: Bug, Docs +2") and whether it's
 * active, and opens a panel with the filter's control in it.
 *
 * The chip owns its panel: it runs on Popover's machine (D-061). The chip's
 * trigger is the popover's trigger (`aria-haspopup="dialog"`,
 * `aria-expanded`, `aria-controls`) and the panel is a Popover panel, named
 * by the chip's label, holding whatever control sets the filter: a
 * CheckboxGroup, a RadioGroup, a Combobox, a date range. The chip's own parts
 * carry `data-scope="filter-chip"`; the panel's keep Popover's scope, so they
 * pick up its stylesheet.
 *
 * Active chips get a clear button beside the trigger (never inside it: a
 * button can't hold a button), named "Clear Label filter". Clearing removes
 * that button, so focus goes back to the trigger.
 *
 *   const summary = filterChipSummary(['Bug', 'Docs', 'Feature']);
 *   // { active: true, text: 'Bug, Docs', more: 1, ... }
 *
 * The Alpine component is `apuiFilterChip`; React and Vue have `useFilterChip`.
 */

/** The `data-scope` FilterChip's own parts carry. */
export const FILTER_CHIP_SCOPE = 'filter-chip';

/** How many values the chip spells out before it counts the rest. */
export const FILTER_CHIP_MAX_VALUES = 2;

/**
 * The built-in strings. Translate them through `strings`. `{label}` is the
 * filter's name and `{count}` the number of values not spelled out.
 */
export const FILTER_CHIP_STRINGS = {
  /** Between the filter's name and its value: "Label: Bug". */
  separator: ':',
  /** Between two values: "Bug, Docs". */
  join: ', ',
  /** The values not spelled out, as shown: "+2". */
  more: '+{count}',
  /** The same, as a screen reader hears it: "and 2 more". */
  moreAccessible: 'and {count} more',
  /** The clear button's accessible name. */
  clear: 'Clear {label} filter',
} as const;

/** FilterChip's strings, all optional; missing keys keep their defaults. */
export type FilterChipStrings = { -readonly [K in keyof typeof FILTER_CHIP_STRINGS]: string };

/** A filter's value: one, several or none. */
export type FilterChipValue = string | number | ReadonlyArray<string | number> | null | undefined;

/** Options for `filterChipSummary`. */
export interface FilterChipSummaryOptions {
  /** How many values to spell out. Default 2; below 1 counts as 1. */
  maxValues?: number;
  /** Overrides `active`, which otherwise follows whether there's a value. */
  active?: boolean | null;
  strings?: Partial<FilterChipStrings>;
}

/** What a chip shows for its value. */
export interface FilterChipSummary {
  /** Whether the filter is applied. */
  active: boolean;
  /** The values, cleaned: strings, trimmed, empty ones dropped. */
  values: string[];
  /** The values spelled out, joined: "Bug, Docs". Empty without a value. */
  text: string;
  /** How many values aren't spelled out. */
  more: number;
  /** The count as shown, "+2", or '' when there's none. Hidden from assistive technology. */
  moreText: string;
  /** The count as heard, "and 2 more", or ''. Visually hidden. */
  moreAccessible: string;
}

/** Fills `{name}` placeholders. */
export function filterChipFormat(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
  );
}

/** The strings with defaults for any left out. */
export function filterChipStrings(strings: Partial<FilterChipStrings> = {}): FilterChipStrings {
  const merged: FilterChipStrings = { ...FILTER_CHIP_STRINGS };
  for (const key of Object.keys(FILTER_CHIP_STRINGS) as (keyof FilterChipStrings)[]) {
    const value = strings[key];
    if (typeof value === 'string') merged[key] = value;
  }
  return merged;
}

/** A value as a list of non-empty, trimmed strings. */
export function filterChipValues(value: FilterChipValue): string[] {
  if (value === null || value === undefined) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .filter((item) => typeof item === 'string' || typeof item === 'number')
    .map((item) => String(item).trim())
    .filter((item) => item !== '');
}

/**
 * What the chip shows for `value`: the first `maxValues` values joined, and
 * a count of the rest, once for the eye ("+2") and once for the ear ("and 2
 * more"). Active unless `active` says otherwise, whenever there's a value.
 */
export function filterChipSummary(
  value: FilterChipValue,
  options: FilterChipSummaryOptions = {},
): FilterChipSummary {
  const strings = filterChipStrings(options.strings);
  const values = filterChipValues(value);
  const max = Math.max(1, Math.floor(options.maxValues ?? FILTER_CHIP_MAX_VALUES) || 1);
  const shown = values.slice(0, max);
  const more = values.length - shown.length;
  const active =
    options.active === null || options.active === undefined
      ? values.length > 0
      : Boolean(options.active);
  return {
    active,
    values,
    text: shown.join(strings.join),
    more,
    moreText: more > 0 ? filterChipFormat(strings.more, { count: more }) : '',
    moreAccessible: more > 0 ? filterChipFormat(strings.moreAccessible, { count: more }) : '',
  };
}

/** The clear button's accessible name: "Clear Label filter". */
export function filterChipClearLabel(
  label: string,
  strings: Partial<FilterChipStrings> = {},
): string {
  return filterChipFormat(filterChipStrings(strings).clear, { label: label.trim() });
}

/** The chip's trigger, from any element inside the chip. */
export function filterChipTrigger(from: Element | null | undefined): HTMLElement | null {
  const scope = `[data-scope="${FILTER_CHIP_SCOPE}"]`;
  const root = from?.closest(`${scope}[data-part="root"]`) ?? from;
  return root?.querySelector<HTMLElement>(`${scope}[data-part="trigger"]`) ?? null;
}

/**
 * After a clear: focus the chip's trigger, since the clear button that had
 * focus is about to go. Call it once the clear has rendered, or right away:
 * the trigger stays.
 */
export function filterChipRestoreFocus(from: Element | null | undefined): void {
  const trigger = filterChipTrigger(from);
  if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
}

/** Options for `useFilterChip` in React and Vue: Popover's, plus the filter. */
export interface FilterChipOptions extends FilterChipSummaryOptions {
  /** The filter's name: "Label". Names the trigger (with the value) and the panel. */
  label: string;
  /** The filter's current value: one, several or none. */
  value?: FilterChipValue;
  /** Shows no clear button, even when active. */
  clearable?: boolean;
  /** Called by the clear button. Empty the filter here; focus moves to the trigger. */
  onClear?: () => void;
  /** Disables the trigger and the clear button; emitted as data-disabled on the root. */
  disabled?: boolean;
  /** Emitted as data-size on the root. Default md. */
  size?: 'sm' | 'md';
}

/** The popover API parts a chip reads. */
interface PopoverParts {
  getTriggerProps(): object;
  getContentProps(): object;
}

/** The chip's parts on top of a popover's, for React and Vue. */
export interface FilterChipParts {
  summary: FilterChipSummary;
  /** Whether a clear button shows: active and clearable. */
  showClear: boolean;
  /** The clear button's accessible name. */
  clearLabel: string;
  getRootProps(): Record<string, unknown>;
  getTriggerProps(): Record<string, unknown>;
  getLabelProps(): Record<string, unknown>;
  /** The separator after the label ("Label: Bug"), outside the label so the panel's name is just the label. */
  getSeparatorProps(): Record<string, unknown>;
  getClearProps(): Record<string, unknown>;
  getContentProps(): Record<string, unknown>;
}

/**
 * The chip's part props, given its popover's API and the id of its label:
 * the trigger in the chip's scope with `data-active`, the panel named by the
 * label (unless a title names it) and the clear button, which calls
 * `onClear` and then focuses the trigger. React and Vue share it.
 */
export function filterChipParts(
  api: PopoverParts,
  labelId: string,
  options: FilterChipOptions,
): FilterChipParts {
  const summary = filterChipSummary(options.value, options);
  const clearLabel = filterChipClearLabel(options.label, options.strings);
  const showClear = summary.active && options.clearable !== false;
  const active = summary.active ? '' : undefined;
  const disabled = options.disabled === true;
  const trigger = api.getTriggerProps() as Record<string, unknown>;
  return {
    summary,
    showClear,
    clearLabel,
    getRootProps: () => ({
      'data-scope': FILTER_CHIP_SCOPE,
      'data-part': 'root',
      'data-active': active,
      'data-size': options.size ?? 'md',
      'data-disabled': disabled ? '' : undefined,
    }),
    getTriggerProps: () => ({
      ...trigger,
      'data-scope': FILTER_CHIP_SCOPE,
      'data-part': 'trigger',
      'data-active': active,
      ...(disabled ? { disabled: true } : {}),
    }),
    getLabelProps: () => ({ id: labelId, 'data-scope': FILTER_CHIP_SCOPE, 'data-part': 'label' }),
    getSeparatorProps: () => ({ 'data-scope': FILTER_CHIP_SCOPE, 'data-part': 'separator' }),
    getClearProps: () => ({
      type: 'button',
      'aria-label': clearLabel,
      'data-scope': FILTER_CHIP_SCOPE,
      'data-part': 'clear',
      disabled: disabled || undefined,
      onClick: () => {
        if (disabled) return;
        options.onClear?.();
        const id = trigger.id;
        if (typeof id === 'string' && typeof document !== 'undefined') {
          document.getElementById(id)?.focus({ preventScroll: true });
        }
      },
    }),
    getContentProps: () => {
      const content = api.getContentProps() as Record<string, unknown>;
      return content['aria-labelledby'] ? content : { ...content, 'aria-labelledby': labelId };
    },
  };
}
