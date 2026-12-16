/**
 * The number formatter (#172, D-067): one way to print counts, percentages,
 * percentage points, durations, currency, deltas and small-sample shares in
 * every report widget, through `Intl.NumberFormat` in the reader's locale.
 * Livewire UI Components ports it to PHP (`NumberFormatter`, ICU) with the
 * same names; the shared vectors in `test/fixtures/number-vectors.json` keep
 * the two identical.
 *
 * - `formatNumber` prints a value as a `count`, `percent` (a ratio: 0.413 is
 *   41.3%), `points`, `duration` (seconds) or `currency`. Compact from
 *   100,000 up unless told otherwise. A missing or non-finite value is the
 *   missing mark, never NaN or Infinity.
 * - `formatDelta` prints a change: sign-free text (the arrow carries the
 *   sign), its trend, its sentiment (bounce rate falling is positive, G12)
 *   and its state (a value, New, or missing).
 * - `formatShare` writes a share as a percentage from a base of 100, as a
 *   count ("1 of 2") below it, and says when to hide change and when to show
 *   counts only (G40).
 */

/** What a number is. */
export type NumberStyle = 'count' | 'percent' | 'points' | 'duration' | 'currency';

/** Compact (`1.2M`), full (`1,240,000`), or compact from `NUMBER_COMPACT_FROM` up. */
export type NumberNotation = 'auto' | 'compact' | 'standard';

/**
 * The built-in strings. Translate them through `strings`. `{value}`,
 * `{part}` and `{base}` are filled in.
 */
export const NUMBER_STRINGS = {
  /** A percent delta from a previous 0 to a nonzero value. */
  new: 'New',
  /** A missing value, or a delta with nothing to compare. */
  missing: '—',
  /** A change in a rate, in percentage points. */
  points: '{value} pp',
  /** A positive value too small to show at this precision. */
  lessThan: '<{value}',
  /** A share of a small base, written as counts. */
  share: '{part} of {base}',
} as const;

/** Replacement strings, by name. */
export type NumberStrings = Partial<Record<keyof typeof NUMBER_STRINGS, string>>;

/** `notation: 'auto'` is compact from this magnitude up (KPIs over 100K). */
export const NUMBER_COMPACT_FROM = 100_000;

/** Under this base, a share is written as counts and change is hidden (G40). */
export const NUMBER_SMALL_SAMPLE = 100;

/** Under this base, rates show counts only too. */
export const NUMBER_TINY_SAMPLE = 10;

/** A delta smaller than this, in percent or points, is no change. */
export const NUMBER_DELTA_ZERO = 0.05;

/** Options for `formatNumber`. */
export interface NumberFormatOptions {
  /** @defaultValue count */
  style?: NumberStyle;
  /** @defaultValue auto */
  notation?: NumberNotation;
  /** A BCP 47 locale. Unset or not valid, the runtime's default. */
  locale?: string;
  /**
   * Decimals. Counts print up to 2 (1 when compact); percentages 1 under 10%
   * and none from 10% up; points 1; currency the currency's own (1 at most
   * when compact).
   */
  digits?: number;
  /** An ISO 4217 code, for `currency`. @defaultValue USD */
  currency?: string;
  /** Replacement strings. */
  strings?: NumberStrings;
}

/** Fills `{key}` placeholders. */
function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key]! : match,
  );
}

const text = (strings: NumberStrings | undefined, key: keyof typeof NUMBER_STRINGS): string =>
  strings?.[key] ?? NUMBER_STRINGS[key];

/** A finite number, a numeric string as a number, or null. */
function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

/** Decimals as `Intl` takes them: whole numbers from 0 to 20, or the fallback. */
function digitsOf(digits: number | undefined, fallback: number): number {
  return typeof digits === 'number' && Number.isFinite(digits)
    ? Math.min(20, Math.max(0, Math.round(digits)))
    : fallback;
}

const cache = new Map<string, Intl.NumberFormat>();

