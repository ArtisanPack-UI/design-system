/**
 * The report state that GlobalBar holds (#176, D-074, G17): the site, the
 * date range, the time zone, the comparison, the filters and each widget's
 * view choices. It lives in the URL, so a link opens the same report and
 * browser Back undoes the last change.
 *
 *   ?site=acme-com&range=28d&tz=America%2FChicago&cmp=previous
 *    &f=country:is:US&f=device:is:mobile&view.trend=chart
 *
 * | Parameter | Values | Set by |
 * |---|---|---|
 * | `site` | a site key, or `all` for the platform view | the site picker |
 * | `range` | `today`, `7d`, `28d`, `90d`, `month`; or `from` and `to` (ISO dates) | the date range |
 * | `tz` | the site's IANA time zone, written out so a shared link never shifts dates | the time zone |
 * | `cmp` | `off`, `previous`, `year`; or `cmp_from` and `cmp_to` | the comparison |
 * | `f` | `dimension:operator:value[,value…]`, repeatable, in order | the filters |
 * | `view.*` | a widget's own choice, such as `view.trend=chart` | each widget |
 *
 * Everything here is pure: `parseReportState` reads a query string,
 * `serializeReportState` writes one, and the helpers return new states.
 * `pushReportState` is the one function that touches `history`.
 *
 * Escaping: each part of a filter (the dimension, the operator and every
 * value) is percent-encoded on its own, so a value holding `:` or `,`
 * (`/docs:v2`, `Washington, D.C.`) round-trips; the separators between
 * them stay literal. Every other value is percent-encoded whole.
 *
 * Limits: someone else writes a shared link, and React and Vue parse it on
 * the server too, so parsing keeps at most `REPORT_MAX_FILTERS` filters,
 * `REPORT_MAX_VALUES` values a filter, `REPORT_MAX_PARAMS` `view.*` entries
 * and `REPORT_MAX_PARAMS` other parameters, and drops a value longer than
 * `REPORT_MAX_VALUE_LENGTH` characters. Dates run from 1000 to 9999, and a
 * custom range or comparison longer than `REPORT_MAX_RANGE_DAYS` falls back
 * to the default.
 */

/** The most filters `parseReportState` keeps; later ones are dropped. */
export const REPORT_MAX_FILTERS = 20;

/** The most values a filter keeps; later ones are dropped. */
export const REPORT_MAX_VALUES = 50;

/** The longest filter value or parameter value kept, in characters; longer ones are dropped. */
export const REPORT_MAX_VALUE_LENGTH = 500;

/** The most `view.*` entries, and the most other parameters, kept. */
export const REPORT_MAX_PARAMS = 50;

/** The longest custom range or comparison, in days (about ten years). */
export const REPORT_MAX_RANGE_DAYS = 3660;

/** The range presets, in the order the date range lists them. */
export const REPORT_RANGE_PRESETS = ['today', '7d', '28d', '90d', 'month'] as const;

/** A preset range. */
export type ReportRangePreset = (typeof REPORT_RANGE_PRESETS)[number];

/** A date range: a preset, or two ISO dates (inclusive). */
export type ReportRange = { preset: ReportRangePreset } | { from: string; to: string };

/** The comparison presets, in the order the comparison lists them. */
export const REPORT_COMPARISON_PRESETS = ['off', 'previous', 'year'] as const;

/** A preset comparison. */
export type ReportComparisonPreset = (typeof REPORT_COMPARISON_PRESETS)[number];

/** A comparison: off, the previous period, the same period last year, or two ISO dates. */
export type ReportComparison = ReportComparisonPreset | { from: string; to: string };

/** One filter: a dimension, an operator and one or more values. Several values under `is` mean "is any of". */
export interface ReportFilter {
  dimension: string;
  operator: string;
  values: string[];
}

/** How a dimension's values read: `url` values (paths, domains) stay left to right in RTL. */
export type ReportValueType = 'text' | 'url' | 'number' | 'enum';

/** A dimension a package registers for the filter bar, such as Country or Page. */
export interface ReportDimension {
  /** The key in the URL, such as `country`. Letters, digits, `_`, `-` and `.`. */
  key: string;
  /** The name people read, such as Country. */
  label: string;
  /** The group in Add filter, such as Traffic, Content or Audience. */
  group?: string;
  /** The operators it takes. @defaultValue REPORT_DEFAULT_OPERATORS */
  operators?: string[];
  /** Labels for operators the strings don't name, such as `{ completed: 'completed' }`. */
  operatorLabels?: Record<string, string>;
  /** How its values read. @defaultValue 'text' */
  type?: ReportValueType;
  /** Known values and their labels, such as `[{ value: 'US', label: 'United States' }]`. */
  values?: { value: string; label: string }[];
  /** The package that registered it, such as `artisanpack-ui/forms`. */
  package?: string;
}

