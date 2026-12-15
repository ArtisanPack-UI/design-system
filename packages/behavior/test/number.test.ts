/**
 * The number formatter (#172, D-067): counts, percentages, points, durations,
 * currency, deltas and small-sample shares, in English and German. The
 * vectors are shared with Livewire UI Components' PHP port, so both stacks
 * print the same text.
 */
import vectors from './fixtures/number-vectors.json';
import {
  formatDelta,
  formatNumber,
  formatShare,
  NUMBER_STRINGS,
  sampleSize,
  type DeltaFormatOptions,
  type NumberFormatOptions,
  type ShareFormatOptions,
} from '../src/data/number';

type Vector = { fn: string; args: unknown[]; expected: unknown };

describe('the shared vectors', () => {
  it.each(
    (vectors.cases as Vector[]).map((vector) => [JSON.stringify(vector.args), vector] as const),
  )('%s', (_, vector) => {
    const [a, b, c] = vector.args;
    const actual =
      vector.fn === 'formatNumber'
        ? formatNumber(a, b as NumberFormatOptions)
        : vector.fn === 'formatDelta'
          ? formatDelta(a, b, c as DeltaFormatOptions)
          : vector.fn === 'formatShare'
            ? formatShare(a, b, c as ShareFormatOptions)
            : sampleSize(a);
    expect(actual).toEqual(vector.expected);
  });
});

describe('formatNumber', () => {
  it('compacts counts from 100,000 up, with at most one decimal', () => {
    expect(formatNumber(1_240_000, { locale: 'en' })).toBe('1.2M');
    expect(formatNumber(482_000, { locale: 'en' })).toBe('482K');
    expect(formatNumber(99_999, { locale: 'en' })).toBe('99,999');
    expect(formatNumber(18_240, { locale: 'en', notation: 'compact' })).toBe('18.2K');
    expect(formatNumber(1_240_000, { locale: 'en', notation: 'standard' })).toBe('1,240,000');
  });

  it("follows the locale's own compact forms", () => {
    expect(formatNumber(1_240_000, { locale: 'de' })).toBe('1,2\u00a0Mio.');
    expect(formatNumber(482_000, { locale: 'de' })).toBe('482.000');
    expect(formatNumber(18_240, { locale: 'de' })).toBe('18.240');
  });

  it('reads a percentage as a ratio: one decimal under 10%, none from 10% up', () => {
    expect(formatNumber(0.413, { style: 'percent', locale: 'en' })).toBe('41%');
    expect(formatNumber(0.413, { style: 'percent', locale: 'en', digits: 1 })).toBe('41.3%');
    expect(formatNumber(0.047, { style: 'percent', locale: 'en' })).toBe('4.7%');
    expect(formatNumber(0.0996, { style: 'percent', locale: 'en' })).toBe('10%');
    expect(formatNumber(0.413, { style: 'percent', locale: 'de', digits: 1 })).toBe('41,3\u00a0%');
  });

  it('never rounds a positive percentage to 0%', () => {
    expect(formatNumber(0.0004, { style: 'percent', locale: 'en' })).toBe('<0.1%');
    expect(formatNumber(0.004, { style: 'percent', locale: 'en', digits: 0 })).toBe('<1%');
    expect(formatNumber(0, { style: 'percent', locale: 'en' })).toBe('0%');
    expect(formatNumber(-0.0004, { style: 'percent', locale: 'en' })).toBe('0%');
    expect(formatNumber(0, { style: 'percent', digits: 1, locale: 'en' })).toBe('0.0%');
    expect(formatNumber(-0.4, { style: 'currency', currency: 'JPY', locale: 'en' })).toBe('¥0');
  });

  it('prints a rate change in points', () => {
    expect(formatNumber(2.6, { style: 'points', locale: 'en' })).toBe('2.6 pp');
    expect(
      formatNumber(2.6, { style: 'points', locale: 'de', strings: { points: '{value} Pp.' } }),
    ).toBe('2,6 Pp.');
  });

  it('prints durations from seconds', () => {
    expect(formatNumber(41, { style: 'duration', locale: 'en' })).toBe('41s');
    expect(formatNumber(161, { style: 'duration', locale: 'en' })).toBe('2m 41s');
    expect(formatNumber(3840, { style: 'duration', locale: 'en' })).toBe('1h 04m');
    expect(formatNumber(59.6, { style: 'duration', locale: 'en' })).toBe('1m 00s');
    // German's narrow hour differs between ICU builds ("1h" on Node 22, "1 Std."
    // on Node 24), so this case isn't a shared vector: it follows the runtime's own unit.
    const hour = new Intl.NumberFormat('de', {
      style: 'unit',
      unit: 'hour',
      unitDisplay: 'narrow',
    }).format(1);
    expect(formatNumber(3840, { style: 'duration', locale: 'de' })).toBe(`${hour} 04 Min.`);
  });

  // German separates the number and its unit with a no-break space, as Intl writes it.
  it('prints currency in full, or compact', () => {
    expect(formatNumber(1240.5, { style: 'currency', locale: 'en' })).toBe('$1,240.50');
    expect(formatNumber(48_200, { style: 'currency', locale: 'en', notation: 'compact' })).toBe(
      '$48.2K',
    );
    expect(formatNumber(1240.5, { style: 'currency', locale: 'de' })).toBe('1.240,50\u00a0$');
  });

  it('never prints NaN, Infinity or -0', () => {
    for (const value of [Number.NaN, Infinity, -Infinity, null, undefined, 'x', {}]) {
      for (const style of ['count', 'percent', 'points', 'duration', 'currency'] as const) {
        expect(formatNumber(value, { style })).toBe(NUMBER_STRINGS.missing);
      }
    }
    expect(formatNumber(-0.001, { locale: 'en' })).toBe('0');
    expect(formatNumber(Number.MAX_VALUE, { locale: 'en' })).not.toMatch(/NaN|Infinity|∞/);
  });

  it('falls back from a locale Intl rejects, and from an unknown currency', () => {
    expect(formatNumber(18_240, { locale: 'not a locale!' })).toMatch(/18/);
    expect(formatNumber(12, { style: 'currency', currency: 'NOT-A-CODE' })).toMatch(/12/);
  });

  it('keeps the locale when it drops an unknown currency', () => {
    expect(
      formatNumber(1234.5, { style: 'currency', currency: 'NOT-A-CODE', locale: 'de', digits: 1 }),
    ).toBe('1.234,5');
  });

  it("decides zero by Intl's rounding, not toFixed's", () => {
    expect(formatNumber(-5e-7, { digits: 6, locale: 'en' })).toBe('-0.000001');
    expect(formatNumber(-5e-7, { style: 'percent', digits: 4, locale: 'en' })).toBe('-0.0001%');
    expect(formatNumber(-0.004, { style: 'points', locale: 'en' })).toBe('0.0 pp');
  });

  it('drops trailing zeros from compact currency on every runtime', () => {
    expect(formatNumber(125_000, { style: 'currency', currency: 'EUR', locale: 'en' })).toBe(
      '€125K',
    );
  });

  it('translates the missing mark', () => {
    expect(formatNumber(null, { strings: { missing: 'n/a' } })).toBe('n/a');
  });
});

