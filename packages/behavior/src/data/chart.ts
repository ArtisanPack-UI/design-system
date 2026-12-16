/**
 * Chart geometry (#63): the scales, ticks, paths, arcs, labels, legend and
 * data table every stack draws for a bar, line, area, donut or heatmap
 * chart, so Blade, React and Vue emit the same SVG. Livewire UI Components
 * ports these formulas to PHP (`ChartGeometry`) with the same tie-breaking;
 * the shared vectors in `test/fixtures/chart-vectors.json` keep the two
 * identical. The plot stays LTR (D-004); horizontal bars are rows, not a
 * plot, and mirror (D-064). Extends D-038.
 *
 * Coordinates are strings with one decimal (two for donut arcs), as
 * `toFixed` writes them. Series take `--apui-chart-1…6` in fixed order:
 * `series` on a mark or legend item is that number.
 *
 * The 1.1 additions (#164 to #170) only add fields when they're used, so a
 * chart without them has exactly the geometry it had: a comparison series,
 * annotations, data gaps, a still-processing tail, unusual days and their
 * usual range, horizontal bars with an Other row, the heatmap (D-064), pattern
 * fills, direct labels and interactive marks (D-069), and a bar chart's
 * threshold and band (D-070).
 *
 * Numbers print in the built-in English form (`1,234.5`, `40.0%`) unless
 * `locale` is set: then values, axis ticks, shares and changes go through
 * `Intl.NumberFormat` in that locale (D-067), so a German report reads
 * `1.234,5` and `40,0 %` beside its KPIs.
 */

import { normalizeLocale } from '../i18n';

/** The kind of chart. Emitted as `data-type`. */
export type ChartType = 'bar' | 'line' | 'area' | 'donut' | 'heatmap';

/** Which way bars run. Horizontal bars are ranked rows that mirror in RTL (#166). */
export type ChartOrientation = 'vertical' | 'horizontal';

/**
 * The built-in strings. Translate them through `strings`. `{count}`,
 * `{position}`, `{number}`, `{title}`, `{date}`, `{value}`, `{low}` and
 * `{high}` are filled in.
 */
export const CHART_STRINGS = {
  /** The comparison tooltip's and table's change row or column. */
  change: 'Change',
  /** The table column naming the comparison's own dates, when it has them. */
  comparisonDate: 'Compared with',
  /** The change when the comparison value is 0. */
  new: 'New',
  /** The change, or a cell, when a value is missing. */
  missing: '—',
  /** The row that groups what's past `limit` (#166). */
  other: 'Other ({count})',
  /** A comparison tooltip's title when the comparison has its own dates (#164). */
  position: '{position} of {count}',
  /** An annotation marker's name (#165): `{date}` is the tooltip's title. */
  annotation: 'Annotation {number}, {date}: {title}',
  /** A cluster of annotation markers' name. */
  annotations: '{count} annotations, {date}: {title}',
  /** The table column that lists annotation numbers. */
  annotationsColumn: 'Annotations',
  /** An unusual day's name, without a usual range (#165). */
  anomaly: 'Unusual: {value} on {date}.',
  /** An unusual day's name, with its usual range. */
  anomalyRange: 'Unusual: {value} on {date}. The usual range is {low} to {high}.',
  /** The table column that marks unusual days. */
  unusual: 'Unusual',
  /** The heatmap scale's low end (#168). */
  fewer: 'Fewer',
  /** The heatmap scale's high end. */
  more: 'More',
  /** Ends an interactive mark's name (#170): how to filter by it. */
  selectHint: 'Press Enter to filter by {dimension}.',
} as const;

/** Replacement strings, by name. */
export type ChartStrings = Partial<Record<keyof typeof CHART_STRINGS, string>>;

/** Fills `{key}` placeholders. */
export function formatChartLabel(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
  );
}

/** A place on the category axis: an index, or a category label. */
export type ChartAt = number | string;

/**
 * An annotation on a time axis (#165): a marker at `at`, or a range from
 * `at` to `end`, shaded across the plot. Markers are numbered in date order.
 */
export interface ChartAnnotationInput {
  /** Passed back in the `annotation-select` event. */
  id?: string | number;
  at: ChartAt;
  end?: ChartAt;
  /** What happened, such as "Newsletter: December launch". */
  title: string;
  /** The kind, such as deploy, campaign or goal. Emitted as `data-kind`. */
  kind?: string;
}

/** A run of categories, such as a data gap. */
export interface ChartRangeInput {
  start: ChartAt;
  end?: ChartAt;
}

/** An unusual day, or run of days (#165). */
export interface ChartAnomalyInput {
  /** Passed back in the `anomaly-select` event. */
  id?: string | number;
  at: ChartAt;
  end?: ChartAt;
  /** The marker's name. Unset, it's built from the value and the usual range. */
  label?: string;
}

/**
 * A bar chart's threshold (#169): a labelled line at the start of category
 * `at`. Bars from it on are series 2. `below` and `above` name the two sides
 * in the legend.
 */
export interface ChartThresholdInput {
  at: ChartAt;
  /** The line's label, such as "Threshold 70". */
  label?: string;
  /** The legend's name for the bars before the line, such as "Counted as human". */
  below?: string;
  /** The legend's name for the bars from the line on, such as "Counted as bot". */
  above?: string;
}

/** A bar chart's highlighted band (#169): an outline around a run of categories. */
export interface ChartBandInput {
  start: ChartAt;
  end?: ChartAt;
  /** Its name in the legend, such as "Borderline 60–69". */
  label?: string;
}

/** How values print: as they are, or shortened to k, M and B. */
export type ChartNotation = 'standard' | 'compact';

/**
 * One named series. `data` lines up with the chart's `labels`; each entry is
 * a value, or an ApexCharts-style point (`{ x, y }` or `[x, y]`) whose `y` is
 * the value and whose `x` labels the category when `labels` isn't given.
 */
export interface ChartSeriesInput {
  name?: string;
  data: readonly unknown[];
  /**
   * Draws this series as the comparison (the previous period, #164): dashed
   * in `--apui-chart-comparison`, no area, lined up with the other series by
   * index (day offset), not by date. Only the first comparison series counts.
   */
  comparison?: boolean;
  /** The comparison's own categories (its dates), for its tooltip and table rows. */
  labels?: readonly unknown[];
}

/** What the geometry needs besides the series. */
export interface ChartOptions {
  type?: ChartType;
  /**
   * The categories: the x axis, or the donut's slices. Empty or missing, the
   * `x` of the first series given as points fills them.
   */
  labels?: readonly unknown[];
  /**
   * The plot's viewBox width (cartesian charts). Not a finite number above
   * the 48px side padding, the default is used. @defaultValue 520
   */
  width?: number;
  /**
   * The plot's viewBox height (cartesian charts). Not a finite number above
   * the 36px top and bottom padding, the default is used. @defaultValue 220
   */
  height?: number;
  /** Names a series given as a plain array of numbers. */
  title?: string;
  /** Printed before every value, such as `$`. */
  prefix?: string;
  /** Printed after every value, such as `%`. */
  suffix?: string;
  notation?: ChartNotation;
  /** Bars only: `horizontal` draws ranked rows (#166). @defaultValue vertical */
  orientation?: ChartOrientation;
  /**
   * Horizontal bars: the most rows shown. Categories past it are summed into
   * an Other row, last and grey. Pass categories largest first.
   */
  limit?: number;
  /** Horizontal bars: the last category is an Other bucket you grouped yourself. */
  other?: boolean;
  /** Markers and ranges on the category axis (#165). Line, area and vertical bars. */
  annotations?: readonly ChartAnnotationInput[];
  /** Runs of missing data: hatched, the line broken across them. */
  gaps?: readonly ChartRangeInput[];
  /** Where still-processing data starts: hatched to the end, the line dotted. */
  processing?: ChartAt;
  /** Unusual days, marked with a diamond above the plot and a ring on the point. */
  anomalies?: readonly ChartAnomalyInput[];
  /** The usual range per category, shaded behind the series. */
  expected?: { low?: readonly unknown[]; high?: readonly unknown[] };
  /**
   * Fills series 2 to 6 of bars, areas and donut slices with a pattern over
   * their colour, so no series is told apart by colour alone (#170).
   */
  patterns?: boolean;
  /**
   * Labels each line or area series at its last point with its name and
   * value, and each vertical bar with its value. Replaces the one labeled value.
   */
  directLabels?: boolean;
  /**
   * What the categories are, such as "Browser" (#170). Set, bars, slices and
   * horizontal rows are buttons that dispatch `mark-select` (click to filter),
   * with one tab stop the arrow keys move. Line and area charts plot time,
   * so they ignore it, and the Other row is never a filter.
   */
  dimension?: string;
  /** The categories already filtered on, by label or index: pressed. */
  selected?: readonly ChartAt[];
  /** Vertical bars: a labelled threshold line, with the bars past it as series 2 (#169). */
  threshold?: ChartThresholdInput;
  /** Vertical bars: an outlined, named run of categories. */
  band?: ChartBandInput;
  /**
   * Line, area and vertical bars: label every nth category on the x axis
   * (#188, D-087), such as 7 for weekly labels on a daily axis. The first and
   * last are always labelled. Missing or not a whole number above 0, the
   * axis keeps every label that fits its width. Tooltips and the table keep
   * every category either way.
   */
  labelEvery?: number;
  /**
   * The locale numbers print in (D-067): values, axis ticks, shares and
   * changes, through `Intl.NumberFormat`. Laravel's `pt_BR` form is accepted.
   * Unset or not valid, they print in the built-in English form.
   */
  locale?: string;
  /** Replacement strings. */
  strings?: ChartStrings;
}

/** One normalized series. Values that aren't finite numbers are `null`. */
export interface ChartSeries {
  name: string;
  data: (number | null)[];
  /** Set on the comparison series. */
  comparison?: true;
  /** The comparison's own categories. */
  labels?: string[];
}

/** A horizontal grid line and its value on the y axis. */
export interface ChartTick {
  y: string;
  textY: string;
  label: string;
}

/**
 * A category label on the x axis. A long axis labels only some categories
 * (#188), so `categories` can be shorter than the data.
 */
export interface ChartCategory {
  x: string;
  label: string;
}

/**
 * A legend entry. `value` is the donut slice's share, otherwise null. The
 * comparison's entry has `comparison` and series 0, and draws a dashed key.
 */
export interface ChartLegendItem {
  name: string;
  series: number;
  value: string | null;
  comparison?: true;
  /** The series' pattern, 2 to 6, when `patterns` is on (#170). */
  pattern?: number;
  /** The highlighted band's key: an outline (#169). */
  band?: true;
}

/**
 * A tooltip row (#164): a key, a name and a value. `series` keys a series'
 * color; `comparison` a dashed key; `change` the change row, with no key.
 */
export interface ChartTooltipRow {
  name: string;
  value: string;
  series?: number;
  comparison?: true;
  change?: true;
}

/**
 * A focusable mark: a bar, a donut slice, or the hit column of a line or
 * area chart's category. `title` and `body` fill the tooltip, `label` is the
 * accessible name, and the anchor (viewBox units) is where the tooltip
 * points.
 */