/**
 * A cached `Intl.NumberFormat`. An unknown currency code prints the number
 * without it, still in `locale`; a locale `Intl` rejects falls back to the
 * runtime's default.
 */
function numberFormat(locale: string | undefined, options: Intl.NumberFormatOptions) {
  const key = `${locale ?? ''}|${JSON.stringify(options)}`;
  let format = cache.get(key);
  if (!format) {
    const { currency: _currency, style: _style, ...plain } = options;
    const attempts: Array<[string | undefined, Intl.NumberFormatOptions]> = [
      [locale, options],
      [locale, plain],
      [undefined, options],
      [undefined, plain],
    ];
    for (const [tag, settings] of attempts) {
      try {
        format = new Intl.NumberFormat(tag, settings);
        break;
      } catch {
        // Try the next, looser combination.
      }
    }
    format ??= new Intl.NumberFormat();
    cache.set(key, format);
  }
  return format;
}

/** Whether `notation` compacts this magnitude. */
const compacts = (notation: NumberNotation | undefined, magnitude: number): boolean =>
  notation === 'compact' || ((notation ?? 'auto') === 'auto' && magnitude >= NUMBER_COMPACT_FROM);

/**
 * Whether `formatter` prints `value` as it prints zero: `Intl`'s own
 * rounding, so the answer always matches the printed text.
 */
const roundsToZero = (formatter: Intl.NumberFormat, value: number): boolean =>
  formatter.format(Math.abs(value)) === formatter.format(0);

/** `value` through `formatter`, as `0` when it rounds to zero, so it never prints as `-0`. */
const unsigned = (formatter: Intl.NumberFormat, value: number): string =>
  formatter.format(roundsToZero(formatter, value) ? 0 : value);

/** A number with `digits` decimals at most, or exactly when `exact`. */
function decimal(value: number, locale: string | undefined, digits: number, exact = false) {
  return unsigned(
    numberFormat(locale, {
      minimumFractionDigits: exact ? digits : 0,
      maximumFractionDigits: digits,
    }),
    value,
  );
}

function formatCount(value: number, options: NumberFormatOptions): string {
  if (compacts(options.notation, Math.abs(value))) {
    const digits = digitsOf(options.digits, 1);
    return unsigned(
      numberFormat(options.locale, {
        notation: 'compact',
        minimumFractionDigits: 0,
        maximumFractionDigits: digits,
      }),
      value,
    );
  }
  return decimal(value, options.locale, digitsOf(options.digits, 2));
}

