/**
 * DatePicker options for the React and Vue adapters (#55), and how they
 * become machine props. Kept beside `options.ts` (same role, one widget) so
 * both stacks map them in one place and can't drift. The Alpine component
 * builds the same props through `toDatePickerProps` too.
 */
import { direction } from './options';
import { type Direction, type PositionOptions, zagPositioning } from '../positioning';
import {
  datePattern,
  type DatePickerComparisonProps,
  type DatePickerMode,
  type DatePickerSelecting,
  type DatePickerProps,
  type DatePickerValue,
  type DateValue,
  formatDate,
  fromIsoValue,
  parseDate,
  parseIso,
  patternPlaceholder,
  toIsoValue,
} from '../widgets/date-picker';

/** The date picker's built-in strings (`time` is the time list's name). Translate them through `labels`. */
export const DATE_PICKER_LABELS = {
  trigger: 'Choose date',
  previous: 'Previous month',
  next: 'Next month',
  calendar: 'Calendar',
  comparison: 'comparison range',
  time: 'Time',
  /** Announced when a comparison pick completes the range. */
  comparisonPicked: 'Comparison range: {start} to {end}',
  /** Announced when a comparison pick starts the range and its end is still to pick. */
  comparisonStarted: 'Comparison range starts {start}',
  /** Announced when a one-pick comparison range would take in a day that can't be picked. */
  comparisonRefused: 'That range goes past the dates you can pick',
} as const;

/** The accessible names the machine writes. Every stack passes them translated. */
export interface DatePickerLabels {
  /** The calendar button. Default `Choose date`. */
  trigger?: string;
  /** The previous-month button. Default `Previous month`. */
  previous?: string;
  /** The next-month button. Default `Next month`. */
  next?: string;
  /** The popover. Default `Calendar`. */
  calendar?: string;
  /** Added to a comparison day's name, after a comma. Default `comparison range`. */
  comparison?: string;
  /** Announced when a comparison pick completes the range. Default `Comparison range: {start} to {end}`. */
  comparisonPicked?: string;
  /** Announced when a comparison pick starts the range. Default `Comparison range starts {start}`. */
  comparisonStarted?: string;
  /** Announced when a one-pick comparison range is refused. Default `That range goes past the dates you can pick`. */
  comparisonRefused?: string;
  /** The time list. Default `Time`. */
  time?: string;
}

export interface DatePickerOptions {
  /** Controlled value: an ISO string (or null), or an array of two in range mode. Pair it with `onValueChange`. */
  value?: DatePickerValue;
  /** Initial value when uncontrolled. */
  defaultValue?: DatePickerValue;
  /** Called when a choice (a day, a time, typed text) changes the value. */
  onValueChange?: (details: { value: DatePickerValue }) => void;
  /** Controlled open state of the popover. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  /** One date, or a range of two. Default `single`. */
  mode?: DatePickerMode;
  /** Date and time: adds the time list, and values carry `THH:mm`. */
  time?: boolean;
  /** BCP 47 locale for month and weekday names, the first day of the week and the default pattern. Default `en-US`. */
  locale?: string;
  /** IANA time zone, for today's date. Default UTC, as the machine. */
  timeZone?: string;
  /** Earliest choosable date, ISO. */
  min?: string;
  /** Latest choosable date, ISO. */
  max?: string;
  /** Dates that can't be chosen, ISO. */
  disabledDates?: string[];
  /** First day of the week, 0 (Sunday) to 6. Follows the locale unless set. */
  weekStartsOn?: number;
  /** The text pattern, with `yyyy`, `MM` and `dd`, such as `dd.MM.yyyy`. Follows the locale unless set. */
  format?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Placeholder for the text. Defaults to the pattern, `MM/DD/YYYY`. */
  placeholder?: string;
  /**
   * A comparison range drawn on the same calendar (D-072): two ISO dates, or
   * one while its end is being picked. Dashed and hatched, and named in each day.
   */
  comparison?: string[] | null;
  /** Which range a picked day sets: the value (`range`, the default) or the `comparison`. */
  selecting?: DatePickerSelecting;
  /** In comparison picking, one day picks a whole range as long as the value's. */
  matchLength?: boolean;
  /** Called when a picked day changes the comparison range. Pair it with `comparison`. */
  onComparisonChange?: (details: { value: string[] }) => void;
  labels?: DatePickerLabels;
  /** Where the popover opens. Default `bottom-start`. */
  positioning?: PositionOptions;
  /** Machine id. Defaults to one unique on the page. */
  id?: string;
  ids?: DatePickerProps['ids'];
  dir?: Direction;
}

