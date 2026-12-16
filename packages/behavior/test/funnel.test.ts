/**
 * FunnelChart geometry (#167): step and from-start conversion, the stepped
 * bars' heights and lost caps (G4), the step rows' continued and drop-off
 * segments (G48), small multiples (G51), the coverage marker and the table,
 * on the analytics design's signup funnel.
 */
import { FUNNEL_CHART_STRINGS, funnelGeometry, type FunnelStepInput } from '../src/data/funnel';

const SIGNUP: FunnelStepInput[] = [
  { label: 'Viewed pricing', value: 4820, description: 'Page view', time: '4 min' },
  {
    label: 'Started signup',
    value: 1930,
    description: 'Event',
    time: '18 min',
    coverage: '62%',
    coverageLabel: 'Counts only full-consent visitors across days. Show details',
  },
  { label: 'Verified email', value: 1210, description: 'Event', time: '1 d 2 h' },
  { label: 'Signup', value: 604, description: 'Event' },
];

describe('funnel geometry', () => {
  it('works out step and from-start conversion and who dropped off', () => {
    const { steps } = funnelGeometry(SIGNUP);
    expect(
      steps.map((step) => [step.value, step.fromPrevious, step.fromStart, step.dropped]),
    ).toEqual([
      ['4,820', '—', '100.0%', '2,890'],
      ['1,930', '40.0%', '40.0%', '720'],
      ['1,210', '62.7%', '25.1%', '606'],
      ['604', '49.9%', '12.5%', '—'],
    ]);
    expect(steps.map((step) => step.conversion)).toEqual([
      'Start',
      '40.0% of previous step',
      '62.7% of previous step',
      '49.9% of previous step',
    ]);
  });

  it('sizes the stepped bars and the cap lost since the step before, against step 1', () => {
    const { steps } = funnelGeometry(SIGNUP);
    expect(steps.map((step) => [step.size, step.lost])).toEqual([
      ['100.0', '0.0'],
      ['40.0', '60.0'],
      ['25.1', '14.9'],
      ['12.5', '12.6'],
    ]);
  });

  it('sizes the step rows: continued solid, then the drop-off after the step', () => {
    const { steps } = funnelGeometry(SIGNUP);
    expect(steps.map((step) => [step.continued, step.dropoff])).toEqual([
      ['40.0', '60.0'],
      ['25.1', '14.9'],
      ['12.5', '12.6'],
      ['12.5', null],
    ]);
    expect(steps[1]!.dropLabel).toBe('720 dropped off after step 2, Started signup');
    expect(steps[3]!.dropLabel).toBeNull();
    expect(steps[0]!.label).toBe('Viewed pricing: 4,820, 100.0% of step 1');
  });

  it('carries the description, time and coverage marker', () => {
    const { steps, hasTime } = funnelGeometry(SIGNUP);
    expect(hasTime).toBe(true);
    expect(steps[1]).toMatchObject({
      description: 'Event',
      time: '18 min',
      coverage: '62%',
      coverageLabel: 'Counts only full-consent visitors across days. Show details',
    });
    expect(steps[0]).toMatchObject({ coverage: null, coverageLabel: null });
    expect(
      funnelGeometry([{ label: 'A', value: 1, coverage: '50%' }]).steps[0]!.coverageLabel,
    ).toBe('50%');
  });

  it('builds the table view with the time column only when a step has one', () => {
    expect(funnelGeometry(SIGNUP).table).toEqual({
      columns: ['Step', 'Count', 'From previous', 'From start', 'Dropped', 'Median to next'],
      rows: [
        { label: '1 · Viewed pricing', cells: ['4,820', '—', '100.0%', '2,890', '4 min'] },
        { label: '2 · Started signup', cells: ['1,930', '40.0%', '40.0%', '720', '18 min'] },
        { label: '3 · Verified email', cells: ['1,210', '62.7%', '25.1%', '606', '1 d 2 h'] },
        { label: '4 · Signup', cells: ['604', '49.9%', '12.5%', '—', '—'] },
      ],
    });
    const plain = funnelGeometry([
      { label: 'A', value: 10 },
      { label: 'B', value: 5 },
    ]);
    expect(plain.hasTime).toBe(false);
    expect(plain.table.columns).toHaveLength(5);
  });

  it('lines up small multiples by step, each against its own step 1', () => {
    const geometry = funnelGeometry(SIGNUP, {
      groups: [
        { name: 'Desktop', values: [2650, 1190, 790, 430] },
        { name: 'Mobile', values: [1960, 660, 370, 150] },
      ],
    });
    expect(geometry.groups[0]).toEqual({
      index: 0,
      name: 'Desktop',
      summary: '16.2% · 2,650',
      label: 'Filter by Desktop',
      cells: [
        { text: '100.0% · 2,650', continued: '44.9', dropoff: '55.1' },
        { text: '44.9% · 1,190', continued: '29.8', dropoff: '15.1' },
        { text: '29.8% · 790', continued: '16.2', dropoff: '13.6' },
        { text: '16.2% · 430', continued: '16.2', dropoff: null },
      ],
    });
    expect(geometry.table.columns).toEqual(['Step', 'Desktop', 'Mobile']);
    expect(geometry.table.rows[1]).toEqual({
      label: '2 · Started signup',
      cells: ['44.9% · 1,190', '33.7% · 660'],
    });
  });

  it('handles missing counts, growth between steps and an empty funnel', () => {
    const { steps } = funnelGeometry([
      { label: 'A', value: null },
      { label: 'B', value: '20' },
      { label: 'C', value: 30 },
    ]);
    expect(steps.map((step) => [step.value, step.fromStart, step.size])).toEqual([
      ['—', '—', '0.0'],
      ['20', '—', '0.0'],
      ['30', '—', '0.0'],
    ]);
    const grown = funnelGeometry([
      { label: 'A', value: 10 },
      { label: 'B', value: 15 },
    ]).steps;
    expect(grown[0]).toMatchObject({
      continued: '100.0',
      dropoff: '0.0',
      dropped: '0',
      dropLabel: null,
    });
    expect(grown[1]).toMatchObject({ fromPrevious: '150.0%', size: '100.0', lost: '0.0' });
    expect(funnelGeometry([]).steps).toEqual([]);
  });

  it('translates through strings and formats counts like the Chart', () => {
    const geometry = funnelGeometry(SIGNUP, {
      prefix: '$',
      notation: 'compact',
      strings: { start: 'Inicio', stepName: '{number}. {label}', missing: 'n/d' },
    });
    expect(geometry.steps[0]).toMatchObject({
      conversion: 'Inicio',
      value: '$4.8k',
      fromPrevious: 'n/d',
    });
    expect(geometry.table.rows[0]!.label).toBe('1. Viewed pricing');
    expect(Object.keys(FUNNEL_CHART_STRINGS)).toContain('dropOff');
  });

  it('caps drawn sizes at the whole track, keeping the percentage exact', () => {
    const { steps } = funnelGeometry([
      { label: 'A', value: 100 },
      { label: 'B', value: 150 },
    ]);
    expect(steps[1]).toMatchObject({ size: '100.0', continued: '100.0', fromStart: '150.0%' });
  });

  it("doesn't call a step 1 of nobody 100%", () => {
    const { steps } = funnelGeometry([
      { label: 'A', value: 0 },
      { label: 'B', value: 0 },
    ]);
    expect(steps[0]!.fromStart).toBe('—');
  });

  it('keeps each pair of drawn segments within the track, giving way second', () => {
    const { steps } = funnelGeometry([
      { label: 'A', value: 100 },
      { label: 'B', value: 150 },
      { label: 'C', value: 50 },
    ]);
    expect(steps[1]).toMatchObject({ continued: '50.0', dropoff: '50.0' });
    expect(steps[2]).toMatchObject({ size: '50.0', lost: '50.0' });
    const groups = funnelGeometry(
      [
        { label: 'A', value: 1 },
        { label: 'B', value: 1 },
        { label: 'C', value: 1 },
      ],
      {
        groups: [{ name: 'G', values: [100, 150, 50] }],
      },
    ).groups[0]!.cells[1]!;
    expect(Number(groups.continued) + Number(groups.dropoff)).toBeLessThanOrEqual(100);
  });

  it('prints counts and percentages in the locale, and English without one (CHART-4)', () => {
    // Intl puts a no-break space before German's percent sign.
    const nb = (text: string) => text.replace(/ (?=%)/g, '\u00a0');
    const de = funnelGeometry(SIGNUP, { locale: 'de' });
    expect(
      de.steps.map((step) =>
        [step.value, step.fromPrevious, step.fromStart, step.dropped].map((cell) =>
          cell.replace(/\u00a0/g, ' '),
        ),
      ),
    ).toEqual([
      ['4.820', '—', '100,0 %', '2.890'],
      ['1.930', '40,0 %', '40,0 %', '720'],
      ['1.210', '62,7 %', '25,1 %', '606'],
      ['604', '49,9 %', '12,5 %', '—'],
    ]);
    expect(de.steps[1]!.conversion).toBe(nb('40,0 % of previous step'));
    // Sizes are geometry, never localized.
    expect(de.steps[1]!.size).toBe('40.0');
    const grouped = funnelGeometry(SIGNUP, {
      locale: 'de',
      groups: [{ name: 'G', values: [2000, 800, 400, 100] }],
    });
    expect(grouped.groups[0]!.cells.map((cell) => cell.text)).toEqual(
      ['100,0 % · 2.000', '40,0 % · 800', '20,0 % · 400', '5,0 % · 100'].map(nb),
    );
    expect(funnelGeometry(SIGNUP).steps[1]!.fromStart).toBe('40.0%');
  });

  it('never prints an exponent or Infinity for a huge ratio (CHART-9)', () => {
    const huge = funnelGeometry([
      { label: 'a', value: 0.001 },
      { label: 'b', value: 1e300 },
    ]).steps[1]!;
    expect(huge.fromPrevious).not.toMatch(/e\+|Infinity/);
    expect(huge.fromPrevious).toMatch(/^\d+\.\d%$/);
    const overflow = funnelGeometry([
      { label: 'a', value: 1e-300 },
      { label: 'b', value: 1e300 },
    ]).steps[1]!;
    expect(overflow.fromPrevious).toBe('—');
    expect(Number(overflow.size)).toBeLessThanOrEqual(100);
  });

  it('skips groups that are not objects and treats a missing values array as missing (CHART-11)', () => {
    const run = () =>
      funnelGeometry([{ label: 'a', value: 1 }], {
        groups: [{ name: 'g' } as unknown as { name: string; values: number[] }, null as never],
      });
    expect(run).not.toThrow();
    const { groups } = run();
    expect(groups).toHaveLength(1);
    expect(groups[0]!.cells.map((cell) => cell.text)).toEqual(['— · —']);
    expect(groups[0]!.summary).toBe('— · —');
  });
});