/** The operators a dimension takes when it doesn't list its own. */
export const REPORT_DEFAULT_OPERATORS = ['is', 'is_not', 'contains', 'not_contains'];

/** The report's state, as the URL holds it. */
export interface ReportState {
  /** The site key, `all` for the platform view, or null when the app has one site. */
  site: string | null;
  range: ReportRange;
  /** The IANA time zone every date is in, or null to use the app's. */
  timeZone: string | null;
  comparison: ReportComparison;
  filters: ReportFilter[];
  /** Each widget's view choice, by widget key (`view.trend=chart` is `{ trend: 'chart' }`). */
  view: Record<string, string>;
  /** Every other parameter, kept in order, such as a package's `bots=include`. */
  params: [string, string][];
}

/** What changed, as GlobalBar's `change` event reports it. */
export type ReportChangeReason =
  | 'site'
  | 'range'
  | 'comparison'
  | 'filter-add'
  | 'filter-change'
  | 'filter-remove'
  | 'filters-clear'
  | 'mode'
  | 'view';

/** GlobalBar's `change` event detail. */
export interface ReportChange {
  state: ReportState;
  reason: ReportChangeReason;
  /** The filter added, changed or removed. */
  filter?: ReportFilter;
}

/** The parameter names. */
export const REPORT_PARAMS = {
  site: 'site',
  range: 'range',
  from: 'from',
  to: 'to',
  timeZone: 'tz',
  comparison: 'cmp',
  comparisonFrom: 'cmp_from',
  comparisonTo: 'cmp_to',
  filter: 'f',
  view: 'view.',
} as const;

const OWN = new Set<string>([
  REPORT_PARAMS.site,
  REPORT_PARAMS.range,
  REPORT_PARAMS.from,
  REPORT_PARAMS.to,
  REPORT_PARAMS.timeZone,
  REPORT_PARAMS.comparison,
  REPORT_PARAMS.comparisonFrom,
  REPORT_PARAMS.comparisonTo,
  REPORT_PARAMS.filter,
]);

/** Dimension keys and operators: what a filter's first two parts may be. */
const TOKEN = /^[A-Za-z0-9_.-]+$/;