export interface ChartMark {
  index: number;
  series: number;
  shape: 'path' | 'rect';
  d: string;
  x: string;
  y: string;
  width: string;
  height: string;
  title: string;
  body: string;
  label: string;
  anchorX: string;
  anchorY: string;
  /** The tooltip as rows, when the chart has a comparison (`data-tooltip-rows`, JSON). */
  rows?: ChartTooltipRow[];
  /** A heatmap cell's row (series) and its ramp step, 1 to 5, or 0 for no value. */
  row?: number;
  step?: number;
  /**
   * A vertical bar's category with only a comparison value: a transparent
   * target over the outline, so its tooltip is reachable (`data-empty`).
   */
  empty?: true;
  /** The pattern over its colour, 2 to 6, when `patterns` is on (#170). */
  pattern?: number;
  /**
   * An interactive chart's mark (#170): the category it filters by
   * (`data-category`), whether it's pressed, and its `tabindex`: one mark is 0.
   */
  category?: string;
  pressed?: boolean;
  tabIndex?: 0 | -1;
}

/** A series' line or area path. */
export interface ChartPath {
  series: number;
  d: string;
  /** An area's pattern, 2 to 6, when `patterns` is on (#170). */
  pattern?: number;
}

/** A line or area chart's category: the crosshair and a dot per series. */
export interface ChartPoint {
  index: number;
  x: string;
  top: string;
  bottom: string;
  dots: { series: number; cx: string; cy: string; comparison?: true }[];
}

/** The data table view: a header row, then a row per category. */
export interface ChartTable {
  columns: string[];
  rows: { label: string; cells: string[] }[];
}

/** The comparison series as drawn (#164): a dashed line, or dashed bar outlines. */
export interface ChartComparison {
  name: string;
  /** The line, for line and area charts. */
  line?: string;
  /** An outline per category, for vertical bars. */
  bars?: { index: number; x: string; y: string; width: string; height: string }[];
}

/** A horizontal bar's row (#166). Sizes are percentages of the longest bar. */
export interface ChartRow {
  index: number;
  /** The direct label at the row's end. */
  value: string;
  /** The bar's length, from 0 to 100. */
  size: string;
  /** The comparison's outline length, when there is one. */
  comparisonSize?: string;
  series: number;
  /** The Other bucket: grey, last, never a filter. */
  other?: true;
  /** The category, shown at the row's start and as the tooltip's title. */
  title: string;
  body: string;
  /** The accessible name: the category and its values. */
  label: string;
  rows?: ChartTooltipRow[];
  /** An interactive chart's row (#170): its category, pressed state and tabindex. */
  category?: string;
  pressed?: boolean;
  tabIndex?: 0 | -1;
}

/** A shaded run across the plot: an annotation's range, a data gap or the processing tail. */
export interface ChartBand {
  x: string;
  y: string;
  width: string;
  height: string;
}

/**
 * An annotation marker above the plot (#165): a numbered circle, or a cluster
 * of markers closer than 16 units with their count. A dashed line drops from
 * it to the axis.
 */
export interface ChartAnnotationMarker {
  /** The ids passed to `annotation-select`, in date order. */
  ids: string[];
  /** What the badge shows: the marker's number, or the cluster's count. */
  text: string;
  cluster: boolean;
  kind: string | null;
  cx: string;
  cy: string;
  /** The tooltip: the date (or range) as title, the annotation as body. */
  title: string;
  body: string;
  label: string;
  anchorX: string;
  anchorY: string;
}

/** The annotation layer. */
export interface ChartAnnotations {
  markers: ChartAnnotationMarker[];
  /** Each marker's dashed line, at each annotation's start. */
  lines: { x: string; top: string; bottom: string }[];
  /** Range annotations' bands. */
  ranges: ChartBand[];
}

/** An unusual day's marker (#165): a diamond with "!" above the plot, rings on its points. */
export interface ChartAnomaly {
  /** The first unusual day's id: `anomaly-select`'s `id`. */
  id: string;
  /** Every id it stands for, in date order: one, or a cluster's (`data-ids`). */
  ids: string[];
  /** Several unusual days too close to draw apart, as one marker. */
  cluster: boolean;
  index: number;
  /** The diamond's center. */
  cx: string;
  cy: string;
  /** The rings on the first series' points it covers. */
  rings: { cx: string; cy: string }[];
  title: string;
  body: string;
  label: string;
  anchorX: string;
  anchorY: string;
}

/** A heatmap row's label (#168). */
export interface ChartRowLabel {
  y: string;
  label: string;
}

/** A step of the heatmap's scale: its ramp step and the values it covers. */
export interface ChartScaleStep {
  step: number;
  from: string;
  to: string;
}

/**
 * A direct label (#170): a series' name and last value at its last point, or
 * a bar's value above it. `anchor` is the SVG text-anchor.
 */
export interface ChartDirectLabel {
  series: number;
  x: string;
  y: string;
  text: string;
  anchor: 'start' | 'middle' | 'end';
}

/**
 * The threshold line (#169), at the start of its category, and its label at
 * the top. The label sits after the line in the reading direction, so it
 * flips sides in RTL (the CSS's job); the line never moves.
 */
export interface ChartThreshold {
  x: string;
  top: string;
  bottom: string;
  label: string;
  labelY: string;
}

/** Everything one chart draws. Strings are ready for SVG attributes. */
export interface ChartGeometry {
  type: ChartType;
  /** The viewBox. */
  width: number;
  height: number;
  /** The grid's start and end x, the y-axis labels' x and the x-axis labels' y. */
  left: string;
  right: string;
  tickX: string;
  labelY: string;
  ticks: ChartTick[];
  categories: ChartCategory[];
  legend: ChartLegendItem[];
  marks: ChartMark[];
  lines: ChartPath[];
  areas: ChartPath[];
  points: ChartPoint[];
  /** The one labeled value: the first series' maximum (cartesian charts). */
  value: { x: string; y: string; text: string } | null;
  table: ChartTable;
  /** Horizontal bars or not. Set only for horizontal bars. */
  orientation?: 'horizontal';
  /** The comparison series (#164). */
  comparison?: ChartComparison;
  /** Horizontal bars' rows (#166). */
  rows?: ChartRow[];
  /** Annotation markers, lines and ranges (#165). */
  annotations?: ChartAnnotations;
  /** Data-gap bands, hatched. */
  gaps?: ChartBand[];
  /** The still-processing band, hatched, and the dotted tail of each series. */
  processing?: { band: ChartBand; tails: ChartPath[] };
  /** The usual range, shaded. */
  expected?: string;
  /** Unusual days. */
  anomalies?: ChartAnomaly[];
  /** Heatmap row labels (#168). */
  rowLabels?: ChartRowLabel[];
  /** The heatmap's legend scale, low to high, with its end labels. */
  scale?: { steps: ChartScaleStep[]; low: string; high: string };
  /** The patterns the chart uses, 2 to 6, for its `<defs>` (#170). */
  patterns?: number[];
  /** Direct labels (#170). */
  directLabels?: ChartDirectLabel[];
  /** What the marks filter by, when they're interactive (`data-dimension`, #170). */
  dimension?: string;
  /** The threshold line (#169). */
  threshold?: ChartThreshold;
  /** The highlighted band, outlined, and its name (#169). */
  band?: ChartBand & { label: string };
}

/** The default viewBox, in px, from the spec. */
export const CHART_WIDTH = 520;
export const CHART_HEIGHT = 220;
/** The donut's viewBox size and its outer and inner radius. */
export const CHART_DONUT_SIZE = 160;
export const CHART_DONUT_RADIUS = 64;
export const CHART_DONUT_INNER_RADIUS = 44;
/** The series colors, `--apui-chart-1…6`. */
export const CHART_COLORS = 6;
export const CHART_TYPES: readonly ChartType[] = ['bar', 'line', 'area', 'donut', 'heatmap'];
/** The sequential ramp's steps, `--apui-chart-sequential-1…5`. */
export const CHART_SCALE_STEPS = 5;
/**
 * A marker's hit radius, in viewBox units: annotation and unusual-day markers
 * take a 24-unit target around their 18-unit shape.
 */
export const CHART_MARKER_HIT = 12;
/**
 * Markers closer than this, in viewBox units, cluster into one badge (or, for
 * unusual days, are moved apart): a hit target's diameter, so targets never overlap.
 */
export const CHART_CLUSTER_DISTANCE = 2 * CHART_MARKER_HIT;
/**
 * The largest magnitude the y axis spans. Values beyond it (up to
 * `Number.MAX_VALUE`) draw at the limit, so the axis math never overflows to
 * Infinity; the tooltip and table still print the value itself.
 */
export const CHART_LIMIT = 1e300;
/**
 * The finest step between y-axis ticks: the smallest the labels print
 * (`MAX_DIGITS` decimals). A narrower range (all values within 1e-10 of zero,
 * such as `1e-60`) gets this step, so the ticks stay distinct.
 */
export const CHART_MIN_STEP = 1e-10;

const PAD_LEFT = 40;
const PAD_RIGHT = 8;
const PAD_TOP = 12;
const PAD_BOTTOM = 24;
/** A row above the plot that annotation or unusual-day markers sit in: one hit target tall. */
const MARKER_ROW = 24;
/** A marker's radius (the diamond's half-width). */
const MARKER_RADIUS = 9;
/** The heatmap's column-label row, row-label column, cell gap and cell height range. */
const HEAT_TOP = 20;
const HEAT_GAP = 2;
const HEAT_MIN_CELL = 12;
const HEAT_MAX_CELL = 28;
/** The row above the plot a threshold's label sits in (#169). */
const THRESHOLD_ROW = 16;
/** The least vertical distance between two direct labels' baselines (#170). */
const DIRECT_LABEL_GAP = 14;
/** Direct labels closer than this in x, in viewBox units, are kept apart in y. */
const DIRECT_LABEL_NEAR = 80;
/** The highest a direct label's baseline goes, so its text stays in the viewBox. */
const DIRECT_LABEL_CEILING = 10;
/** The patterns: series 2 to 6 (#170). Series 1 stays solid. */
export const CHART_PATTERNS: readonly number[] = [2, 3, 4, 5, 6];
/**
 * An x-axis label's estimated width per character and the least gap between
 * two labels, in viewBox units (#188): the 11px axis type at about 0.6em a
 * character. A long axis keeps only the labels these say fit.
 */
export const CHART_LABEL_CHAR_WIDTH = 6.6;
export const CHART_LABEL_GAP = 8;
const TICK_COUNT = 5;
const BAR_WIDTH = 0.56;
const BAR_OFFSET = 0.22;
const BAR_RADIUS = 4;
const UNITS: readonly [number, string][] = [
  [1e9, 'B'],
  [1e6, 'M'],
  [1e3, 'k'],
];

const fixed = (value: number, digits = 1): string => {
  const text = value.toFixed(digits);
  return /^-0\.0+$/.test(text) ? text.slice(1) : text;
};

/**
 * 10 to a whole power, parsed from `1e…` (engines round `**` differently):
 * the nearest double for any power, subnormal ones included, as PHP's port
 * parses it.
 */
const pow10 = (exponent: number): number => Number(`1e${exponent}`);

/** The power of ten at or below a positive number. */
function exponentOf(value: number): number {
  let exponent = Math.floor(Math.log10(value));
  while (pow10(exponent + 1) <= value) exponent += 1;
  while (pow10(exponent) > value) exponent -= 1;
  return exponent;
}

