/**
 * Chart geometry for #169 and #170 (D-069, D-070): pattern fills, direct
 * labels, interactive marks, and a bar chart's threshold and band. Each is
 * only in the geometry when its option is set, so the shared vectors in
 * chart.test.ts stay as they were.
 */
import vectors from './fixtures/chart-vectors.json';
import { CHART_PATTERNS, CHART_STRINGS, chartGeometry, type ChartOptions } from '../src/data/chart';

const BUCKETS = [
  '0–9',
  '10–19',
  '20–29',
  '30–39',
  '40–49',
  '50–59',
  '60–69',
  '70–79',
  '80–89',
  '90–99',
];
const SCORES = [
  { name: 'Sessions', data: [14200, 4100, 2300, 1500, 1100, 900, 412, 1310, 2900, 5660] },
];
const BROWSERS = ['Chrome', 'Safari', 'Firefox', 'Edge'];
const VISITORS = [{ name: 'Visitors', data: [8100, 5230, 1900, 1200] }];

describe('the additions stay out of charts that do not use them', () => {
  it.each(vectors.geometry.map((vector) => [vector.name, vector] as const))(
    'adds no field to %s',
    (_, vector) => {
      const geometry = chartGeometry(vector.series, vector.options as ChartOptions);
      for (const key of ['patterns', 'directLabels', 'dimension', 'threshold', 'band']) {
        expect(geometry).not.toHaveProperty(key);
      }
      expect(JSON.stringify(geometry)).not.toMatch(/"pattern"|"category"|"pressed"|"tabIndex"/);
    },
  );

  it('translates the select hint', () => {
    expect(CHART_STRINGS.selectHint).toBe('Press Enter to filter by {dimension}.');
    const geometry = chartGeometry(VISITORS, {
      labels: BROWSERS,
      dimension: 'Navigateur',
      strings: { selectHint: 'Entrée pour filtrer par {dimension}.' },
    });
    expect(geometry.marks[0]!.label).toBe('Chrome: 8,100. Entrée pour filtrer par Navigateur.');
  });
});

describe('patterns (#170)', () => {
  it('lists the palette order: series 2 to 6', () => {
    expect(CHART_PATTERNS).toEqual([2, 3, 4, 5, 6]);
  });

  it('fills area series 2 on, keys the legend and lists the defs', () => {
    const geometry = chartGeometry(
      [
        { name: 'Desktop', data: [3, 4, 5] },
        { name: 'Mobile', data: [2, 3, 4] },
        { name: 'Tablet', data: [1, 1, 2] },
      ],
      { type: 'area', labels: ['a', 'b', 'c'], patterns: true },
    );
    expect(geometry.areas.map((area) => area.pattern)).toEqual([undefined, 2, 3]);
    expect(geometry.legend.map((item) => item.pattern)).toEqual([undefined, 2, 3]);
    expect(geometry.patterns).toEqual([2, 3]);
  });

  it('leaves line charts unpatterned: lines are not filled', () => {
    const geometry = chartGeometry(
      [
        { name: 'A', data: [1, 2] },
        { name: 'B', data: [2, 1] },
      ],
      { type: 'line', labels: ['a', 'b'], patterns: true },
    );
    expect(geometry).not.toHaveProperty('patterns');
    expect(geometry.legend.every((item) => item.pattern === undefined)).toBe(true);
  });

  it('fills donut slices after the first, cycling with the colors', () => {
    const labels = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const geometry = chartGeometry([1, 1, 1, 1, 1, 1, 1], {
      type: 'donut',
      labels,
      patterns: true,
    });
    expect(geometry.marks.map((mark) => mark.pattern)).toEqual([
      undefined,
      2,
      3,
      4,
      5,
      6,
      undefined,
    ]);
    expect(geometry.legend.map((item) => item.pattern)).toEqual([
      undefined,
      2,
      3,
      4,
      5,
      6,
      undefined,
    ]);
    expect(geometry.patterns).toEqual([2, 3, 4, 5, 6]);
  });

  it('keeps the comparison key dashed, not patterned', () => {
    const geometry = chartGeometry(
      [
        { name: 'Now', data: [1, 2] },
        { name: 'Before', data: [2, 1], comparison: true },
      ],
      { type: 'bar', labels: ['a', 'b'], patterns: true },
    );
    expect(geometry.legend.map((item) => [item.comparison ?? false, item.pattern])).toEqual([
      [false, undefined],
      [true, undefined],
    ]);
    expect(geometry).not.toHaveProperty('patterns');
  });
});