describe('formatDelta', () => {
  it('gives sign-free text with the trend and sentiment', () => {
    expect(formatDelta(18_240, 16_228, { locale: 'en' })).toEqual({
      text: '12.4%',
      trend: 'up',
      sentiment: 'positive',
      state: 'value',
    });
    expect(formatDelta(16_228, 18_240, { locale: 'en' })).toMatchObject({
      text: '11.0%',
      trend: 'down',
      sentiment: 'negative',
    });
  });

  it('separates direction from sentiment: a falling bounce rate is positive', () => {
    expect(formatDelta(0.413, 0.439, { kind: 'points', goodWhen: 'down', locale: 'en' })).toEqual({
      text: '2.6 pp',
      trend: 'down',
      sentiment: 'positive',
      state: 'value',
    });
    expect(formatDelta(61, 57, { goodWhen: 'neither' }).sentiment).toBe('neutral');
  });

  it('is New when the previous value was 0, and missing with nothing to compare', () => {
    expect(formatDelta(5, 0)).toEqual({
      text: 'New',
      trend: null,
      sentiment: 'neutral',
      state: 'new',
    });
    expect(formatDelta(5, null).state).toBe('missing');
    expect(formatDelta(Number.NaN, 5).text).toBe('—');
    expect(formatDelta(5, 0, { strings: { new: 'Neu' } }).text).toBe('Neu');
  });

  it('is flat at 0% under 0.05%', () => {
    expect(formatDelta(1000, 1000.2, { locale: 'en' })).toEqual({
      text: '0%',
      trend: 'flat',
      sentiment: 'neutral',
      state: 'value',
    });
    expect(formatDelta(0, 0).trend).toBe('flat');
  });
});

describe('formatShare', () => {
  it('writes a percentage from a base of 100', () => {
    expect(formatShare(413, 1000, { locale: 'en' })).toEqual({
      text: '41%',
      sample: 'full',
      hideChange: false,
      countsOnly: false,
    });
  });

  it('writes counts under 100 and hides change, and shows counts only under 10', () => {
    expect(formatShare(37, 80, { locale: 'en' })).toEqual({
      text: '37 of 80',
      sample: 'small',
      hideChange: true,
      countsOnly: false,
    });
    expect(formatShare(1, 2, { locale: 'en' })).toEqual({
      text: '1 of 2',
      sample: 'tiny',
      hideChange: true,
      countsOnly: true,
    });
    expect(formatShare(1, 2, { strings: { share: '{part} von {base}' } }).text).toBe('1 von 2');
  });

  it('is missing without a base', () => {
    expect(formatShare(5, 0).text).toBe('—');
    expect(formatShare(null, 50).text).toBe('—');
  });

  it('sizes samples', () => {
    expect([0, 9, 10, 99, 100, null].map(sampleSize)).toEqual([
      'tiny',
      'tiny',
      'small',
      'small',
      'full',
      'tiny',
    ]);
  });
});