/** Heckbert's nice number: 1, 2, 5 or 10 times a power of ten. */
export function niceNumber(value: number, round: boolean): number {
  if (!(value > 0)) return 1;
  const exponent = exponentOf(value);
  const base = pow10(exponent);
  const fraction = value / base;
  let nice: number;
  if (round) nice = fraction < 1.5 ? 1 : fraction < 3 ? 2 : fraction < 7 ? 5 : 10;
  else nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * base;
}

/** Rounds to `digits` decimals, as `toFixed` does. */
const roundTo = (value: number, digits: number): number => Number(value.toFixed(digits));

/** A value as the y axis places it: within `CHART_LIMIT`, and NaN as 0. */
const axisValue = (value: number): number =>
  Number.isNaN(value) ? 0 : Math.max(-CHART_LIMIT, Math.min(CHART_LIMIT, value));

/**
 * The y axis's values: nice steps from at or below the smallest value (or
 * zero) to at or above the largest (or zero), about five intervals. The range
 * is clamped to `CHART_LIMIT` and the step is at least `CHART_MIN_STEP`, so
 * any input gives a finite axis with distinct ends.
 */
export function chartTicks(min: number, max: number): number[] {
  const low = Math.min(0, axisValue(min));
  let high = Math.max(0, axisValue(max));
  if (high === low) high = low + 1;
  const range = Math.max(CHART_MIN_STEP, high - low);
  const step = Math.max(CHART_MIN_STEP, niceNumber(niceNumber(range, false) / TICK_COUNT, true));
  const digits = Math.max(0, -exponentOf(step));
  const start = roundTo(Math.floor(low / step) * step, digits);
  const end = roundTo(Math.ceil(high / step) * step, digits);
  const ticks: number[] = [];
  for (let index = 0; ; index += 1) {
    const tick = roundTo(start + index * step, digits);
    ticks.push(tick);
    if (tick >= end) break;
  }
  return ticks;
}

/** A finite number, a numeric string as a number, or null. */
function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** An ApexCharts-style point, `{ x, y }` or `[x, y]`, or null. */
function pointOf(value: unknown): { x: unknown; y: unknown } | null {
  if (isRecord(value) && 'y' in value) return { x: value.x, y: value.y };
  if (Array.isArray(value) && value.length === 2) return { x: value[0], y: value[1] };
  return null;
}

/** A data entry's value: the number, or a point's `y`. */
const valueOf = (value: unknown): number | null => {
  const point = pointOf(value);
  return toNumber(point ? point.y : value);
};

/**
 * The series as `{ name, data }`. A plain array of values is one series,
 * named `title`; entries that aren't objects are skipped otherwise. A
 * series' `data` takes values or ApexCharts-style points (`{ x, y }` or
 * `[x, y]`), read as their `y`.
 */
export function chartSeries(series: unknown, title = ''): ChartSeries[] {
  if (!Array.isArray(series) || series.length === 0) return [];
  if (!series.some(isRecord)) {
    return [{ name: title, data: series.map(toNumber) }];
  }
  return series.filter(isRecord).map((entry) => {
    const normalized: ChartSeries = {
      name: entry.name === undefined || entry.name === null ? '' : String(entry.name),
      data: Array.isArray(entry.data) ? entry.data.map(valueOf) : [],
    };
    if (entry.comparison === true) {
      normalized.comparison = true;
      if (Array.isArray(entry.labels)) normalized.labels = entry.labels.map(labelText);
    }
    return normalized;
  });
}

/** A category label as text: null and undefined are empty. */
const labelText = (label: unknown): string =>
  label === null || label === undefined ? '' : String(label);

/**
 * The categories the points carry: the `x` of each entry of the first series
 * whose `data` has an ApexCharts-style point, or `[]`. Used when the chart
 * has no `labels`.
 */
export function chartPointLabels(series: unknown): string[] {
  if (!Array.isArray(series)) return [];
  for (const entry of series) {
    if (!isRecord(entry) || !Array.isArray(entry.data)) continue;
    const points = entry.data.map(pointOf);
    if (!points.some((point) => point !== null)) continue;
    return points.map((point) =>
      point === null || point.x === null || point.x === undefined ? '' : String(point.x),
    );
  }
  return [];
}

const groupThousands = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/**
 * `toFixed`, but written out in full from 1e21 up, where `toFixed` switches
 * to exponent notation (`1e+21`); such doubles are whole numbers, so their
 * digits are the BigInt's. PHP's port prints the same digits.
 */
function toDecimal(value: number, digits: number): string {
  if (!(Math.abs(value) >= 1e21) || !Number.isFinite(value)) return value.toFixed(digits);
  const whole = BigInt(value).toString();
  return digits > 0 ? `${whole}.${'0'.repeat(digits)}` : whole;
}

function plain(value: number, digits: number, trim: boolean): string {
  let text = toDecimal(value, digits);
  if (trim && text.includes('.')) text = text.replace(/\.?0+$/, '');
  const [whole, fraction] = text.split('.') as [string, string | undefined];
  return groupThousands(whole) + (fraction ? `.${fraction}` : '');
}

/** The most decimals a value or tick prints; anything smaller reads as 0. */
const MAX_DIGITS = 10;

/**
 * The decimals a standard value prints: two, or enough for two significant
 * digits below 1 (`0.0012`), so small values don't read as `0`.
 */
function valueDigits(magnitude: number): number {
  if (!(magnitude > 0) || magnitude >= 1) return 2;
  return Math.min(MAX_DIGITS, Math.max(2, 1 - exponentOf(magnitude)));
}

/** The units from smallest to largest: k, M, B. */
const LADDER = [...UNITS].reverse();

/**
 * The compact unit for a magnitude (an index into the k, M, B ladder, or -1
 * for none), stepped up when rounding reaches 1,000 of it, so 999,950 is
 * `1.0M`, not `1,000.0k`.
 */
function compactLevel(magnitude: number): number {
  let level = -1;
  LADDER.forEach(([size], index) => {
    if (magnitude >= size) level = index;
  });
  while (level < LADDER.length - 1) {
    const scaled = level < 0 ? magnitude : magnitude / LADDER[level]![0];
    const digits = level < 0 ? valueDigits(magnitude) : 1;
    if (Number(scaled.toFixed(digits)) < 1000) break;
    level += 1;
  }
  return level;
}

function signed(value: number, digits: string, prefix: string, suffix: string): string {
  const sign = value < 0 && /[1-9]/.test(digits) ? '-' : '';
  return `${sign}${prefix}${digits}${suffix}`;
}

/** What a chart's numbers print with. */
type NumberOptions = Pick<ChartOptions, 'prefix' | 'suffix' | 'notation' | 'locale'>;

const intlFormats = new Map<string, Intl.NumberFormat>();

/** A cached `Intl.NumberFormat` for a normalized locale. */
function intlFormat(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let format = intlFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, options);
    intlFormats.set(key, format);
  }
  return format;
}

/**
 * A magnitude through `Intl`, signed like `signed`: the sign goes before the
 * prefix, and a value that rounds to zero has none (whatever digits the
 * locale writes).
 */
function intlSigned(
  value: number,
  formatter: Intl.NumberFormat,
  options: NumberOptions,
  magnitude = Math.abs(value),
): string {
  const digits = formatter.format(magnitude);
  const sign = value < 0 && digits !== formatter.format(0) ? '-' : '';
  return `${sign}${options.prefix ?? ''}${digits}${options.suffix ?? ''}`;
}

/**
 * A value as the tooltip, value label and table print it: compact values
 * keep one decimal (`$4.1k`, `$10.0k`), others up to two, or two significant
 * digits below 1 (`0.0012`).
 */
export function formatChartValue(value: number, options: NumberOptions = {}): string {
  const magnitude = Math.abs(value);
  const level = options.notation === 'compact' ? compactLevel(magnitude) : -1;
  const locale = normalizeLocale(options.locale);
  if (locale !== undefined) {
    // Compact as formatNumber's counts: up to one decimal, in the locale's own units.
    const formatter =
      level < 0
        ? intlFormat(locale, { maximumFractionDigits: valueDigits(magnitude) })
        : intlFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
    return intlSigned(value, formatter, options);
  }
  const unit = level < 0 ? null : LADDER[level]!;
  const digits = unit
    ? plain(magnitude / unit[0], 1, false) + unit[1]
    : plain(magnitude, valueDigits(magnitude), true);
  return signed(value, digits, options.prefix ?? '', options.suffix ?? '');
}

/**
 * The y-axis labels, compact ones sharing the unit of the largest (`$0k` …
 * `$10k`). They print up to two decimals, or as many as the step between
 * ticks needs (`0.001`, `0.002`, …).
 */
export function formatChartTicks(ticks: readonly number[], options: NumberOptions = {}): string[] {
  const largest = Math.max(0, ...ticks.map((tick) => Math.abs(tick)));
  const unit =
    options.notation === 'compact' ? (UNITS.find(([size]) => largest >= size) ?? null) : null;
  const step = ticks.length > 1 ? Math.abs(ticks[1]! - ticks[0]!) / (unit ? unit[0] : 1) : 0;
  const digits =
    step > 0 ? Math.min(MAX_DIGITS, Math.max(2, -exponentOf(niceNumber(step, true)))) : 2;
  const locale = normalizeLocale(options.locale);
  if (locale !== undefined) {
    // The locale's own compact form: it may not abbreviate thousands (German).
    const formatter = intlFormat(
      locale,
      unit
        ? { notation: 'compact', maximumFractionDigits: digits }
        : { maximumFractionDigits: digits },
    );
    return ticks.map((tick) => intlSigned(tick, formatter, options));
  }
  return ticks.map((tick) => {
    const magnitude = Math.abs(tick);
    const text = unit
      ? plain(magnitude / unit[0], digits, true) + unit[1]
      : plain(magnitude, digits, true);
    return signed(tick, text, options.prefix ?? '', options.suffix ?? '');
  });
}

/** The series color number, 1 to 6, for the series or slice at `index`. */
export const chartColor = (index: number): number => (index % CHART_COLORS) + 1;

/**
 * A percentage (40 is 40%) with one decimal: written out in full however
 * large (never `1e+32%`), or in `locale` through `Intl` (`40,0 %`).
 */