/** The pattern the field's text uses: `format`, else the locale's. */
export function resolvePattern(options: Pick<DatePickerOptions, 'format' | 'locale'>): string {
  return options.format &&
    /yyyy/.test(options.format) &&
    /MM/.test(options.format) &&
    /dd/.test(options.format)
    ? options.format
    : datePattern(options.locale);
}

/**
 * The machine's props for `options`. `dir` is the text direction the
 * caller resolved (Alpine reads the element's; React and Vue read `<html>`).
 */
export function toDatePickerProps(
  options: DatePickerOptions,
  id: string,
  dir: Direction = direction(options),
): Partial<DatePickerProps> & DatePickerComparisonProps {
  const mode = options.mode ?? 'single';
  const time = Boolean(options.time) && mode === 'single';
  const pattern = resolvePattern(options);
  const unavailable = new Set(options.disabledDates ?? []);
  const labels = options.labels ?? {};
  return {
    id,
    ids: options.ids,
    dir,
    locale: options.locale ?? 'en-US',
    timeZone: options.timeZone,
    selectionMode: mode,
    startOfWeek: options.weekStartsOn,
    min: parseIso(options.min),
    max: parseIso(options.max),
    isDateUnavailable: unavailable.size
      ? (date: DateValue) => unavailable.has(toIsoDay(date))
      : undefined,
    disabled: options.disabled,
    readOnly: options.readOnly,
    required: options.required,
    invalid: options.invalid,
    placeholder: options.placeholder ?? patternPlaceholder(pattern, time),
    // Day view only: the header names the month, PageUp and PageDown move it.
    minView: 'day',
    maxView: 'day',
    // Picking a day finishes a single date; in time mode the time does.
    closeOnSelect: !time,
    format: (date: DateValue) => formatDate(date, pattern, time),
    parse: (text: string) => parseDate(text, pattern, time),
    translations: {
      trigger: () => labels.trigger ?? DATE_PICKER_LABELS.trigger,
      prevTrigger: () => labels.previous ?? DATE_PICKER_LABELS.previous,
      nextTrigger: () => labels.next ?? DATE_PICKER_LABELS.next,
      content: labels.calendar ?? DATE_PICKER_LABELS.calendar,
      // The grid cell carries the state (aria-selected, aria-disabled,
      // aria-current), so the name is just the localized date: no English.
      dayCell: (state) => state.valueText,
    },
    value: options.value === undefined ? undefined : fromIsoValue(options.value),
    defaultValue:
      options.defaultValue === undefined ? undefined : fromIsoValue(options.defaultValue),
    open: options.open,
    defaultOpen: options.defaultOpen,
    positioning: zagPositioning(null, { placement: 'bottom-start', ...options.positioning, dir }),
    onValueChange: ({ value }) => options.onValueChange?.({ value: toIsoValue(value, mode, time) }),
    onOpenChange: ({ open }) => options.onOpenChange?.({ open }),
    ...comparisonProps(options),
  };
}

/** The comparison range's props (D-072), only when it's used, so other pickers are unchanged. */
function comparisonProps(options: DatePickerOptions): DatePickerComparisonProps {
  const props: DatePickerComparisonProps = {};
  if (options.comparison?.length) props.apuiComparison = fromIsoValue(options.comparison);
  if (options.selecting === 'comparison') {
    props.apuiSelecting = 'comparison';
    props.apuiMatchLength = Boolean(options.matchLength);
    props.apuiOnComparisonChange = (value) =>
      options.onComparisonChange?.({ value: value.map((date) => toIsoDay(date)) });
    const labels = options.labels ?? {};
    props.apuiComparisonPicked = labels.comparisonPicked ?? DATE_PICKER_LABELS.comparisonPicked;
    props.apuiComparisonStarted = labels.comparisonStarted ?? DATE_PICKER_LABELS.comparisonStarted;
    props.apuiComparisonRefused = labels.comparisonRefused ?? DATE_PICKER_LABELS.comparisonRefused;
  }
  if (options.comparison?.length || options.selecting === 'comparison') {
    props.apuiComparisonLabel = options.labels?.comparison ?? DATE_PICKER_LABELS.comparison;
  }
  return props;
}

/** `YYYY-MM-DD` of a date value. */
function toIsoDay(date: DateValue): string {
  return toIsoValue([date], 'single', false) as string;
}
