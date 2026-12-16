/**
 * FunnelChart geometry (#167, D-065): the numbers and sizes every stack draws
 * for a funnel, so Blade, React and Vue show the same steps. Livewire UI
 * Components ports these formulas to PHP, like `chartGeometry` (D-038).
 *
 * A funnel is drawn as HTML, not SVG: its rows mirror in RTL (steps run from
 * the inline start, bars grow from it) and its drop-off is a real button.
 * Sizes are percentages of step 1, with one decimal, for
 * `--apui-_size` in the markup:
 *
 * - `bars` (G4): a column per step, the bar `size` high and a hatched cap
 *   `lost` high above it for the people lost since the step before.
 * - `rows` (G48): a row per step, `continued` solid (on to the next step)
 *   then `dropoff` hatched (lost after this step), against step 1.
 * - groups (G51): the same rows side by side for each value of one
 *   dimension, each against its own step 1.
 */
import {
  CHART_STRINGS,
  formatChartLabel,
  formatChartPercent,
  formatChartValue,
  type ChartTable,
} from './chart';

/** The built-in strings. Translate them through `strings`. */
export const FUNNEL_CHART_STRINGS = {
  /** The first step's conversion, in place of a percentage (bars). */
  start: 'Start',
  /** A step's conversion from the one before (bars). */
  fromPreviousStep: '{percent} of previous step',
  /** The legend's solid key. */
  continued: 'Continued',
  /** The legend's hatched key. */
  droppedOff: 'Dropped off',
  /** Column headers. */
  step: 'Step',
  value: 'Count',
  fromPrevious: 'From previous',
  fromStart: 'From start',
  dropped: 'Dropped',
  time: 'Median to next',
  /** A step's name with its number. */
  stepName: '{number} · {label}',
  /** A step's bar or row, for assistive technology. */
  stepLabel: '{label}: {value}, {percent} of step 1',
  /** The drop-off button's name. */
  dropOff: '{count} dropped off after step {number}, {label}',
  /** A group's header button. */
  group: 'Filter by {name}',
  /** A group's summary under its name: its conversion and who entered. */
  groupSummary: '{percent} · {value}',
  /** A group's cell. */
  groupCell: '{percent} · {value}',
  /** A missing number. */
  missing: CHART_STRINGS.missing,
} as const;

/** Replacement strings, by name. */
export type FunnelChartStrings = Partial<Record<keyof typeof FUNNEL_CHART_STRINGS, string>>;

/** How a funnel is drawn: stepped bars (G4, up to four steps) or step rows (G48). */
export type FunnelLayout = 'bars' | 'rows';

/** A step as the consumer gives it. */
export interface FunnelStepInput {
  /** The step's name, such as "Viewed pricing". */
  label: string;
  /** How many reached it. Anything that isn't a finite number is missing. */
  value: unknown;
  /** Shown under the name in rows, such as the step's type ("Page view"). */
  description?: string;
  /**
   * A coverage marker's text, such as "62%": how much of the traffic a
   * multi-day step can follow. It shows as a button beside the count.
   */
  coverage?: string;
  /** The coverage marker's accessible name: what it means and that it opens details. */
  coverageLabel?: string;
  /** Rows: the median time to the next step, formatted by the app ("18 min"). */
  time?: string;
}

/** A group for small multiples (G51): a dimension value and its count per step. */
export interface FunnelGroupInput {
  name: string;
  values: readonly unknown[];
}

/** What the geometry needs besides the steps. */
export interface FunnelOptions {
  /** Small multiples (G51), one per value of a dimension. */
  groups?: readonly FunnelGroupInput[];
  prefix?: string;
  suffix?: string;
  notation?: 'standard' | 'compact';
  /**
   * The locale counts and percentages print in (D-067), through
   * `Intl.NumberFormat`. Unset, the built-in English form (`1,190`, `40.0%`).
   */
  locale?: string;
  strings?: FunnelChartStrings;
}