export function formatChartPercent(percent: number, locale?: string): string {
  const tag = normalizeLocale(locale);
  if (tag !== undefined) {
    return intlFormat(tag, {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(percent / 100);
  }
  const text = toDecimal(percent, 1);
  return `${/^-0\.0+$/.test(text) ? text.slice(1) : text}%`;
}

/** A slice's share of the total, with one decimal. */
const share = (value: number, total: number, locale?: string): string =>
  formatChartPercent(total > 0 ? (value / total) * 100 : 0, locale);

/** A viewBox size: `value` if it's a finite number above `padding`, else `fallback`. */
const sizeOf = (value: number | undefined, padding: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value > padding ? value : fallback;

type Format = NumberOptions;
type Strings = (key: keyof typeof CHART_STRINGS) => string;

/** The index `at` names: a whole index below `count`, or a category label. */
function indexOf(at: ChartAt | undefined, labels: readonly string[], count: number): number | null {
  if (typeof at === 'number') return Number.isInteger(at) && at >= 0 && at < count ? at : null;
  if (typeof at !== 'string') return null;
  const index = labels.indexOf(at);
  return index >= 0 && index < count ? index : null;
}

/** A range's first and last index, in order, or null when its start isn't on the axis. */
function rangeOf(
  start: ChartAt | undefined,
  end: ChartAt | undefined,
  labels: readonly string[],
  count: number,
): [number, number] | null {
  const from = indexOf(start, labels, count);
  if (from === null) return null;
  const to = end === undefined ? from : (indexOf(end, labels, count) ?? from);
  return from <= to ? [from, to] : [to, from];
}

/**
 * The change from the comparison value to the current one (#164): a signed
 * percentage with one decimal, `New` when the comparison is 0, and the
 * missing mark when either is missing or the change overflows. In `locale`
 * when given (D-067), keeping the explicit sign.
 */
export function chartChange(
  current: number | null,
  previous: number | null,
  strings: ChartStrings = {},
  locale?: string,
): string {
  const text = (key: keyof typeof CHART_STRINGS) => strings[key] ?? CHART_STRINGS[key];
  if (current === null || previous === null) return text('missing');
  const tag = normalizeLocale(locale);
  if (previous === 0) {
    if (current !== 0) return text('new');
    return tag === undefined ? '0.0%' : formatChartPercent(0, tag);
  }
  const percent = ((current - previous) / Math.abs(previous)) * 100;
  if (!Number.isFinite(percent)) return text('missing');
  if (tag !== undefined) {
    return intlFormat(tag, {
      style: 'percent',
      signDisplay: 'exceptZero',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(percent / 100);
  }
  const shown = formatChartPercent(percent).slice(0, -1);
  return `${percent > 0 && shown !== '0.0' ? '+' : ''}${shown}%`;
}

/** The pattern for a series' colour, when patterns are on: none for series 1. */
const patternOf = (series: number, on: boolean): number | undefined =>
  on && series > 1 ? series : undefined;

/**
 * Makes a chart's marks interactive (#170): each with a category gets its
 * value, pressed state and the select hint in its name; then exactly one
 * mark, the first pressed or else the first, is in the tab order.
 */
function interactive<T extends { pressed?: boolean; tabIndex?: 0 | -1 }>(
  items: T[],
  categoryOf: (item: T) => { value: string; index: number } | null,
  selected: readonly ChartAt[] | undefined,
  hint: string,
  apply: (item: T, value: string, hint: string) => void,
): void {
  // A number names an index and a string a label, as everywhere else on the axis.
  const labels = new Set((selected ?? []).filter((at) => typeof at === 'string'));
  const indexes = new Set((selected ?? []).filter((at) => typeof at === 'number'));
  for (const item of items) {
    const category = categoryOf(item);
    if (category === null) continue;
    item.pressed = labels.has(category.value) || indexes.has(category.index);
    apply(item, category.value, hint);
  }
  const stop = Math.max(
    0,
    items.findIndex((item) => item.pressed === true),
  );
  items.forEach((item, position) => {
    item.tabIndex = position === stop ? 0 : -1;
  });
}

/** The patterns a geometry uses, in order, for its `<defs>`; set only when there are some. */
function collectPatterns(geometry: ChartGeometry): void {
  const used = new Set<number>();
  for (const item of [...geometry.marks, ...geometry.areas, ...geometry.legend]) {
    if (item.pattern !== undefined) used.add(item.pattern);
  }
  if (used.size > 0) geometry.patterns = CHART_PATTERNS.filter((pattern) => used.has(pattern));
}

/**
 * The fewest category steps between two x-axis labels that keep them apart
 * (#188, D-087): the longest label's estimated width and a gap, over `pitch`
 * (the distance between two categories). 1 when every label fits.
 */
export function chartLabelSpacing(labels: readonly string[], pitch: number): number {
  // A loop, not a spread into Math.max: a long axis would overflow the call
  // stack. forEach skips a sparse array's holes, as an empty label would be.
  let longest = 0;
  labels.forEach((label) => {
    if (typeof label === 'string') longest = Math.max(longest, [...label].length);
  });
  if (longest === 0 || !(pitch > 0)) return 1;
  const needed = longest * CHART_LABEL_CHAR_WIDTH + CHART_LABEL_GAP;
  return Math.max(1, Math.ceil(needed / pitch));
}

/**
 * The x-axis labels a long axis keeps (#188, D-087): every `labelEvery`th from
 * the first when it's a whole number above 0, otherwise every one the width
 * fits, and always the last. A label closer to the last than the width
 * allows (or than `labelEvery`, if that's less) is dropped.
 */
function thinCategories(
  categories: ChartCategory[],
  pitch: number,
  labelEvery: unknown,
): ChartCategory[] {
  const last = categories.length - 1;
  if (last < 1 || labelEvery === 1) return categories;
  const spacing = chartLabelSpacing(
    categories.map((category) => category.label),
    pitch,
  );
  const every =
    typeof labelEvery === 'number' && Number.isInteger(labelEvery) && labelEvery > 0
      ? labelEvery
      : spacing;
  if (every === 1) return categories;
  // A label kept by choice is never dropped for being closer than the width wants.
  const apart = Math.min(spacing, every);
  return categories.filter(
    (_, index) => index === 0 || index === last || (index % every === 0 && last - index >= apart),
  );
}

/** Everything the chart draws for `series` as `options.type`. */
export function chartGeometry(series: unknown, options: ChartOptions = {}): ChartGeometry {
  const type: ChartType = CHART_TYPES.includes(options.type as ChartType)
    ? (options.type as ChartType)
    : 'bar';
  const format: Format = {
    prefix: options.prefix,
    suffix: options.suffix,
    notation: options.notation,
    locale: options.locale,
  };
  const text: Strings = (key) => options.strings?.[key] ?? CHART_STRINGS[key];
  const parsed = chartSeries(series, options.title ?? '');
  const all = parsed.filter((entry) => !entry.comparison);
  const previous =
    type === 'donut' || type === 'heatmap' ? undefined : parsed.find((entry) => entry.comparison);
  const given =
    options.labels && options.labels.length > 0
      ? options.labels
      : chartPointLabels(
          Array.isArray(series)
            ? series.filter((entry) => !(isRecord(entry) && entry.comparison === true))
            : series,
        );
  const labels = given.map(labelText);

  const dimension =
    typeof options.dimension === 'string' && options.dimension !== '' ? options.dimension : null;
  const hint = dimension === null ? '' : formatChartLabel(text('selectHint'), { dimension });
  const patterns = options.patterns === true;

  if (type === 'donut') {
    const donut = donutGeometry(all, labels, format);
    if (patterns) {
      for (const item of [...donut.marks, ...donut.legend]) {
        const pattern = patternOf(item.series, true);
        if (pattern !== undefined) item.pattern = pattern;
      }
      collectPatterns(donut);
    }
    if (dimension !== null && donut.marks.length > 0) {
      donut.dimension = dimension;
      interactive(
        donut.marks,
        (mark) =>
          (labels[mark.index] ?? '') === ''
            ? null
            : { value: labels[mark.index]!, index: mark.index },
        options.selected,
        hint,
        (mark, value, said) => {
          mark.category = value;
          mark.label = `${mark.label}. ${said}`;
        },
      );
    }
    return donut;
  }
  if (type === 'heatmap') return heatmapGeometry(all, labels, options, format, text);
  if (type === 'bar' && options.orientation === 'horizontal') {
    const ranked = rowsGeometry(all, previous, labels, options, format, text);
    if (dimension !== null && ranked.rows && ranked.rows.length > 0) {
      ranked.dimension = dimension;
      interactive(
        ranked.rows,
        // The Other row isn't one value, so it never filters.
        (row) => (row.other || row.title === '' ? null : { value: row.title, index: row.index }),
        options.selected,
        hint,
        (row, value, said) => {
          row.category = value;
          row.label = `${row.label}. ${said}`;
        },
      );
    }
    return ranked;
  }

  const count = Math.max(
    labels.length,
    ...all.slice(0, type === 'bar' ? 1 : all.length).map((entry) => entry.data.length),
    previous ? previous.data.length : 0,
    0,
  );
  const label = (index: number) => labels[index] ?? '';
  const annotations = (options.annotations ?? [])
    .map((annotation, order) => ({
      annotation,
      order,
      range: rangeOf(annotation.at, annotation.end, labels, count),
    }))
    .filter(
      (entry): entry is typeof entry & { range: [number, number] } =>
        entry.range !== null && typeof entry.annotation.title === 'string',
    )
    .sort((a, b) => a.range[0] - b.range[0] || a.order - b.order);
  const anomalies = (options.anomalies ?? [])
    .map((anomaly, order) => ({
      anomaly,
      order,
      range: rangeOf(anomaly.at, anomaly.end, labels, count),
    }))
    .filter((entry): entry is typeof entry & { range: [number, number] } => entry.range !== null)
    .sort((a, b) => a.range[0] - b.range[0] || a.order - b.order);
  const gaps = (options.gaps ?? [])
    .map((gap) => rangeOf(gap.start, gap.end, labels, count))
    .filter((range): range is [number, number] => range !== null);
  const missing = new Set(gaps.flatMap(([from, to]) => indexes(from, to)));
  // A data gap breaks the line: nothing is drawn inside it.
  const drawn = (type === 'bar' ? all.slice(0, 1) : all).map((entry) =>
    missing.size
      ? { ...entry, data: entry.data.map((value, index) => (missing.has(index) ? null : value)) }
      : entry,
  );
  // The usual range needs both ends, and only the categories on the axis count.
  const hasExpected = Array.isArray(options.expected?.low) && Array.isArray(options.expected?.high);
  const expectedLow = hasExpected ? options.expected!.low!.slice(0, count).map(toNumber) : [];
  const expectedHigh = hasExpected ? options.expected!.high!.slice(0, count).map(toNumber) : [];
  const processingAt = indexOf(options.processing, labels, count);
  // A threshold and a band are vertical bars' (#169).
  const thresholdAt = type === 'bar' ? indexOf(options.threshold?.at, labels, count) : null;
  const threshold = thresholdAt === null ? null : options.threshold!;
  const bandRange =
    type === 'bar' && options.band
      ? rangeOf(options.band.start, options.band.end, labels, count)
      : null;
  const thresholdRow =
    threshold && typeof threshold.label === 'string' && threshold.label !== '' ? THRESHOLD_ROW : 0;

  // Interactive bars get a target-wide slot each (D-069): their centers are
  // at least 24 apart, the target-size spacing, however many there are.
  const width = Math.max(
    sizeOf(options.width, PAD_LEFT + PAD_RIGHT, CHART_WIDTH),
    dimension !== null && type === 'bar'
      ? PAD_LEFT + PAD_RIGHT + count * CHART_CLUSTER_DISTANCE
      : 0,
  );
  // Unusual days get their own row above the annotations, so the two never collide.
  const markerRow =
    (annotations.length > 0 ? MARKER_ROW : 0) + (anomalies.length > 0 ? MARKER_ROW : 0);
  const height = sizeOf(
    options.height,
    PAD_TOP + PAD_BOTTOM + markerRow + thresholdRow,
    CHART_HEIGHT,
  );
  const values = [
    ...drawn.flatMap((entry) => entry.data.filter((v): v is number => v !== null)),
    ...(previous?.data.filter((v): v is number => v !== null) ?? []),
    // Only categories with both bounds, the ones the band draws.
    ...expectedLow.flatMap((lowValue, index) => {
      const highValue = expectedHigh[index] ?? null;
      return lowValue !== null && highValue !== null ? [lowValue, highValue] : [];
    }),
  ];
  // A loop, not a spread: a long series would pass the engine's argument limit.
  let lowest = 0;
  let highest = 0;
  for (const value of values) {
    if (value < lowest) lowest = value;
    if (value > highest) highest = value;
  }
  const ticks = chartTicks(lowest, highest);
  const tickLabels = formatChartTicks(ticks, format);
  const low = ticks[0]!;
  const high = ticks[ticks.length - 1]!;
  const left = PAD_LEFT;
  const right = width - PAD_RIGHT;
  const top = PAD_TOP + markerRow + thresholdRow;
  const bottom = height - PAD_BOTTOM;
  const toY = (value: number): number =>
    top + ((high - axisValue(value)) / (high - low)) * (bottom - top);
  const zero = toY(0);
  const plotWidth = right - left;

  const geometry: ChartGeometry = {
    type,
    width,
    height,
    left: fixed(left),
    right: fixed(right),
    tickX: fixed(left - 8),
    labelY: fixed(height - 6),
    ticks: ticks.map((tick, index) => ({
      y: fixed(toY(tick)),
      textY: fixed(toY(tick) + 4),
      label: tickLabels[index]!,
    })),
    categories: [],
    legend:
      drawn.length > 1 || previous
        ? [
            ...drawn.map((entry, index) => ({
              name: entry.name,
              series: chartColor(index),
              value: null,
            })),
            ...(previous
              ? [{ name: previous.name, series: 0, value: null, comparison: true as const }]
              : []),
          ]
        : [],
    marks: [],
    lines: [],
    areas: [],
    points: [],
    value: null,
    table: chartTable(drawn, previous, labels, count, format, text, {
      annotations: annotations.map((entry) => entry.range[0]),
      unusual: anomalies.map((entry) => entry.range),
    }),
  };
  if (previous) geometry.comparison = { name: previous.name };
  const directLabels = options.directLabels === true;
  if (directLabels && type === 'bar') geometry.directLabels = [];
  /** Keys the legend's filled series with their patterns and lists the patterns used. */
  const finish = () => {
    if (!patterns) return;
    if (type !== 'line') {
      for (const item of geometry.legend) {
        if (item.comparison || item.band || item.pattern !== undefined) continue;
        const pattern = patternOf(item.series, true);
        if (pattern !== undefined) item.pattern = pattern;
      }
    }
    collectPatterns(geometry);
  };

  /** A category's tooltip as rows, its title and its accessible name, with the comparison. */
  const tooltip = (index: number, parts: ChartTooltipRow[]) => {
    const prior = previous?.data[index] ?? null;
    const own = previous?.labels;
    const rows: ChartTooltipRow[] = parts.map((row) =>
      own && drawn.length === 1 ? { ...row, name: label(index) } : row,
    );
    rows.push({
      name: own?.[index] ?? previous!.name,
      value: prior === null ? text('missing') : formatChartValue(prior, format),
      comparison: true,
    });
    rows.push({
      name: text('change'),
      value: chartChange(drawn[0]?.data[index] ?? null, prior, options.strings, options.locale),
      change: true,
    });
    const title = own
      ? formatChartLabel(text('position'), { position: index + 1, count })
      : label(index);
    const said = rows.map((row) => `${row.name} ${row.value}`);
    return { rows, title, body: said.join(' · '), label: `${title}: ${said.join(', ')}` };
  };

  /**
   * The layers on top of the series (#165): annotation ranges and markers,
   * data gaps, the processing band and tails, the usual range and unusual
   * days. `center` is a category's x; `start` and `end` its edges.
   */
  const overlays = (at: {
    center: (index: number) => number;
    start: (index: number) => number;
    end: (index: number) => number;
    tails?: ChartPath[];
  }) => {
    const band = (from: number, to: number): ChartBand => ({
      x: fixed(from),
      y: fixed(top),
      width: fixed(Math.max(0, to - from)),
      height: fixed(bottom - top),
    });
    const anomalyY = PAD_TOP + MARKER_ROW / 2;
    const markerY = PAD_TOP + (anomalies.length > 0 ? MARKER_ROW : 0) + MARKER_ROW / 2;
    const dateOf = ([from, to]: [number, number]) =>
      from === to ? label(from) : `${label(from)} – ${label(to)}`;

    if (annotations.length > 0) {
      const layer: ChartAnnotations = { markers: [], lines: [], ranges: [] };
      const groups: { xs: number[]; entries: typeof annotations }[] = [];
      annotations.forEach((entry) => {
        const [from, to] = entry.range;
        const x = at.center(from);
        layer.lines.push({ x: fixed(x), top: fixed(top), bottom: fixed(bottom) });
        if (to > from) {
          layer.ranges.push(
            type === 'bar' ? band(at.start(from), at.end(to)) : band(x, at.center(to)),
          );
        }
        // Measured from where the group's badge is drawn: the middle of its markers.
        const group = groups[groups.length - 1];
        const drawnAt = group ? group.xs.reduce((sum, each) => sum + each, 0) / group.xs.length : 0;
        if (group && x - drawnAt < CHART_CLUSTER_DISTANCE) {
          group.xs.push(x);
          group.entries.push(entry);
        } else {
          groups.push({ xs: [x], entries: [entry] });
        }
      });
      for (const group of groups) {
        const cx = group.xs.reduce((sum, x) => sum + x, 0) / group.xs.length;
        const cluster = group.entries.length > 1;
        const titles = group.entries.map((entry) => entry.annotation.title);
        const only = group.entries[0]!;
        // Numbered in date order, the same numbers as the table's column.
        const number = annotations.indexOf(only) + 1;
        // The tooltip's title, in the name too: the tooltip is hidden from
        // assistive technology. Categories without labels go by number.
        const span: [number, number] = cluster
          ? [group.entries[0]!.range[0], Math.max(...group.entries.map((entry) => entry.range[1]))]
          : only.range;
        const date = dateOf(span);
        const said = (index: number) => label(index) || String(index + 1);
        const spoken = span[0] === span[1] ? said(span[0]) : `${said(span[0])} – ${said(span[1])}`;
        layer.markers.push({
          ids: group.entries.map((entry) =>
            entry.annotation.id === undefined ? String(entry.order) : String(entry.annotation.id),
          ),
          text: String(cluster ? group.entries.length : number),
          cluster,
          kind: cluster ? null : (only.annotation.kind ?? null),
          cx: fixed(cx),
          cy: fixed(markerY),
          title: date,
          body: titles.join('; '),
          label: cluster
            ? formatChartLabel(text('annotations'), {
                count: group.entries.length,
                date: spoken,
                title: titles.join('; '),
              })
            : formatChartLabel(text('annotation'), {
                number,
                date: spoken,
                title: only.annotation.title,
              }),
          anchorX: fixed(cx),
          anchorY: fixed(markerY - MARKER_RADIUS),
        });
      }
      geometry.annotations = layer;
    }

    if (gaps.length > 0) {
      // The band runs from the last point before the gap to the first after it.
      geometry.gaps = gaps.map(([from, to]) =>
        type === 'bar'
          ? band(at.start(from), at.end(to))
          : band(from > 0 ? at.center(from - 1) : left, to < count - 1 ? at.center(to + 1) : right),
      );
    }

    if (processingAt !== null) {
      geometry.processing = {
        band: band(at.start(processingAt), right),
        tails: at.tails ?? [],
      };
    }

    if (expectedLow.length > 0 && expectedHigh.length > 0) {
      const runs: number[][] = [];
      let run: number[] = [];
      for (let index = 0; index < count; index += 1) {
        const lowValue = expectedLow[index] ?? null;
        const highValue = expectedHigh[index] ?? null;
        if (lowValue === null || highValue === null) {
          if (run.length) runs.push(run);
          run = [];
          continue;
        }
        run.push(index);
      }
      if (run.length) runs.push(run);
      const d = runs
        .map((indexes) => {
          // A lone category has no width between points: shade its slot.
          if (indexes.length === 1) {
            const index = indexes[0]!;
            const upperY = fixed(toY(Math.max(expectedLow[index]!, expectedHigh[index]!)));
            const lowerY = fixed(toY(Math.min(expectedLow[index]!, expectedHigh[index]!)));
            return `M${fixed(at.start(index))},${upperY} L${fixed(at.end(index))},${upperY} L${fixed(at.end(index))},${lowerY} L${fixed(at.start(index))},${lowerY} Z`;
          }
          const upper = indexes.map(
            (index, i) =>
              `${i === 0 ? 'M' : 'L'}${fixed(at.center(index))},${fixed(toY(Math.max(expectedLow[index]!, expectedHigh[index]!)))}`,
          );
          const lower = [...indexes]
            .reverse()
            .map(
              (index) =>
                `L${fixed(at.center(index))},${fixed(toY(Math.min(expectedLow[index]!, expectedHigh[index]!)))}`,
            );
          return `${[...upper, ...lower].join(' ')} Z`;
        })
        .join(' ');
      if (d !== '') geometry.expected = d;
    }

    if (anomalies.length > 0) {
      const series = drawn[0]?.data ?? [];
      geometry.anomalies = anomalies.map(({ anomaly, order, range }) => {
        const [from, to] = range;
        const cx = (at.center(from) + at.center(to)) / 2;
        const shownAt = anomalyPeak(series, expectedLow, expectedHigh, from, to);
        const value = series[shownAt] ?? null;
        const lowValue = expectedLow[shownAt] ?? null;
        const highValue = expectedHigh[shownAt] ?? null;
        const shown = value === null ? text('missing') : formatChartValue(value, format);
        const said =
          (typeof anomaly.label === 'string' ? anomaly.label : undefined) ??
          (lowValue !== null && highValue !== null
            ? formatChartLabel(text('anomalyRange'), {
                value: shown,
                date: dateOf(range),
                low: formatChartValue(Math.min(lowValue, highValue), format),
                high: formatChartValue(Math.max(lowValue, highValue), format),
              })
            : formatChartLabel(text('anomaly'), { value: shown, date: dateOf(range) }));
        const id = anomaly.id === undefined ? String(order) : String(anomaly.id);
        return {
          id,
          ids: [id],
          cluster: false,
          index: from,
          cx: fixed(cx),
          cy: fixed(anomalyY),
          rings: indexes(from, to)
            .filter((index) => (series[index] ?? null) !== null)
            .map((index) => ({ cx: fixed(at.center(index)), cy: fixed(toY(series[index]!)) })),
          title: text('unusual'),
          body: said,
          label: said,
          anchorX: fixed(cx),
          anchorY: fixed(anomalyY - MARKER_RADIUS),
        };
      });
      // Diamonds at the same place would hide each other: move each one at
      // least a hit target's width past the one before it.
      const natural = geometry.anomalies.map((anomaly) => Number(anomaly.cx));
      const placed = [...geometry.anomalies].sort((a, b) => Number(a.cx) - Number(b.cx));
      for (let i = 1; i < placed.length; i += 1) {
        const before = Number(placed[i - 1]!.cx);
        if (Number(placed[i]!.cx) - before < CHART_CLUSTER_DISTANCE) {
          placed[i]!.cx = fixed(before + CHART_CLUSTER_DISTANCE);
          placed[i]!.anchorX = placed[i]!.cx;
        }
      }
      // Pushed past the plot's end: walk back from it, keeping the spacing.
      const last = placed.length - 1;
      if (last >= 0 && Number(placed[last]!.cx) > right) {
        for (let i = last; i >= 0; i -= 1) {
          const limit = i === last ? right : Number(placed[i + 1]!.cx) - CHART_CLUSTER_DISTANCE;
          if (Number(placed[i]!.cx) <= limit) break;
          placed[i]!.cx = fixed(limit);
          placed[i]!.anchorX = placed[i]!.cx;
        }
      }
      // Too many to fit apart, even walked back: cluster them as annotations do.
      if (last >= 0 && Number(placed[0]!.cx) < left) {
        geometry.anomalies = clusterAnomalies(geometry.anomalies, natural);
      }
    }
  };

  /**
   * The labeled value's baseline: above its point, or below it when a marker
   * row sits above the plot and the label would rise into it.
   */
  const labelY = (above: number, below: number): number =>
    markerRow + thresholdRow > 0 && above < top + 4 ? below : above;

  const first = drawn[0];
  let peak: { index: number; value: number } | null = null;
  first?.data.forEach((value, index) => {
    if (index < count && value !== null && (peak === null || value > peak.value)) {
      peak = { index, value };
    }
  });

  if (type === 'bar') {
    const slot = count > 0 ? plotWidth / count : plotWidth;
    /** A bar's series: 2 from the threshold on (#169), else 1. */
    // Recolored only when the legend can say what the color means.
    const recolor = typeof threshold?.above === 'string' && threshold.above !== '';
    const barSeries = (index: number): number =>
      recolor && index >= thresholdAt! ? chartColor(1) : chartColor(0);
    /** The legend's name for a bar's side of the threshold, if the app gave one. */
    const side = (index: number): string | undefined =>
      thresholdAt === null ? undefined : index >= thresholdAt ? threshold!.above : threshold!.below;
    const named = (said: string, index: number): string => {
      const name = side(index);
      return typeof name === 'string' && name !== '' ? `${said}, ${name}` : said;
    };
    for (let index = 0; index < count; index += 1) {
      const center = left + index * slot + slot / 2;
      geometry.categories.push({ x: fixed(center), label: label(index) });
      const value = first?.data[index] ?? null;
      const prior = previous?.data[index] ?? null;
      if (value === null && prior !== null) {
        // Only the comparison: a transparent target over its outline.
        const outlineY = toY(prior);
        const mark: ChartMark = {
          index,
          series: barSeries(index),
          shape: 'rect',
          d: '',
          x: fixed(left + index * slot + slot * BAR_OFFSET),
          y: fixed(Math.min(outlineY, zero)),
          width: fixed(slot * BAR_WIDTH),
          height: fixed(Math.abs(zero - outlineY)),
          title: label(index),
          body: '',
          label: '',
          anchorX: fixed(center),
          anchorY: fixed(Math.min(outlineY, zero)),
          empty: true,
        };
        Object.assign(
          mark,
          tooltip(index, [
            { name: first?.name ?? '', value: text('missing'), series: barSeries(index) },
          ]),
        );
        mark.label = named(mark.label, index);
        geometry.marks.push(mark);
        continue;
      }
      if (value === null) continue;
      const x = left + index * slot + slot * BAR_OFFSET;
      const barWidth = slot * BAR_WIDTH;
      const y = toY(value);
      const radius = Math.min(BAR_RADIUS, barWidth / 2, Math.abs(zero - y));
      const toward = y <= zero ? radius : -radius;
      const d =
        `M${fixed(x)},${fixed(zero)} V${fixed(y + toward)} Q${fixed(x)},${fixed(y)} ${fixed(x + radius)},${fixed(y)}` +
        ` H${fixed(x + barWidth - radius)} Q${fixed(x + barWidth)},${fixed(y)} ${fixed(x + barWidth)},${fixed(y + toward)}` +
        ` V${fixed(zero)} Z`;
      const body = formatChartValue(value, format);
      const mark: ChartMark = {
        index,
        series: barSeries(index),
        shape: 'path',
        d,
        x: fixed(x),
        y: fixed(Math.min(y, zero)),
        width: fixed(barWidth),
        height: fixed(Math.abs(zero - y)),
        title: label(index),
        body,
        label: named(`${label(index)}: ${body}`, index),
        anchorX: fixed(center),
        anchorY: fixed(Math.min(y, zero)),
      };
      const pattern = patternOf(mark.series, patterns);
      if (pattern !== undefined) mark.pattern = pattern;
      if (previous) {
        Object.assign(
          mark,
          tooltip(index, [{ name: first?.name ?? '', value: body, series: barSeries(index) }]),
        );
        mark.label = named(mark.label, index);
      }
      if (directLabels) {
        geometry.directLabels!.push({
          series: mark.series,
          x: fixed(center),
          y: fixed(
            value < 0
              ? Math.min(Math.max(y, zero) + 14, bottom - 2)
              : labelY(Math.min(y, zero) - 6, Math.min(y, zero) + 14),
          ),
          text: body,
          anchor: 'middle',
        });
      }
      geometry.marks.push(mark);
    }
    if (threshold !== null) {
      const x = left + thresholdAt! * slot;
      geometry.threshold = {
        x: fixed(x),
        top: fixed(top - thresholdRow),
        bottom: fixed(bottom),
        label: typeof threshold.label === 'string' ? threshold.label : '',
        labelY: fixed(top - 4),
      };
      // The legend names the two sides instead of the one series.
      const sides: ChartLegendItem[] = [];
      if (typeof threshold.below === 'string' && threshold.below !== '') {
        sides.push({ name: threshold.below, series: chartColor(0), value: null });
      }
      if (typeof threshold.above === 'string' && threshold.above !== '') {
        const above: ChartLegendItem = {
          name: threshold.above,
          series: chartColor(1),
          value: null,
        };
        const pattern = patternOf(chartColor(1), patterns);
        if (pattern !== undefined) above.pattern = pattern;
        sides.push(above);
      }
      if (sides.length > 0) {
        geometry.legend = [...sides, ...geometry.legend.filter((item) => item.comparison)];
      }
    }
    if (bandRange !== null) {
      const [from, to] = bandRange;
      const bandLabel = typeof options.band!.label === 'string' ? options.band!.label : '';
      geometry.band = {
        x: fixed(left + from * slot),
        y: fixed(top),
        width: fixed((to - from + 1) * slot),
        height: fixed(bottom - top),
        label: bandLabel,
      };
      if (bandLabel !== '') {
        geometry.legend.push({ name: bandLabel, series: 0, value: null, band: true });
      }
    }
    if (dimension !== null && geometry.marks.length > 0) {
      geometry.dimension = dimension;
      interactive(
        geometry.marks,
        // A bar with no category label isn't a value to filter by.
        (mark) =>
          label(mark.index) === '' ? null : { value: label(mark.index), index: mark.index },
        options.selected,
        hint,
        (mark, value, said) => {
          mark.category = value;
          mark.label = `${mark.label}. ${said}`;
        },
      );
    }
    if (previous) {
      geometry.comparison!.bars = [];
      for (let index = 0; index < count; index += 1) {
        const value = previous.data[index] ?? null;
        if (value === null) continue;
        const y = toY(value);
        geometry.comparison!.bars.push({
          index,
          x: fixed(left + index * slot + slot * BAR_OFFSET),
          y: fixed(Math.min(y, zero)),
          width: fixed(slot * BAR_WIDTH),
          height: fixed(Math.abs(zero - y)),
        });
      }
    }
    overlays({
      center: (index) => left + index * slot + slot / 2,
      start: (index) => left + index * slot,
      end: (index) => left + (index + 1) * slot,
    });
    if (peak !== null && !directLabels) {
      const { index, value } = peak as { index: number; value: number };
      geometry.value = {
        x: fixed(left + index * slot + slot / 2),
        y: fixed(labelY(Math.min(toY(value), zero) - 8, Math.min(toY(value), zero) + 16)),
        text: formatChartValue(value, format),
      };
    }
    geometry.categories = thinCategories(geometry.categories, slot, options.labelEvery);
    finish();
    return geometry;
  }

  const step = count > 1 ? plotWidth / (count - 1) : 0;
  const xOf = (index: number): number => (count > 1 ? left + index * step : left + plotWidth / 2);
  for (let index = 0; index < count; index += 1) {
    geometry.categories.push({ x: fixed(xOf(index)), label: label(index) });
  }
  geometry.categories = thinCategories(geometry.categories, step, options.labelEvery);

  /** The unbroken runs of a series' points from `from` to `to`. */
  const runsOf = (data: (number | null)[], from: number, to: number) => {
    const runs: { x: number; y: number }[][] = [];
    let run: { x: number; y: number }[] = [];
    for (let index = from; index <= to; index += 1) {
      const value = data[index] ?? null;
      if (value === null) {
        if (run.length) runs.push(run);
        run = [];
        continue;
      }
      run.push({ x: xOf(index), y: toY(value) });
    }
    if (run.length) runs.push(run);
    return runs;
  };
  const segment = (points: { x: number; y: number }[]) =>
    points
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${fixed(point.x)},${fixed(point.y)}`)
      .join(' ');
  // Still-processing data draws as a dotted tail from the last complete point.
  const solidTo = processingAt === null ? count - 1 : processingAt - 1;
  const tails: ChartPath[] = [];

  drawn.forEach((entry, seriesIndex) => {
    const runs = runsOf(entry.data, 0, solidTo);
    if (processingAt !== null) {
      const tail = runsOf(entry.data, Math.max(0, processingAt - 1), count - 1)
        .filter((points) => points.length > 1 || processingAt === 0)
        .map(segment)
        .join(' ');
      if (tail !== '') tails.push({ series: chartColor(seriesIndex), d: tail });
    }
    const line = runs.map(segment).join(' ');
    if (line === '') return;
    geometry.lines.push({ series: chartColor(seriesIndex), d: line });
    if (type === 'area') {
      const pattern = patternOf(chartColor(seriesIndex), patterns);
      geometry.areas.push({
        series: chartColor(seriesIndex),
        ...(pattern !== undefined ? { pattern } : {}),
        d: runs
          .map(
            (points) =>
              `${segment(points)} L${fixed(points[points.length - 1]!.x)},${fixed(zero)} L${fixed(points[0]!.x)},${fixed(zero)} Z`,
          )
          .join(' '),
      });
    }
  });

  if (previous) {
    const line = runsOf(previous.data, 0, count - 1)
      .map(segment)
      .join(' ');
    if (line !== '') geometry.comparison!.line = line;
  }

  const many = drawn.length > 1;
  for (let index = 0; index < count; index += 1) {
    const x = xOf(index);
    const dots: ChartPoint['dots'] = [];
    const parts: string[] = [];
    const rows: ChartTooltipRow[] = [];
    let anchor = bottom;
    drawn.forEach((entry, seriesIndex) => {
      const value = entry.data[index] ?? null;
      if (value === null) return;
      const y = toY(value);
      anchor = Math.min(anchor, y);
      dots.push({ series: chartColor(seriesIndex), cx: fixed(x), cy: fixed(y) });
      const shown = formatChartValue(value, format);
      parts.push(many ? `${entry.name} ${shown}` : shown);
      rows.push({ name: entry.name, value: shown, series: chartColor(seriesIndex) });
    });
    const prior = previous?.data[index] ?? null;
    if (prior !== null) {
      const y = toY(prior);
      anchor = Math.min(anchor, y);
      dots.push({ series: 0, cx: fixed(x), cy: fixed(y), comparison: true });
    }
    if (dots.length === 0) continue;
    geometry.points.push({ index, x: fixed(x), top: fixed(top), bottom: fixed(bottom), dots });
    const start = count > 1 ? Math.max(left, x - step / 2) : left;
    const end = count > 1 ? Math.min(right, x + step / 2) : right;
    const mark: ChartMark = {
      index,
      series: chartColor(0),
      shape: 'rect',
      d: '',
      x: fixed(start),
      y: fixed(top),
      width: fixed(end - start),
      height: fixed(bottom - top),
      title: label(index),
      body: parts.join(' · '),
      label: `${label(index)}: ${parts.join(', ')}`,
      anchorX: fixed(x),
      anchorY: fixed(anchor),
    };
    if (previous) Object.assign(mark, tooltip(index, rows));
    geometry.marks.push(mark);
  }

  overlays({
    center: xOf,
    start: (index) => (count > 1 ? Math.max(left, xOf(index) - step / 2) : left),
    end: (index) => (count > 1 ? Math.min(right, xOf(index) + step / 2) : right),
    tails,
  });

  if (directLabels) {
    // Each series' last point, its name when there's more than one.
    const placed: ChartDirectLabel[] = [];
    drawn.forEach((entry, seriesIndex) => {
      let last = -1;
      for (let index = Math.min(count, entry.data.length) - 1; index >= 0; index -= 1) {
        if ((entry.data[index] ?? null) !== null) {
          last = index;
          break;
        }
      }
      if (last < 0) return;
      const value = entry.data[last]!;
      const shown = formatChartValue(value, format);
      const x = xOf(last);
      placed.push({
        series: chartColor(seriesIndex),
        x: fixed(x),
        y: fixed(labelY(toY(value) - 8, toY(value) + 16)),
        text: many && entry.name !== '' ? `${entry.name} ${shown}` : shown,
        anchor:
          count > 1 && last === count - 1 ? 'end' : count > 1 && last === 0 ? 'start' : 'middle',
      });
    });
    // Labels close in x are moved apart, top to bottom: each goes below every
    // nearby label already placed, whichever group that label started in.
    const near = (a: ChartDirectLabel, b: ChartDirectLabel) =>
      Math.abs(Number(a.x) - Number(b.x)) < DIRECT_LABEL_NEAR;
    const order = [...placed].sort((a, b) => Number(a.y) - Number(b.y));
    const ys = new Map<ChartDirectLabel, number>();
    for (const label of order) {
      let y = Number(label.y);
      const above = order
        .filter((other) => ys.has(other) && near(other, label))
        .map((other) => ys.get(other)!)
        .sort((a, b) => a - b);
      for (const other of above) {
        if (Math.abs(y - other) < DIRECT_LABEL_GAP) y = other + DIRECT_LABEL_GAP;
      }
      ys.set(label, y);
    }
    // Then each cluster (labels linked by nearness) moves up if it would leave
    // the plot; one too tall for the chart is spread over the room there is,
    // so no label ever leaves the viewBox.
    const floor = bottom - 2;
    const seen = new Set<ChartDirectLabel>();
    for (const start of order) {
      if (seen.has(start)) continue;
      const cluster = [start];
      seen.add(start);
      for (let i = 0; i < cluster.length; i += 1) {
        for (const other of order) {
          if (!seen.has(other) && near(other, cluster[i]!)) {
            seen.add(other);
            cluster.push(other);
          }
        }
      }
      cluster.sort((a, b) => ys.get(a)! - ys.get(b)!);
      const first = ys.get(cluster[0]!)!;
      const last = ys.get(cluster[cluster.length - 1]!)!;
      const over = last - floor;
      if (over <= 0) continue;
      // Stay under the plot's top if the cluster fits there, else use the
      // room above it too; only a cluster taller than that is compressed.
      const preferred = Math.max(DIRECT_LABEL_CEILING, Math.min(first, top + 10));
      const ceiling = last - first <= floor - preferred ? preferred : DIRECT_LABEL_CEILING;
      if (last - first <= floor - ceiling) {
        const lift = Math.min(over, Math.max(0, first - ceiling));
        cluster.forEach((label) => ys.set(label, ys.get(label)! - lift));
      } else {
        const step = cluster.length > 1 ? (floor - ceiling) / (cluster.length - 1) : 0;
        cluster.forEach((label, i) => ys.set(label, ceiling + step * i));
      }
    }
    placed.forEach((label) => {
      label.y = fixed(ys.get(label)!);
    });
    geometry.directLabels = placed;
  } else if (peak !== null) {
    const { index, value } = peak as { index: number; value: number };
    geometry.value = {
      x: fixed(xOf(index)),
      y: fixed(labelY(toY(value) - 10, toY(value) + 18)),
      text: formatChartValue(value, format),
    };
  }
  finish();
  return geometry;
}

/**
 * Unusual-day markers too many to draw a hit target apart (CHART-8): grouped
 * like annotation markers, each joining the group before it while it sits
 * less than a target's width past that group's middle. A group is one marker
 * at its middle that carries every id, rings and name.
 */
function clusterAnomalies(anomalies: ChartAnomaly[], natural: number[]): ChartAnomaly[] {
  const order = anomalies
    .map((anomaly, position) => ({ anomaly, x: natural[position]! }))
    .sort((a, b) => a.x - b.x || a.anomaly.index - b.anomaly.index);
  const groups: { xs: number[]; members: ChartAnomaly[] }[] = [];
  for (const { anomaly, x } of order) {
    const group = groups[groups.length - 1];
    const drawnAt = group ? group.xs.reduce((sum, each) => sum + each, 0) / group.xs.length : 0;
    if (group && x - drawnAt < CHART_CLUSTER_DISTANCE) {
      group.xs.push(x);
      group.members.push(anomaly);
    } else {
      groups.push({ xs: [x], members: [anomaly] });
    }
  }
  return groups.map(({ xs, members }) => {
    const first = members[0]!;
    if (members.length === 1) {
      const cx = fixed(xs[0]!);
      return { ...first, cx, anchorX: cx };
    }
    const cx = fixed(xs.reduce((sum, x) => sum + x, 0) / xs.length);
    // Each day's own sentence, once: two markers on one day say the same thing.
    const said = [...new Set(members.map((member) => member.label))].join(' ');
    return {
      ...first,
      ids: members.flatMap((member) => member.ids),
      cluster: true,
      cx,
      // Two days on the same point ring it once.
      rings: [
        ...new Map(
          members.flatMap((member) => member.rings).map((ring) => [`${ring.cx},${ring.cy}`, ring]),
        ).values(),
      ],
      body: said,
      label: said,
      anchorX: cx,
    };
  });
}

/**
 * The index an unusual run reports (CHART-6): the value furthest outside its
 * own usual range, or, with no range in the run, the largest absolute value.
 * Ties keep the first; a run of one is its own index.
 */
function anomalyPeak(
  series: readonly (number | null)[],
  low: readonly (number | null)[],
  high: readonly (number | null)[],
  from: number,
  to: number,
): number {
  if (to <= from) return from;
  const banded = (index: number) => (low[index] ?? null) !== null && (high[index] ?? null) !== null;
  const scored: number[] = [];
  for (let index = from; index <= to; index += 1) {
    if ((series[index] ?? null) !== null) scored.push(index);
  }
  const withBand = scored.filter(banded);
  const pool = withBand.length > 0 ? withBand : scored;
  const score = (index: number): number => {
    const value = series[index]!;
    if (!banded(index)) return Math.abs(value);
    const a = low[index]!;
    const b = high[index]!;
    return Math.max(Math.min(a, b) - value, value - Math.max(a, b), 0);
  };
  let best = pool[0] ?? from;
  for (const index of pool) if (score(index) > score(best)) best = index;
  return best;
}

/** The whole numbers from `from` to `to`. */
const indexes = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/**
 * The data table: a row per category and a column per series; with a
 * comparison, its column and a change column; then the annotation numbers
 * and the unusual mark when the chart has them.
 */
function chartTable(
  drawn: ChartSeries[],
  previous: ChartSeries | undefined,
  labels: readonly string[],
  count: number,
  format: Format,
  text: Strings,
  extra: { annotations?: number[]; unusual?: [number, number][] } = {},
): ChartTable {
  const annotations = extra.annotations ?? [];
  const unusual = extra.unusual ?? [];
  const columns = ['', ...drawn.map((entry) => entry.name)];
  const priorDates = previous?.labels;
  if (previous) {
    if (priorDates) columns.push(text('comparisonDate'));
    columns.push(previous.name, text('change'));
  }
  if (annotations.length) columns.push(text('annotationsColumn'));
  if (unusual.length) columns.push(text('unusual'));
  const cell = (value: number | null) => (value === null ? '' : formatChartValue(value, format));
  return {
    columns,
    rows: Array.from({ length: count }, (_, index) => {
      const cells = drawn.map((entry) => cell(entry.data[index] ?? null));
      if (previous) {
        const prior = previous.data[index] ?? null;
        if (priorDates) cells.push(priorDates[index] ?? '');
        cells.push(
          cell(prior),
          chartChange(
            drawn[0]?.data[index] ?? null,
            prior,
            { new: text('new'), missing: text('missing') },
            format.locale,
          ),
        );
      }
      if (annotations.length) {
        cells.push(
          annotations
            .map((at, number) => (at === index ? String(number + 1) : ''))
            .filter(Boolean)
            .join(', '),
        );
      }
      if (unusual.length) {
        cells.push(
          unusual.some(([from, to]) => index >= from && index <= to) ? text('unusual') : '',
        );
      }
      return { label: labels[index] ?? '', cells };
    }),
  };
}

/**
 * Horizontal bars (#166): a row per category, the bar's length a share of the
 * longest (comparison included), a direct label at its end, and an Other row
 * last. Rows mirror in RTL, so the geometry is percentages, not coordinates.
 */
function rowsGeometry(
  all: ChartSeries[],
  previous: ChartSeries | undefined,
  labels: string[],
  options: ChartOptions,
  format: Format,
  text: Strings,
): ChartGeometry {
  const entry = all[0] ?? { name: '', data: [] };
  const count = Math.max(labels.length, entry.data.length, previous?.data.length ?? 0);
  // Kept within the axis limit, so a sum of huge values never prints Infinity.
  const sum = (list: (number | null)[]) =>
    list.some((value) => value !== null)
      ? axisValue(list.reduce<number>((total, value) => total + axisValue(value ?? 0), 0))
      : null;
  let items = Array.from({ length: count }, (_, index) => ({
    label: labels[index] ?? '',
    value: entry.data[index] ?? null,
    prior: previous?.data[index] ?? null,
    priorLabel: previous?.labels?.[index],
    other: false,
  }));
  const limit =
    typeof options.limit === 'number' && Number.isInteger(options.limit) && options.limit > 0
      ? options.limit
      : null;
  // The app's own Other bucket stays last and out of the limit; what's past
  // the limit joins it.
  // The bucket is the last current category; rows past it are the comparison's alone.
  const current = Math.max(labels.length, entry.data.length);
  const own = options.other === true && current > 0 ? items.splice(current - 1, 1)[0]! : null;
  if (limit !== null && items.length > limit) {
    const rest = items.slice(limit);
    const merged = own ? [...rest, own] : rest;
    items = [
      ...items.slice(0, limit),
      {
        label: own ? own.label : formatChartLabel(text('other'), { count: rest.length }),
        value: sum(merged.map((item) => item.value)),
        prior: sum(merged.map((item) => item.prior)),
        priorLabel: undefined,
        other: true,
      },
    ];
  } else if (own) {
    items.push({ ...own, other: true });
  }
  let longest = 0;
  for (const item of items) {
    longest = Math.max(longest, axisValue(item.value ?? 0), axisValue(item.prior ?? 0));
  }
  const size = (value: number | null) =>
    fixed(longest > 0 && value !== null ? (Math.max(0, axisValue(value)) / longest) * 100 : 0);

  const rows: ChartRow[] = items.map((item, index) => {
    const shown = item.value === null ? '' : formatChartValue(item.value, format);
    const row: ChartRow = {
      index,
      value: shown,
      size: size(item.value),
      series: chartColor(0),
      title: item.label,
      body: shown,
      label: `${item.label}: ${shown || text('missing')}`,
    };
    if (item.other) row.other = true;
    if (previous) {
      const prior = item.prior === null ? text('missing') : formatChartValue(item.prior, format);
      row.comparisonSize = size(item.prior);
      row.rows = [
        { name: entry.name, value: shown || text('missing'), series: chartColor(0) },
        { name: item.priorLabel ?? previous.name, value: prior, comparison: true },
        {
          name: text('change'),
          value: chartChange(item.value, item.prior, options.strings, options.locale),
          change: true,
        },
      ];
      const said = row.rows.map((part) => `${part.name} ${part.value}`);
      row.body = said.join(' · ');
      row.label = `${item.label}: ${said.join(', ')}`;
    }
    return row;
  });

  const tableSeries: ChartSeries[] = [{ name: entry.name, data: items.map((item) => item.value) }];
  const tablePrevious: ChartSeries | undefined = previous && {
    name: previous.name,
    data: items.map((item) => item.prior),
    ...(previous.labels ? { labels: items.map((item) => item.priorLabel ?? '') } : {}),
  };
  return {
    type: 'bar',
    orientation: 'horizontal',
    width: CHART_WIDTH,
    height: CHART_HEIGHT,
    left: fixed(0),
    right: fixed(0),
    tickX: fixed(0),
    labelY: fixed(0),
    ticks: [],
    categories: [],
    legend: previous
      ? [
          { name: entry.name, series: chartColor(0), value: null },
          { name: previous.name, series: 0, value: null, comparison: true },
        ]
      : [],
    marks: [],
    lines: [],
    areas: [],
    points: [],
    value: null,
    table: chartTable(
      tableSeries,
      tablePrevious,
      items.map((item) => item.label),
      items.length,
      format,
      text,
    ),
    ...(previous ? { comparison: { name: previous.name } } : {}),
    rows,
  };
}

/**
 * The heatmap (#168): a row per series (such as a weekday) and a column per
 * label (such as an hour), each cell a step of the sequential ramp in five
 * equal steps from the smallest value to the largest. Its height follows
 * from the rows; `height` is ignored. Cells with no value are step 0.
 */
function heatmapGeometry(
  all: ChartSeries[],
  labels: string[],
  options: ChartOptions,
  format: Format,
  text: Strings,
): ChartGeometry {
  let columns = 0;
  for (const entry of all) columns = Math.max(columns, entry.data.length);
  columns = Math.max(columns, labels.length);
  // Row labels end 8 before the cells: room for the longest, by the same
  // estimate the x axis uses, so a long name ("Wednesday") stays in the viewBox.
  let rowLabelWidth = 0;
  for (const entry of all) {
    rowLabelWidth = Math.max(rowLabelWidth, [...entry.name].length * CHART_LABEL_CHAR_WIDTH);
  }
  const left = Math.max(PAD_LEFT, Math.ceil(rowLabelWidth) + 8 + 8);
  // At least 2 units a column, so no cell rounds away to nothing.
  const width = Math.max(
    sizeOf(options.width, PAD_LEFT + PAD_RIGHT, CHART_WIDTH),
    left + PAD_RIGHT + columns * 2,
  );
  const right = width - PAD_RIGHT;
  // The gap shrinks with narrow columns, so a cell keeps at least 80% of its pitch.
  const gap = columns > 0 ? Math.min(HEAT_GAP, ((right - left) / columns) * 0.2) : HEAT_GAP;
  const pitch = columns > 0 ? (right - left + gap) / columns : 0;
  const cellWidth = Math.max(0, pitch - gap);
  const cellHeight = Math.min(HEAT_MAX_CELL, Math.max(HEAT_MIN_CELL, cellWidth));
  const rowPitch = cellHeight + HEAT_GAP;
  const height = HEAT_TOP + Math.max(0, all.length * rowPitch - HEAT_GAP) + 4;
  const values = all.flatMap((entry) => entry.data.filter((v): v is number => v !== null));
  let min = values.length ? axisValue(values[0]!) : 0;
  let max = min;
  for (const value of values) {
    min = Math.min(min, axisValue(value));
    max = Math.max(max, axisValue(value));
  }
  const stepOf = (value: number | null): number => {
    if (value === null) return 0;
    if (max === min) return Math.ceil(CHART_SCALE_STEPS / 2);
    const share = (axisValue(value) - min) / (max - min);
    return Math.min(CHART_SCALE_STEPS, Math.floor(share * CHART_SCALE_STEPS) + 1);
  };
  // Label every column up to 12, then every 6th (hours: 0, 6, 12, 18).
  const every = columns <= 12 ? 1 : columns <= 24 ? 6 : Math.ceil(columns / 4);
  const label = (index: number) => labels[index] ?? '';

  const marks: ChartMark[] = [];
  all.forEach((entry, row) => {
    for (let column = 0; column < columns; column += 1) {
      const value = entry.data[column] ?? null;
      const x = left + column * pitch;
      const y = HEAT_TOP + row * rowPitch;
      const title = `${entry.name}, ${label(column)}`;
      const body = value === null ? text('missing') : formatChartValue(value, format);
      marks.push({
        index: column,
        row,
        step: stepOf(value),
        series: chartColor(0),
        shape: 'rect',
        d: '',
        x: fixed(x),
        y: fixed(y),
        width: fixed(cellWidth),
        height: fixed(cellHeight),
        title,
        body,
        label: `${title}: ${body}`,
        anchorX: fixed(x + cellWidth / 2),
        anchorY: fixed(y),
      });
    }
  });

  const span = (max - min) / CHART_SCALE_STEPS;
  return {
    type: 'heatmap',
    width,
    height,
    left: fixed(left),
    right: fixed(right),
    tickX: fixed(left - 8),
    labelY: fixed(HEAT_TOP - 6),
    ticks: [],
    categories: Array.from({ length: columns }, (_, index) => index)
      .filter((index) => index % every === 0)
      .map((index) => ({ x: fixed(left + index * pitch + cellWidth / 2), label: label(index) })),
    legend: [],
    marks,
    lines: [],
    areas: [],
    points: [],
    value: null,
    table: chartTable(all, undefined, labels, columns, format, text),
    rowLabels: all.map((entry, row) => ({
      y: fixed(HEAT_TOP + row * rowPitch + cellHeight / 2 + 4),
      label: entry.name,
    })),
    scale: {
      // Equal values all sit in the middle step, which alone names them.
      steps: Array.from({ length: CHART_SCALE_STEPS }, (_, i) => {
        const shown = values.length > 0 && (max > min || i + 1 === stepOf(min));
        return {
          step: i + 1,
          from: shown ? formatChartValue(min + span * i, format) : '',
          to: shown ? formatChartValue(min + span * (i + 1), format) : '',
        };
      }),
      low: text('fewer'),
      high: text('more'),
    },
  };
}

/** The donut: one arc per positive value, starting at 12 o'clock, clockwise. */
function donutGeometry(all: ChartSeries[], labels: string[], format: Format): ChartGeometry {
  const size = CHART_DONUT_SIZE;
  const center = size / 2;
  const outer = CHART_DONUT_RADIUS;
  const inner = CHART_DONUT_INNER_RADIUS;
  const entry = all[0] ?? { name: '', data: [] };
  const count = Math.max(labels.length, entry.data.length);
  const label = (index: number) => labels[index] ?? '';
  const values = Array.from({ length: count }, (_, index) => entry.data[index] ?? null);
  const total = values.reduce<number>(
    (sum, value) => (value !== null && value > 0 ? sum + value : sum),
    0,
  );
  const point = (radius: number, angle: number) =>
    `${fixed(center + radius * Math.cos(angle), 2)},${fixed(center + radius * Math.sin(angle), 2)}`;

  const geometry: ChartGeometry = {
    type: 'donut',
    width: size,
    height: size,
    left: fixed(0),
    right: fixed(size),
    tickX: fixed(0),
    labelY: fixed(size),
    ticks: [],
    categories: [],
    legend: [],
    marks: [],
    lines: [],
    areas: [],
    points: [],
    value: null,
    table: { columns: ['', entry.name], rows: [] },
  };

  let angle = -Math.PI / 2;
  values.forEach((value, index) => {
    const amount = value !== null && value > 0 ? value : 0;
    const percent = share(amount, total, format.locale);
    geometry.legend.push({ name: label(index), series: chartColor(index), value: percent });
    geometry.table.rows.push({
      label: label(index),
      cells: [value === null ? '' : `${formatChartValue(value, format)} (${percent})`],
    });
    if (amount === 0 || total === 0) return;
    const sweep = (amount / total) * 2 * Math.PI;
    const end = angle + sweep;
    let d: string;
    if (sweep >= 2 * Math.PI - 1e-9) {
      d =
        `M${point(outer, -Math.PI / 2)} A${outer},${outer} 0 1 1 ${point(outer, Math.PI / 2)}` +
        ` A${outer},${outer} 0 1 1 ${point(outer, -Math.PI / 2)}` +
        ` M${point(inner, -Math.PI / 2)} A${inner},${inner} 0 1 0 ${point(inner, Math.PI / 2)}` +
        ` A${inner},${inner} 0 1 0 ${point(inner, -Math.PI / 2)} Z`;
    } else {
      const large = sweep > Math.PI ? 1 : 0;
      d =
        `M${point(outer, angle)} A${outer},${outer} 0 ${large} 1 ${point(outer, end)}` +
        ` L${point(inner, end)} A${inner},${inner} 0 ${large} 0 ${point(inner, angle)} Z`;
    }
    const middle = angle + sweep / 2;
    const body = `${formatChartValue(amount, format)} · ${percent}`;
    geometry.marks.push({
      index,
      series: chartColor(index),
      shape: 'path',
      d,
      x: '',
      y: '',
      width: '',
      height: '',
      title: label(index),
      body,
      label: `${label(index)}: ${formatChartValue(amount, format)}, ${percent}`,
      anchorX: fixed(center + outer * Math.cos(middle), 2),
      anchorY: fixed(center + outer * Math.sin(middle), 2),
    });
    angle = end;
  });
  return geometry;
}