/** Whether `key` is the object's own, never one it inherits (`constructor`, `toString`). */
const own = (object: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(object, key);

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Options for `parseReportState`. */
export interface ParseReportStateOptions {
  /**
   * The registered dimensions. With them, a filter on a dimension that isn't
   * registered, or with an operator its dimension doesn't take, is dropped;
   * without them every well-formed filter is kept.
   */
  dimensions?: ReportDimension[];
  /** The range when the URL has none or an invalid one. @defaultValue { preset: '28d' } */
  defaultRange?: ReportRange;
  /** The comparison when the URL has none or an invalid one. @defaultValue 'previous' */
  defaultComparison?: ReportComparison;
}

/** A UTC date for year `y`, month `m` (1–12) and day `d`; years below 100 aren't read as 19xx. */
function utcDate(y: number, m: number, d: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(y, m - 1, d);
  return date;
}

/**
 * True for a real calendar date in ISO form between the years 1000 and
 * 9999 (`2026-02-30` is not, nor is `0100-01-01`).
 */
export function isReportDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  if (y < 1000 || y > 9999) return false;
  const date = utcDate(y, m, d);
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function decode(raw: string): string | null {
  try {
    return decodeURIComponent(raw.replace(/\+/g, ' '));
  } catch {
    return null;
  }
}

/** The query as raw (still encoded) key and value pairs, in order. */
function rawPairs(query: string | URL): [string, string][] {
  let text = typeof query === 'string' ? query : query.search;
  const hash = text.indexOf('#');
  if (hash >= 0) text = text.slice(0, hash);
  const question = text.indexOf('?');
  if (question >= 0) text = text.slice(question + 1);
  const pairs: [string, string][] = [];
  for (const piece of text.split('&')) {
    if (!piece) continue;
    const eq = piece.indexOf('=');
    const key = decode(eq >= 0 ? piece.slice(0, eq) : piece);
    if (key === null || key === '') continue;
    pairs.push([key, eq >= 0 ? piece.slice(eq + 1) : '']);
  }
  return pairs;
}

/** A filter from its raw `dimension:operator:value[,value…]`, or null when it's malformed. */
function parseFilter(raw: string): ReportFilter | null {
  const parts = raw.split(':');
  if (parts.length !== 3) return null;
  const dimension = decode(parts[0]!);
  const operator = decode(parts[1]!);
  if (!dimension || !operator || !TOKEN.test(dimension) || !TOKEN.test(operator)) return null;
  const values: string[] = [];
  for (const piece of parts[2]!.split(',')) {
    if (values.length >= REPORT_MAX_VALUES) break;
    const value = decode(piece);
    if (value === null) return null;
    if (value !== '' && value.length <= REPORT_MAX_VALUE_LENGTH) values.push(value);
  }
  return values.length ? { dimension, operator, values } : null;
}

function allowed(filter: ReportFilter, dimensions: ReportDimension[] | undefined): boolean {
  if (!dimensions) return true;
  const dimension = dimensions.find((d) => d.key === filter.dimension);
  if (!dimension) return false;
  return (dimension.operators ?? REPORT_DEFAULT_OPERATORS).includes(filter.operator);
}

/** Two ISO dates in order. */
function ordered(from: string, to: string): { from: string; to: string } {
  return from <= to ? { from, to } : { from: to, to: from };
}

/** Two valid dates, in order, when they span no more than `REPORT_MAX_RANGE_DAYS`; else null. */
function customRange(from: string, to: string): { from: string; to: string } | null {
  if (!isReportDate(from) || !isReportDate(to)) return null;
  const range = ordered(from, to);
  return reportRangeLength(range) <= REPORT_MAX_RANGE_DAYS ? range : null;
}

/**
 * Reads the report state from a query string (with or without `?`) or a URL.
 *
 * - The first `site`, `range`, `tz` and `cmp` win; repeated `f` and every
 *   `view.*` keep their order.
 * - An unknown range or comparison preset, or a missing or invalid date,
 *   falls back to the default. Dates in the wrong order are swapped.
 * - A malformed filter (not three parts, an empty value, a dimension or
 *   operator with other characters than letters, digits, `_`, `-` and `.`)
 *   is dropped, as is one the registry doesn't allow. Empty values inside a
 *   list are skipped.
 * - Every other parameter is kept in `params`, in order, so a package's own
 *   (such as `bots=include`) survives a round trip.
 */
export function parseReportState(
  query: string | URL,
  options: ParseReportStateOptions = {},
): ReportState {
  const state: ReportState = {
    site: null,
    range: options.defaultRange ?? { preset: '28d' },
    timeZone: null,
    comparison: options.defaultComparison ?? 'previous',
    filters: [],
    // No prototype, so a widget named `constructor` or `toString` is a key like any other.
    view: Object.create(null) as Record<string, string>,
    params: [],
  };
  let views = 0;
  const first = new Map<string, string>();

  for (const [key, raw] of rawPairs(query)) {
    if (key === REPORT_PARAMS.filter) {
      if (state.filters.length >= REPORT_MAX_FILTERS) continue;
      const filter = parseFilter(raw);
      if (filter && allowed(filter, options.dimensions)) state.filters.push(filter);
      continue;
    }
    const value = decode(raw);
    if (value === null || value.length > REPORT_MAX_VALUE_LENGTH) continue;
    if (key.startsWith(REPORT_PARAMS.view) && key.length > REPORT_PARAMS.view.length) {
      const widget = key.slice(REPORT_PARAMS.view.length);
      if (!own(state.view, widget) && views < REPORT_MAX_PARAMS) {
        state.view[widget] = value;
        views += 1;
      }
      continue;
    }
    if (OWN.has(key)) {
      if (!first.has(key)) first.set(key, value);
      continue;
    }
    if (state.params.length < REPORT_MAX_PARAMS) state.params.push([key, value]);
  }

  const site = first.get(REPORT_PARAMS.site);
  if (site) state.site = site;

  const timeZone = first.get(REPORT_PARAMS.timeZone);
  if (timeZone && validTimeZone(timeZone)) state.timeZone = timeZone;

  const range = first.get(REPORT_PARAMS.range);
  const from = first.get(REPORT_PARAMS.from);
  const to = first.get(REPORT_PARAMS.to);
  if (range && (REPORT_RANGE_PRESETS as readonly string[]).includes(range)) {
    state.range = { preset: range as ReportRangePreset };
  } else if ((!range || range === 'custom') && from && to) {
    const custom = customRange(from, to);
    if (custom) state.range = custom;
  }

  const comparison = first.get(REPORT_PARAMS.comparison);
  const comparisonFrom = first.get(REPORT_PARAMS.comparisonFrom);
  const comparisonTo = first.get(REPORT_PARAMS.comparisonTo);
  if (comparison && (REPORT_COMPARISON_PRESETS as readonly string[]).includes(comparison)) {
    state.comparison = comparison as ReportComparisonPreset;
  } else if ((!comparison || comparison === 'custom') && comparisonFrom && comparisonTo) {
    const custom = customRange(comparisonFrom, comparisonTo);
    if (custom) state.comparison = custom;
  }

  return state;
}

const encode = (value: string): string => encodeURIComponent(value);

/** A filter as its `f` value, each part encoded on its own. */
export function serializeReportFilter(filter: ReportFilter): string {
  return `${encode(filter.dimension)}:${encode(filter.operator)}:${filter.values.map(encode).join(',')}`;
}

/**
 * Writes the report state as a query string, without `?`: `site`, the
 * range, `tz`, the comparison, each filter, each `view.*`, then the other
 * parameters, in that order. The site and time zone are left out when null;
 * the range and comparison are always written, so a shared link never
 * depends on a default.
 */
export function serializeReportState(state: ReportState): string {
  const out: string[] = [];
  const add = (key: string, value: string) => out.push(`${encode(key)}=${encode(value)}`);

  if (state.site) add(REPORT_PARAMS.site, state.site);
  if ('preset' in state.range) add(REPORT_PARAMS.range, state.range.preset);
  else {
    add(REPORT_PARAMS.from, state.range.from);
    add(REPORT_PARAMS.to, state.range.to);
  }
  if (state.timeZone) add(REPORT_PARAMS.timeZone, state.timeZone);
  if (typeof state.comparison === 'string') add(REPORT_PARAMS.comparison, state.comparison);
  else {
    add(REPORT_PARAMS.comparisonFrom, state.comparison.from);
    add(REPORT_PARAMS.comparisonTo, state.comparison.to);
  }
  for (const filter of state.filters) {
    if (filter.values.length) out.push(`${REPORT_PARAMS.filter}=${serializeReportFilter(filter)}`);
  }
  for (const [widget, value] of Object.entries(state.view)) {
    add(`${REPORT_PARAMS.view}${widget}`, value);
  }
  for (const [key, value] of state.params) add(key, value);
  return out.join('&');
}

/* Dates */

function toUtc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return utcDate(y, m, d);
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** `iso` moved by `days`. */
export function addReportDays(iso: string, days: number): string {
  const date = toUtc(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/** How many days a range covers, both ends included. */
export function reportRangeLength(range: { from: string; to: string }): number {
  return Math.round((toUtc(range.to).getTime() - toUtc(range.from).getTime()) / 86_400_000) + 1;
}

/** Whether `Intl` knows the IANA zone, so a crafted link can't make the bar throw. */
function validTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Today's date in a time zone, as ISO. Without one, or with one `Intl` doesn't know, in UTC. */
export function reportToday(timeZone?: string | null, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone && validTimeZone(timeZone) ? timeZone : 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/**
 * The dates a range covers, given today in the report's time zone: `today`
 * is today; `7d`, `28d` and `90d` end today; `month` runs from the 1st to
 * today. Two dates are returned as they are.
 */
export function resolveReportRange(
  range: ReportRange,
  today: string,
): { from: string; to: string } {
  if (!('preset' in range)) return ordered(range.from, range.to);
  switch (range.preset) {
    case 'today':
      return { from: today, to: today };
    case 'month':
      return { from: `${today.slice(0, 8)}01`, to: today };
    default:
      return { from: addReportDays(today, 1 - Number.parseInt(range.preset, 10)), to: today };
  }
}

/** The same day a year earlier; 29 February becomes the 28th. */
function lastYear(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const date = utcDate(y - 1, m, d);
  if (date.getUTCMonth() !== m - 1) date.setUTCDate(0);
  return toIso(date);
}

/**
 * The comparison's dates for a resolved range: `previous` is the period of
 * the same length that ends the day before it starts; `year` is the same
 * dates a year earlier; two dates are returned as they are; `off` is null,
 * and so is a period that would start before the year 1000.
 */
export function comparisonRange(
  range: { from: string; to: string },
  comparison: ReportComparison,
): { from: string; to: string } | null {
  if (comparison === 'off') return null;
  if (typeof comparison !== 'string') return ordered(comparison.from, comparison.to);
  range = ordered(range.from, range.to);
  const dates =
    comparison === 'year'
      ? { from: lastYear(range.from), to: lastYear(range.to) }
      : {
          from: addReportDays(range.from, -reportRangeLength(range)),
          to: addReportDays(range.from, -1),
        };
  return isReportDate(dates.from) && isReportDate(dates.to) ? dates : null;
}

/* Filters */

const sameFilter = (a: ReportFilter, b: ReportFilter) =>
  a.dimension === b.dimension && a.operator === b.operator;

/** The state with a filter added at the end, or put in place of one on the same dimension and operator. */
export function addReportFilter(state: ReportState, filter: ReportFilter): ReportState {
  const index = state.filters.findIndex((f) => sameFilter(f, filter));
  const filters = [...state.filters];
  if (index >= 0) filters[index] = filter;
  else filters.push(filter);
  return { ...state, filters };
}

/** The state without the filter at `index`. */
export function removeReportFilter(state: ReportState, index: number): ReportState {
  return { ...state, filters: state.filters.filter((_, i) => i !== index) };
}

/** The state with no filters. */
export function clearReportFilters(state: ReportState): ReportState {
  return { ...state, filters: [] };
}

/**
 * Click-to-filter on one value (G9): a value that is already the filter
 * removes it; a different value of the same dimension replaces it; a new
 * dimension adds it. Several values go through Add filter instead.
 */
export function toggleReportFilter(
  state: ReportState,
  dimension: string,
  value: string,
  operator = 'is',
): { state: ReportState; reason: ReportChangeReason; filter: ReportFilter } {
  const filter = { dimension, operator, values: [value] };
  const index = state.filters.findIndex(
    (f) => f.dimension === dimension && f.operator === operator,
  );
  if (index < 0) return { state: addReportFilter(state, filter), reason: 'filter-add', filter };
  const current = state.filters[index]!;
  if (current.values.length === 1 && current.values[0] === value) {
    return { state: removeReportFilter(state, index), reason: 'filter-remove', filter: current };
  }
  const filters = [...state.filters];
  filters[index] = filter;
  return { state: { ...state, filters }, reason: 'filter-change', filter };
}

/* Dimensions */

/**
 * Merges the dimensions packages register, in order. A key already taken is
 * skipped, so the first package to register a dimension owns it.
 */
export function mergeReportDimensions(...lists: ReportDimension[][]): ReportDimension[] {
  const seen = new Set<string>();
  const merged: ReportDimension[] = [];
  for (const list of lists) {
    for (const dimension of list) {
      if (!TOKEN.test(dimension.key) || seen.has(dimension.key)) continue;
      seen.add(dimension.key);
      merged.push(dimension);
    }
  }
  return merged;
}

/** The dimensions grouped for Add filter, groups in first-seen order; ungrouped ones come last under `''`. */
export function groupReportDimensions(
  dimensions: ReportDimension[],
): { group: string; dimensions: ReportDimension[] }[] {
  const groups = new Map<string, ReportDimension[]>();
  for (const dimension of dimensions) {
    if (dimension.group)
      groups.set(dimension.group, [...(groups.get(dimension.group) ?? []), dimension]);
  }
  const rest = dimensions.filter((d) => !d.group);
  const out = [...groups].map(([group, list]) => ({ group, dimensions: list }));
  if (rest.length) out.push({ group: '', dimensions: rest });
  return out;
}

/* Text */

/** How many characters of a chip's value show before it's cut. */
export const REPORT_VALUE_LIMIT = 24;

/**
 * A chip's value cut at `limit` characters (whole code points, so an emoji
 * or a combining pair is never split) with an ellipsis. When `truncated`,
 * the stacks show the full value in a Tooltip and keep it in the chip's
 * accessible name.
 */
export function truncateReportValue(
  value: string,
  limit = REPORT_VALUE_LIMIT,
): { text: string; truncated: boolean } {
  const characters = Array.from(value);
  if (characters.length <= limit) return { text: value, truncated: false };
  return {
    text: `${characters
      .slice(0, Math.max(1, limit - 1))
      .join('')
      .trimEnd()}…`,
    truncated: true,
  };
}

/** GlobalBar's built-in text. Livewire translates each through __(). */
export const REPORT_STATE_STRINGS = {
  operators: {
    is: 'is',
    is_not: 'is not',
    contains: 'contains',
    not_contains: 'does not contain',
  } as Record<string, string>,
  /** `is` with several values. */
  isAnyOf: 'is any of',
  /** `is_not` with several values. */
  isNoneOf: 'is none of',
  join: ', ',
  filter: '{dimension} {operator} {value}',
  added: 'Filter added: {filter}. Report updating.',
  changed: 'Filter changed: {filter}. Report updating.',
  removed: 'Filter removed: {filter}. Report updating.',
  cleared: 'All filters cleared. Report updating.',
  updating: 'Report updating.',
};

/** GlobalBar's strings, any of them replaced. */
export type ReportStateStrings = Partial<Omit<typeof REPORT_STATE_STRINGS, 'operators'>> & {
  operators?: Record<string, string>;
};

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    own(values, key) ? (values[key] ?? match) : match,
  );

/** A filter's three parts as people read them: "Country", "is any of", "United States, Germany". */
export function describeReportFilter(
  filter: ReportFilter,
  options: { dimensions?: ReportDimension[]; strings?: ReportStateStrings } = {},
): { dimension: string; operator: string; value: string; text: string } {
  const strings = { ...REPORT_STATE_STRINGS, ...options.strings };
  const operators = { ...REPORT_STATE_STRINGS.operators, ...options.strings?.operators };
  const dimension = options.dimensions?.find((d) => d.key === filter.dimension);
  const several = filter.values.length > 1;
  const operator =
    several && filter.operator === 'is'
      ? strings.isAnyOf
      : several && filter.operator === 'is_not'
        ? strings.isNoneOf
        : ((own(operators, filter.operator) ? operators[filter.operator] : undefined) ??
          (dimension?.operatorLabels && own(dimension.operatorLabels, filter.operator)
            ? dimension.operatorLabels[filter.operator]
            : undefined) ??
          filter.operator.replace(/_/g, ' '));
  const value = filter.values
    .map((v) => dimension?.values?.find((known) => known.value === v)?.label ?? v)
    .join(strings.join);
  const label = dimension?.label ?? filter.dimension;
  return {
    dimension: label,
    operator,
    value,
    text: fill(strings.filter, { dimension: label, operator, value }),
  };
}

/**
 * The one polite sentence a change is announced with, through the page's
 * announcer (G15): "Filter added: Country is any of United States,
 * Germany. Report updating." Changes to the scope read "Report updating.".
 */
export function reportChangeAnnouncement(
  change: Pick<ReportChange, 'reason' | 'filter'>,
  options: { dimensions?: ReportDimension[]; strings?: ReportStateStrings } = {},
): string {
  const strings = { ...REPORT_STATE_STRINGS, ...options.strings };
  const filter = change.filter ? describeReportFilter(change.filter, options).text : '';
  switch (change.reason) {
    case 'filter-add':
      return filter ? fill(strings.added, { filter }) : strings.updating;
    case 'filter-change':
      return filter ? fill(strings.changed, { filter }) : strings.updating;
    case 'filter-remove':
      return filter ? fill(strings.removed, { filter }) : strings.updating;
    case 'filters-clear':
      return strings.cleared;
    default:
      return strings.updating;
  }
}

/* History */

/** The changes that push a history entry: every committed one. Typing and dragging commit nothing. */
export const REPORT_COMMIT_REASONS: readonly ReportChangeReason[] = [
  'site',
  'range',
  'comparison',
  'filter-add',
  'filter-change',
  'filter-remove',
  'filters-clear',
  'mode',
  'view',
];

/**
 * Writes a committed state to the URL: one `history.pushState`, so browser
 * Back undoes the last change, or `replaceState` with `replace`. Nothing is
 * written when the query is already the same. Returns whether it wrote.
 */
export function pushReportState(
  state: ReportState,
  options: {
    replace?: boolean;
    history?: Pick<History, 'pushState' | 'replaceState'>;
    location?: Pick<Location, 'pathname' | 'search' | 'hash'>;
  } = {},
): boolean {
  const history = options.history ?? globalThis.history;
  const location = options.location ?? globalThis.location;
  if (!history || !location) return false;
  const query = serializeReportState(state);
  const search = query ? `?${query}` : '';
  if (search === location.search) return false;
  // A path starting `//` would read as another origin's URL; keep it on this one.
  const url = `${location.pathname.replace(/^\/+/, '/')}${search}${location.hash}`;
  if (options.replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
  return true;
}