describe('direct labels (#170)', () => {
  it("labels each series' last point with its name and value, apart from each other", () => {
    const geometry = chartGeometry(
      [
        { name: 'Desktop', data: [10, 20, 30] },
        { name: 'Mobile', data: [12, 21, 30] },
        { name: 'Tablet', data: [1, 2, null] },
      ],
      { type: 'line', labels: ['a', 'b', 'c'], directLabels: true },
    );
    expect(geometry.value).toBeNull();
    const labels = geometry.directLabels!;
    expect(labels.map((label) => [label.series, label.text, label.anchor])).toEqual([
      [1, 'Desktop 30', 'end'],
      [2, 'Mobile 30', 'end'],
      [3, 'Tablet 2', 'middle'],
    ]);
    // Desktop and Mobile end on the same value: the second moves down a line (14 units).
    expect(Number(labels[1]!.y) - Number(labels[0]!.y)).toBeGreaterThanOrEqual(14);
  });

  it('uses the value alone for one series, and anchors a first-point label at its start', () => {
    const geometry = chartGeometry([5, null, null], {
      type: 'area',
      labels: ['a', 'b', 'c'],
      title: 'Sessions',
      directLabels: true,
    });
    expect(geometry.directLabels).toEqual([
      expect.objectContaining({ series: 1, text: '5', anchor: 'start' }),
    ]);
  });

  it('labels every vertical bar with its value, below a negative one', () => {
    const geometry = chartGeometry([4, -2, null], {
      type: 'bar',
      labels: ['a', 'b', 'c'],
      directLabels: true,
    });
    expect(geometry.value).toBeNull();
    const [up, down] = geometry.directLabels!;
    expect([up!.text, down!.text]).toEqual(['4', '-2']);
    expect(geometry.directLabels).toHaveLength(2);
    const zero = Number(geometry.ticks.find((tick) => tick.label === '0')!.y);
    expect(Number(up!.y)).toBeLessThan(zero);
    expect(Number(down!.y)).toBeGreaterThan(zero);
  });
});

describe('interactive marks (#170)', () => {
  it('makes bars buttons with one tab stop and the hint in their names', () => {
    const geometry = chartGeometry(VISITORS, { labels: BROWSERS, dimension: 'Browser' });
    expect(geometry.dimension).toBe('Browser');
    expect(geometry.marks.map((mark) => [mark.category, mark.pressed, mark.tabIndex])).toEqual([
      ['Chrome', false, 0],
      ['Safari', false, -1],
      ['Firefox', false, -1],
      ['Edge', false, -1],
    ]);
    expect(geometry.marks[1]!.label).toBe('Safari: 5,230. Press Enter to filter by Browser.');
  });

  it('presses the selected categories, by label or index, and puts the tab stop on the first', () => {
    const geometry = chartGeometry(VISITORS, {
      labels: BROWSERS,
      dimension: 'Browser',
      selected: ['Firefox', 3],
    });
    expect(geometry.marks.map((mark) => [mark.pressed, mark.tabIndex])).toEqual([
      [false, -1],
      [false, -1],
      [true, 0],
      [true, -1],
    ]);
  });

  it('makes donut slices buttons', () => {
    const geometry = chartGeometry([7412, 9806, 1000], {
      type: 'donut',
      labels: ['Mobile', 'Desktop', 'Tablet'],
      dimension: 'Device',
    });
    expect(geometry.marks.map((mark) => mark.category)).toEqual(['Mobile', 'Desktop', 'Tablet']);
    expect(geometry.marks[0]!.label).toBe('Mobile: 7,412, 40.7%. Press Enter to filter by Device.');
  });

  it('never makes the Other row a filter, but keeps it in the arrow order', () => {
    const geometry = chartGeometry([{ name: 'Visitors', data: [6912, 4105, 2388, 1640] }], {
      type: 'bar',
      orientation: 'horizontal',
      labels: ['google.com', 'Direct', 'newsletter', 'linkedin.com'],
      limit: 2,
      dimension: 'Source',
    });
    expect(geometry.rows!.map((row) => [row.category, row.tabIndex])).toEqual([
      ['google.com', 0],
      ['Direct', -1],
      [undefined, -1],
    ]);
    expect(geometry.rows![2]!.label).not.toContain('Press Enter');
  });

  it('ignores the dimension on time charts and the heatmap', () => {
    for (const type of ['line', 'area', 'heatmap'] as const) {
      const geometry = chartGeometry(VISITORS, { type, labels: BROWSERS, dimension: 'Day' });
      expect(geometry).not.toHaveProperty('dimension');
      expect(JSON.stringify(geometry)).not.toMatch(/"category"|"pressed"/);
    }
  });

  it('ignores an empty dimension', () => {
    const geometry = chartGeometry(VISITORS, { labels: BROWSERS, dimension: '' });
    expect(geometry).not.toHaveProperty('dimension');
  });
});