/** One step, drawn. Percentages are text, sizes are 0 to 100 with one decimal. */
export interface FunnelStep {
  index: number;
  /** The step's number, from 1. */
  number: number;
  name: string;
  description: string | null;
  /** The count, formatted, or the missing mark. */
  value: string;
  /** "40.0%", or the missing mark for step 1. */
  fromPrevious: string;
  /** "40.0%"; step 1 is "100.0%". */
  fromStart: string;
  /** Bars: "Start" for step 1, then "40.0% of previous step". */
  conversion: string;
  /** Who dropped off after this step, formatted; the missing mark for the last step. */
  dropped: string;
  /** Bars: the bar's height. */
  size: string;
  /** Bars: the hatched cap above it, for those lost since the step before. */
  lost: string;
  /** Rows: the solid part, those who continued (the last step: those who reached it). */
  continued: string;
  /** Rows: the hatched drop-off after this step; null for the last step. */
  dropoff: string | null;
  /** The bar's or row's accessible name. */
  label: string;
  /** The drop-off button's name; null for the last step or when nobody dropped. */
  dropLabel: string | null;
  coverage: string | null;
  coverageLabel: string | null;
  time: string | null;
}

/** A small-multiple column: the group's header and its cell per step. */
export interface FunnelGroup {
  index: number;
  name: string;
  /** "16.2% · 2,650": its conversion to the last step and how many entered. */
  summary: string;
  /** The header button's name. */
  label: string;
  cells: {
    /** "44.9% · 1,190". */
    text: string;
    continued: string;
    dropoff: string | null;
  }[];
}

/** Everything a funnel draws. */
export interface FunnelGeometry {
  steps: FunnelStep[];
  /** The legend's two keys. */
  legend: { continued: string; droppedOff: string };
  /** Column headers for rows. */
  headers: {
    step: string;
    value: string;
    fromPrevious: string;
    fromStart: string;
    dropped: string;
    time: string;
  };
  /** Whether any step has a time, so rows show the time column. */
  hasTime: boolean;
  groups: FunnelGroup[];
  /** The data table view: a row per step. */
  table: ChartTable;
}