/** A ratio as a percentage: 0.413 is 41.3%. */
function formatPercent(ratio: number, options: NumberFormatOptions): string {
  const percent = Math.abs(ratio * 100);
  const given = typeof options.digits === 'number' && Number.isFinite(options.digits);
  const formatter = (decimals: number) =>
    numberFormat(options.locale, {
      style: 'percent',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  let digits = digitsOf(options.digits, Number(percent.toFixed(1)) < 10 ? 1 : 0);
  // Zero, or a fall that rounds to it, is a plain 0% unless the caller asked for decimals.
  if (!given && ratio <= 0 && roundsToZero(formatter(digits), ratio)) digits = 0;
  const format = formatter(digits);
  if (ratio > 0 && roundsToZero(format, ratio)) {
    return fill(text(options.strings, 'lessThan'), { value: format.format(10 ** -digits / 100) });
  }
  return unsigned(format, ratio);
}

/** A change in a rate, in percentage points. */
function formatPoints(points: number, options: NumberFormatOptions): string {
  const digits = digitsOf(options.digits, 1);
  return fill(text(options.strings, 'points'), {
    value: decimal(points, options.locale, digits, true),
  });
}

/** A unit amount, in `Intl`'s narrow unit style: `41s`, `2m`, `1h`. */
const unit = (value: number, name: string, locale: string | undefined, pad = false) =>
  numberFormat(locale, {
    style: 'unit',
    unit: name,
    unitDisplay: 'narrow',
    minimumIntegerDigits: pad ? 2 : 1,
    maximumFractionDigits: 0,
  }).format(value);

/** Seconds as `41s`, `2m 41s` or `1h 04m`. */
function formatDuration(seconds: number, options: NumberFormatOptions): string {
  const whole = Math.round(Math.abs(seconds));
  const sign = seconds < 0 && whole > 0 ? '-' : '';
  const { locale } = options;
  if (whole < 60) return sign + unit(whole, 'second', locale);
  if (whole < 3600) {
    return `${sign}${unit(Math.floor(whole / 60), 'minute', locale)} ${unit(whole % 60, 'second', locale, true)}`;
  }
  const minutes = Math.round(whole / 60);
  return `${sign}${unit(Math.floor(minutes / 60), 'hour', locale)} ${unit(minutes % 60, 'minute', locale, true)}`;
}

function formatCurrency(value: number, options: NumberFormatOptions): string {
  const currency = options.currency || 'USD';
  if (compacts(options.notation, Math.abs(value))) {
    const digits = digitsOf(options.digits, 1);
    return unsigned(
      numberFormat(options.locale, {
        style: 'currency',
        currency,
        notation: 'compact',
        minimumFractionDigits: 0,
        maximumFractionDigits: digits,
      }),
      value,
    );
  }
  const given =
    typeof options.digits === 'number' && Number.isFinite(options.digits)
      ? {
          minimumFractionDigits: digitsOf(options.digits, 2),
          maximumFractionDigits: digitsOf(options.digits, 2),
        }
      : {};
  const formatter = numberFormat(options.locale, { style: 'currency', currency, ...given });
  // Rounded to the currency's own decimals (none for JPY), so -0.4 isn't -¥0.
  return unsigned(formatter, value);
}

/**
 * A value as `style` prints it, in `locale`. A missing or non-finite value
 * (null, NaN, Infinity) is the missing mark.
 */
export function formatNumber(value: unknown, options: NumberFormatOptions = {}): string {
  const number = toNumber(value);
  if (number === null) return text(options.strings, 'missing');
  switch (options.style) {
    case 'percent':
      return formatPercent(number, options);
    case 'points':
      return formatPoints(number, options);
    case 'duration':
      return formatDuration(number, options);
    case 'currency':
      return formatCurrency(number, options);
    default:
      return formatCount(number, options);
  }
}

/** Which way a value moved. Null when there's nothing to compare. */
export type DeltaTrend = 'up' | 'down' | 'flat';

/** Whether a change is good, bad or neither: the delta's color (G12). */
export type DeltaSentiment = 'positive' | 'negative' | 'neutral';

/** A delta with a value, a "New" (previous 0) or nothing to compare. */
export type DeltaState = 'value' | 'new' | 'missing';

/** Options for `formatDelta`. */
export interface DeltaFormatOptions {
  /**
   * `percent`: the relative change between two values. `points`: the
   * difference between two ratios, in percentage points. @defaultValue percent
   */
  kind?: 'percent' | 'points';
  /**
   * Which direction is good: `up` (visitors), `down` (bounce rate), or
   * `neither`. @defaultValue up
   */
  goodWhen?: 'up' | 'down' | 'neither';
  locale?: string;
  /** Decimals. @defaultValue 1 */
  digits?: number;
  strings?: NumberStrings;
}

/** A formatted delta. `text` has no sign: the arrow (`trend`) carries it. */
export interface FormattedDelta {
  text: string;
  trend: DeltaTrend | null;
  sentiment: DeltaSentiment;
  state: DeltaState;
}

/**
 * The change from `previous` to `current`: sign-free text with its trend,
 * sentiment and state. `New` for a percent change from 0 to a nonzero value,
 * the missing mark when either is missing, and `flat` at 0% when the change
 * is under 0.05%.
 */
export function formatDelta(
  current: unknown,
  previous: unknown,
  options: DeltaFormatOptions = {},
): FormattedDelta {
  const now = toNumber(current);
  const before = toNumber(previous);
  const kind = options.kind ?? 'percent';
  const flat = (shown: string): FormattedDelta => ({
    text: shown,
    trend: 'flat',
    sentiment: 'neutral',
    state: 'value',
  });
  if (now === null || before === null) {
    return {
      text: text(options.strings, 'missing'),
      trend: null,
      sentiment: 'neutral',
      state: 'missing',
    };
  }
  const zeroPercent = formatNumber(0, { style: 'percent', locale: options.locale });
  let change: number;
  if (kind === 'points') {
    change = (now - before) * 100;
  } else {
    if (before === 0) {
      if (now === 0) return flat(zeroPercent);
      return {
        text: text(options.strings, 'new'),
        trend: null,
        sentiment: 'neutral',
        state: 'new',
      };
    }
    change = ((now - before) / Math.abs(before)) * 100;
  }
  if (!Number.isFinite(change)) {
    return {
      text: text(options.strings, 'missing'),
      trend: null,
      sentiment: 'neutral',
      state: 'missing',
    };
  }
  const digits = digitsOf(options.digits, 1);
  if (Math.abs(change) < NUMBER_DELTA_ZERO || Number(Math.abs(change).toFixed(digits)) === 0) {
    return flat(
      kind === 'points'
        ? formatNumber(0, {
            style: 'points',
            digits: 0,
            locale: options.locale,
            strings: options.strings,
          })
        : zeroPercent,
    );
  }
  const trend: DeltaTrend = change > 0 ? 'up' : 'down';
  const goodWhen = options.goodWhen ?? 'up';
  const sentiment: DeltaSentiment =
    goodWhen === 'neither' ? 'neutral' : trend === goodWhen ? 'positive' : 'negative';
  const shown =
    kind === 'points'
      ? formatNumber(Math.abs(change), {
          style: 'points',
          digits,
          locale: options.locale,
          strings: options.strings,
        })
      : numberFormat(options.locale, {
          style: 'percent',
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }).format(Math.abs(change) / 100);
  return { text: shown, trend, sentiment, state: 'value' };
}

/** How big a share's base is: full from 100, small under it, tiny under 10. */
export type SampleSize = 'full' | 'small' | 'tiny';

/** The sample size of a base (G40). A missing or non-positive base is tiny. */
export function sampleSize(base: unknown): SampleSize {
  const number = toNumber(base);
  if (number === null || number < NUMBER_TINY_SAMPLE) return 'tiny';
  return number < NUMBER_SMALL_SAMPLE ? 'small' : 'full';
}

/** Options for `formatShare`. */
export interface ShareFormatOptions {
  locale?: string;
  /** The percentage's decimals, as `formatNumber`'s. */
  digits?: number;
  strings?: NumberStrings;
}

/** A formatted share and what the widget should hide because of its base. */
export interface FormattedShare {
  text: string;
  sample: SampleSize;
  /** Under a base of 100: show no change. */
  hideChange: boolean;
  /** Under a base of 10: rates show counts only, and the trend chart goes. */
  countsOnly: boolean;
}

/**
 * `part` of `base`: a percentage from a base of 100, otherwise counts
 * ("1 of 2"), so 1 of 2 never reads as 50% (G40).
 */
export function formatShare(
  part: unknown,
  base: unknown,
  options: ShareFormatOptions = {},
): FormattedShare {
  const of = toNumber(part);
  const whole = toNumber(base);
  const sample = sampleSize(whole);
  const flags = { sample, hideChange: sample !== 'full', countsOnly: sample === 'tiny' };
  if (of === null || whole === null || whole <= 0) {
    return { text: text(options.strings, 'missing'), ...flags };
  }
  if (sample === 'full') {
    return {
      text: formatNumber(of / whole, {
        style: 'percent',
        locale: options.locale,
        digits: options.digits,
        strings: options.strings,
      }),
      ...flags,
    };
  }
  const count = (value: number) =>
    formatNumber(value, { locale: options.locale, notation: 'standard' });
  return {
    text: fill(text(options.strings, 'share'), { part: count(of), base: count(whole) }),
    ...flags,
  };
}