describe('threshold and band (#169)', () => {
  const options: ChartOptions = {
    type: 'bar',
    labels: BUCKETS,
    threshold: {
      at: '70–79',
      label: 'Threshold 70',
      below: 'Counted as human',
      above: 'Counted as bot',
    },
    band: { start: '60–69', label: 'Borderline 60–69' },
  };

  it('colors the bars from the threshold on as series 2, and names their side', () => {
    const geometry = chartGeometry(SCORES, options);
    expect(geometry.marks.map((mark) => mark.series)).toEqual([1, 1, 1, 1, 1, 1, 1, 2, 2, 2]);
    expect(geometry.marks[7]!.label).toBe('70–79: 1,310, Counted as bot');
    expect(geometry.marks[0]!.label).toBe('0–9: 14,200, Counted as human');
  });

  it('draws the line at the start of its category, with its label in a row above the plot', () => {
    const geometry = chartGeometry(SCORES, options);
    const plain = chartGeometry(SCORES, { type: 'bar', labels: BUCKETS });
    const slot = (520 - 48) / 10;
    expect(geometry.threshold).toEqual({
      x: (40 + 7 * slot).toFixed(1),
      top: '12.0',
      bottom: '196.0',
      label: 'Threshold 70',
      labelY: '24.0',
    });
    // The plot moves down by the label row.
    expect(geometry.ticks[geometry.ticks.length - 1]!.y).toBe('28.0');
    expect(plain.ticks[plain.ticks.length - 1]!.y).toBe('12.0');
  });

  it('outlines the band and names both sides and the band in the legend', () => {
    const geometry = chartGeometry(SCORES, { ...options, patterns: true });
    const slot = (520 - 48) / 10;
    expect(geometry.band).toEqual({
      x: (40 + 6 * slot).toFixed(1),
      y: '28.0',
      width: slot.toFixed(1),
      height: '168.0',
      label: 'Borderline 60–69',
    });
    expect(geometry.legend).toEqual([
      { name: 'Counted as human', series: 1, value: null },
      { name: 'Counted as bot', series: 2, value: null, pattern: 2 },
      { name: 'Borderline 60–69', series: 0, value: null, band: true },
    ]);
    expect(geometry.marks.map((mark) => mark.pattern ?? 0)).toEqual([0, 0, 0, 0, 0, 0, 0, 2, 2, 2]);
    expect(geometry.patterns).toEqual([2]);
  });

  it('takes an index, needs no label row without a label, and keeps the legend without names', () => {
    const geometry = chartGeometry(SCORES, { type: 'bar', labels: BUCKETS, threshold: { at: 7 } });
    expect(geometry.threshold!.label).toBe('');
    expect(geometry.ticks[geometry.ticks.length - 1]!.y).toBe('12.0');
    expect(geometry.legend).toEqual([]);
    expect(geometry.marks[7]!.label).toBe('70–79: 1,310');
  });

  it('ignores a threshold or band off the axis, and on other chart types', () => {
    expect(
      chartGeometry(SCORES, {
        type: 'bar',
        labels: BUCKETS,
        threshold: { at: 'nope' },
        band: { start: 99 },
      }),
    ).not.toHaveProperty('threshold');
    for (const type of ['line', 'area', 'donut', 'heatmap'] as const) {
      const geometry = chartGeometry(SCORES, { ...options, type });
      expect(geometry).not.toHaveProperty('threshold');
      expect(geometry).not.toHaveProperty('band');
    }
    const rows = chartGeometry(SCORES, { ...options, orientation: 'horizontal' });
    expect(rows).not.toHaveProperty('threshold');
  });

  it('orders a reversed band and leaves a band without a label out of the legend', () => {
    const geometry = chartGeometry(SCORES, {
      type: 'bar',
      labels: BUCKETS,
      band: { start: 8, end: 6 },
    });
    const slot = (520 - 48) / 10;
    expect(geometry.band!.x).toBe((40 + 6 * slot).toFixed(1));
    expect(geometry.band!.width).toBe((3 * slot).toFixed(1));
    expect(geometry.legend).toEqual([]);
  });
});