/** A finite number, a numeric string as a number, or null. */
function toCount(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

const fixed = (value: number): string => {
  const text = value.toFixed(1);
  return /^-0\.0+$/.test(text) ? text.slice(1) : text;
};

/** `part` as a share of `whole`, one decimal; 0 when either is missing. */
const share = (part: number | null, whole: number | null): string =>
  fixed(part !== null && whole !== null && whole > 0 ? Math.max(0, (part / whole) * 100) : 0);

/**
 * Two segments drawn end to end (a bar and its lost cap, or continued and
 * dropped off): each a share of `whole`, together no more than the whole track
 * or column. The second gives way first.
 */
const pair = (
  first: number | null,
  second: number | null,
  whole: number | null,
): [string, string] => {
  const a = Math.min(100, Number(share(first, whole)));
  const b = Math.min(100 - a, Number(share(second, whole)));
  return [fixed(a), fixed(b)];
};

/** The geometry for `steps`. */
export function funnelGeometry(
  steps: readonly FunnelStepInput[],
  options: FunnelOptions = {},
): FunnelGeometry {
  const text = (key: keyof typeof FUNNEL_CHART_STRINGS) =>
    options.strings?.[key] ?? FUNNEL_CHART_STRINGS[key];
  const format = {
    prefix: options.prefix,
    suffix: options.suffix,
    notation: options.notation,
    locale: options.locale,
  };
  const counts = steps.map((step) => toCount(step.value));
  const first = counts[0] ?? null;
  const show = (count: number | null) =>
    count === null ? text('missing') : formatChartValue(count, format);
  const percent = (part: number | null, whole: number | null) => {
    if (part === null || whole === null || whole <= 0) return text('missing');
    const ratio = Math.max(0, (part / whole) * 100);
    // A share too large for a double is no share at all.
    return Number.isFinite(ratio) ? formatChartPercent(ratio, options.locale) : text('missing');
  };
  const allOf = formatChartPercent(100, options.locale);

  const drawn: FunnelStep[] = steps.map((step, index) => {
    const count = counts[index] ?? null;
    const before = index > 0 ? (counts[index - 1] ?? null) : null;
    const next = index < steps.length - 1 ? (counts[index + 1] ?? null) : null;
    const last = index === steps.length - 1;
    const kept = last || next === null || count === null ? count : Math.min(next, count);
    const dropped = !last && count !== null && next !== null ? Math.max(0, count - next) : null;
    const lost = before !== null && count !== null ? Math.max(0, before - count) : null;
    const name = String(step.label ?? '');
    const fromStart = index === 0 && count !== null && count > 0 ? allOf : percent(count, first);
    const value = show(count);
    return {
      index,
      number: index + 1,
      name,
      description: step.description ?? null,
      value,
      fromPrevious: index === 0 ? text('missing') : percent(count, before),
      fromStart,
      conversion:
        index === 0
          ? text('start')
          : formatChartLabel(text('fromPreviousStep'), { percent: percent(count, before) }),
      dropped: dropped === null ? text('missing') : show(dropped),
      size: pair(count, lost, first)[0],
      lost: pair(count, lost, first)[1],
      continued: pair(kept, dropped, first)[0],
      dropoff: last ? null : pair(kept, dropped, first)[1],
      label: formatChartLabel(text('stepLabel'), { label: name, value, percent: fromStart }),
      dropLabel:
        dropped !== null && dropped > 0
          ? formatChartLabel(text('dropOff'), {
              count: show(dropped),
              number: index + 1,
              label: name,
            })
          : null,
      coverage: step.coverage ?? null,
      coverageLabel: step.coverage ? (step.coverageLabel ?? step.coverage) : null,
      time: step.time ?? null,
    };
  });

  const groups: FunnelGroup[] = (options.groups ?? [])
    // Groups come from app or JSON input: skip anything that isn't one.
    .filter((group): group is FunnelGroupInput => typeof group === 'object' && group !== null)
    .map((group, index) => {
      const values = steps.map((_, step) =>
        toCount(Array.isArray(group.values) ? group.values[step] : undefined),
      );
      const entered = values[0] ?? null;
      const final = values[values.length - 1] ?? null;
      return {
        index,
        name: String(group.name ?? ''),
        summary: formatChartLabel(text('groupSummary'), {
          percent: percent(final, entered),
          value: show(entered),
        }),
        label: formatChartLabel(text('group'), { name: String(group.name ?? '') }),
        cells: values.map((count, step) => {
          const last = step === values.length - 1;
          const next = last ? null : (values[step + 1] ?? null);
          const kept = last || next === null || count === null ? count : Math.min(next, count);
          const dropped =
            !last && count !== null && next !== null ? Math.max(0, count - next) : null;
          return {
            text: formatChartLabel(text('groupCell'), {
              percent: step === 0 && count !== null && count > 0 ? allOf : percent(count, entered),
              value: show(count),
            }),
            continued: pair(kept, dropped, entered)[0],
            dropoff: last ? null : pair(kept, dropped, entered)[1],
          };
        }),
      };
    });

  const hasTime = drawn.some((step) => step.time !== null);
  const headers = {
    step: text('step'),
    value: text('value'),
    fromPrevious: text('fromPrevious'),
    fromStart: text('fromStart'),
    dropped: text('dropped'),
    time: text('time'),
  };
  const stepName = (step: FunnelStep) =>
    formatChartLabel(text('stepName'), { number: step.number, label: step.name });

  return {
    steps: drawn,
    legend: { continued: text('continued'), droppedOff: text('droppedOff') },
    headers,
    hasTime,
    groups,
    table: groups.length
      ? {
          columns: [headers.step, ...groups.map((group) => group.name)],
          rows: drawn.map((step) => ({
            label: stepName(step),
            cells: groups.map((group) => group.cells[step.index]!.text),
          })),
        }
      : {
          columns: [
            headers.step,
            headers.value,
            headers.fromPrevious,
            headers.fromStart,
            headers.dropped,
            ...(hasTime ? [headers.time] : []),
          ],
          rows: drawn.map((step) => ({
            label: stepName(step),
            cells: [
              step.value,
              step.fromPrevious,
              step.fromStart,
              step.dropped,
              ...(hasTime ? [step.time ?? text('missing')] : []),
            ],
          })),
        },
  };
}