describe('review fixes (#169, #170)', () => {
  it('reads a selected number as an index and a string as a label', () => {
    const geometry = chartGeometry([1, 2, 3, 4, 5], {
      labels: ['1', '2', '3', '4', '5'],
      dimension: 'Bucket',
      selected: ['3'],
    });
    expect(geometry.marks.map((mark) => mark.pressed)).toEqual([false, false, true, false, false]);
    const byIndex = chartGeometry([1, 2, 3, 4, 5], {
      labels: ['1', '2', '3', '4', '5'],
      dimension: 'Bucket',
      selected: [3],
    });
    expect(byIndex.marks.map((mark) => mark.pressed)).toEqual([false, false, false, true, false]);
  });

  it('keeps direct labels of many series inside the plot', () => {
    const series = Array.from({ length: 6 }, (_, i) => ({ name: `S${i}`, data: [5, 0.01 * i] }));
    const geometry = chartGeometry(series, {
      type: 'line',
      labels: ['a', 'b'],
      directLabels: true,
    });
    const ys = geometry.directLabels!.map((label) => Number(label.y)).sort((a, b) => a - b);
    expect(ys[ys.length - 1]).toBeLessThanOrEqual(220 - 24 - 2);
    for (let i = 1; i < ys.length; i += 1) expect(ys[i]! - ys[i - 1]!).toBeGreaterThanOrEqual(14);
  });

  it('keeps a label apart from one an earlier run moved', () => {
    const labels = Array.from({ length: 9 }, (_, i) => `d${i}`);
    const geometry = chartGeometry(
      [
        { name: 'Desktop visitors', data: [5] },
        { name: 'Mobile visitors', data: [null, 4.9] },
        { name: 'Tablet visitors', data: [null, null, 4.62] },
      ],
      { type: 'line', labels, directLabels: true },
    );
    const placed = geometry.directLabels!;
    for (const a of placed) {
      for (const b of placed) {
        if (a === b || Math.abs(Number(a.x) - Number(b.x)) >= 80) continue;
        expect(Math.abs(Number(a.y) - Number(b.y))).toBeGreaterThanOrEqual(14);
      }
    }
  });

  it('keeps every direct label in the viewBox when the plot is too short for them', () => {
    const series = Array.from({ length: 6 }, (_, i) => ({ name: `S${i}`, data: [5, 5] }));
    const geometry = chartGeometry(series, {
      type: 'line',
      labels: ['a', 'b'],
      height: 60,
      directLabels: true,
    });
    const { height } = geometry;
    expect(height).toBe(60);
    for (const label of geometry.directLabels!) {
      expect(Number(label.y)).toBeGreaterThanOrEqual(10);
      expect(Number(label.y)).toBeLessThanOrEqual(height);
    }
  });

  it('uses the room above the plot before compressing direct labels', () => {
    const labels = Array.from({ length: 9 }, (_, i) => `d${i}`);
    const geometry = chartGeometry(
      [
        { name: 'A', data: [0] },
        { name: 'B', data: [null, null, 0] },
        { name: 'C', data: [null, 0] },
        { name: 'D', data: [5, null, null, 0] },
      ],
      { type: 'line', labels, height: 60, directLabels: true },
    );
    const placed = geometry.directLabels!;
    for (const a of placed) {
      expect(Number(a.y)).toBeGreaterThanOrEqual(10);
      expect(Number(a.y)).toBeLessThanOrEqual(60);
      for (const b of placed) {
        if (a === b || Math.abs(Number(a.x) - Number(b.x)) >= 80) continue;
        expect(Math.abs(Number(a.y) - Number(b.y))).toBeGreaterThanOrEqual(14);
      }
    }
  });

  it('only keeps labels apart that are near each other in x', () => {
    const geometry = chartGeometry(
      [
        { name: 'A', data: [5, 5, 5, 5] },
        { name: 'B', data: [5, null, null, null] },
      ],
      { type: 'line', labels: ['a', 'b', 'c', 'd'], directLabels: true },
    );
    const [a, b] = geometry.directLabels!;
    expect(a!.y).toBe(b!.y);
  });

  it("drops a bar's value below the threshold label row, and a negative bar's label stays in the plot", () => {
    const geometry = chartGeometry([1, 2, 10, 3], {
      labels: ['a', 'b', 'c', 'd'],
      threshold: { at: 'c', label: 'Threshold 70' },
    });
    expect(Number(geometry.value!.y)).toBeGreaterThan(Number(geometry.threshold!.labelY));
    const negative = chartGeometry([-10, 5], { labels: ['a', 'b'], directLabels: true });
    expect(Number(negative.directLabels![0]!.y)).toBeLessThanOrEqual(220 - 24 - 2);
  });

  it('recolors past the threshold only when the legend names that side, and keys tooltips to it', () => {
    const plain = chartGeometry([1, 2, 3], {
      labels: ['a', 'b', 'c'],
      threshold: { at: 'b', label: 'Line' },
    });
    expect(plain.marks.map((mark) => mark.series)).toEqual([1, 1, 1]);
    const compared = chartGeometry(
      [
        { name: 'Now', data: [1, 2, 3] },
        { name: 'Before', data: [1, 1, 1], comparison: true },
      ],
      { labels: ['a', 'b', 'c'], threshold: { at: 'b', above: 'Bots' } },
    );
    expect(compared.marks.map((mark) => mark.rows![0]!.series)).toEqual([1, 2, 2]);
  });

  it('never makes a mark without a category label a filter', () => {
    const geometry = chartGeometry([1, 2, 3], { labels: ['a', 'b'], dimension: 'Letter' });
    expect(geometry.marks.map((mark) => mark.category)).toEqual(['a', 'b', undefined]);
  });
});

describe('target size (CHART-1)', () => {
  const thirty = Array.from({ length: 30 }, (_, i) => i);

  it('widens interactive bar charts so bar centers are a target apart', () => {
    const geometry = chartGeometry(thirty, { type: 'bar', dimension: 'Day' });
    expect(geometry.width).toBeGreaterThanOrEqual(48 + 30 * 24);
    const centers = geometry.marks.map((mark) => Number(mark.anchorX));
    for (let i = 1; i < centers.length; i += 1) {
      expect(centers[i]! - centers[i - 1]!).toBeGreaterThanOrEqual(24 - 0.1);
    }
  });

  it('leaves the width alone without a dimension, or when the bars already fit', () => {
    expect(chartGeometry(thirty, { type: 'bar' }).width).toBe(520);
    expect(chartGeometry(thirty, { type: 'line', dimension: 'Day' }).width).toBe(520);
    expect(chartGeometry(VISITORS, { labels: BROWSERS, dimension: 'Browser' }).width).toBe(520);
  });
});
