/**
 * Chart 1.1 geometry (#164 to #168): the comparison series and its tooltip
 * rows, annotations, data gaps, the processing tail, unusual days and their
 * usual range, horizontal bars with an Other row, and the heatmap. Each
 * addition is only in the geometry when it's used, so the shared vectors in
 * chart.test.ts stay as they were.
 */
import vectors from './fixtures/chart-vectors.json';
import {
  CHART_CLUSTER_DISTANCE,
  CHART_LABEL_CHAR_WIDTH,
  CHART_STRINGS,
  chartChange,
  chartGeometry,
  chartSeries,
  formatChartLabel,
  type ChartOptions,
} from '../src/data/chart';

const DAYS = ['Mon 1', 'Tue 2', 'Wed 3', 'Thu 4', 'Fri 5'];

describe('chart additions stay out of charts that do not use them', () => {
  it.each(vectors.geometry.map((vector) => [vector.name, vector] as const))(
    'adds no field to %s',
    (_, vector) => {
      const geometry = chartGeometry(vector.series, vector.options as ChartOptions);
      for (const key of [
        'orientation',
        'comparison',
        'rows',
        'annotations',
        'gaps',
        'processing',
        'expected',
        'anomalies',
        'rowLabels',
        'scale',
      ]) {
        expect(geometry).not.toHaveProperty(key);
      }
      expect(JSON.stringify(geometry)).not.toMatch(/"comparison"|"step"|"row":/);
    },
  );
});

describe('comparison series (#164)', () => {
  const current = { name: '1 – 5 Dec', data: [10, 20, 30, null, 50] };
  const previous = {
    name: '24 – 28 Nov',
    data: [12, 0, 25, 40, null],
    comparison: true,
    labels: ['Mon 24', 'Tue 25', 'Wed 26', 'Thu 27', 'Fri 28'],
  };

  it('normalizes the flag and its own labels, only on the comparison', () => {
    expect(chartSeries([current, previous])).toEqual([
      { name: '1 – 5 Dec', data: [10, 20, 30, null, 50] },
      {
        name: '24 – 28 Nov',
        data: [12, 0, 25, 40, null],
        comparison: true,
        labels: ['Mon 24', 'Tue 25', 'Wed 26', 'Thu 27', 'Fri 28'],
      },
    ]);
    expect(chartSeries([{ name: 'A', data: [1], labels: ['x'] }])).toEqual([
      { name: 'A', data: [1] },
    ]);
  });

  it('draws it dashed beside the series, keyed in the legend, never as series 2', () => {
    const geometry = chartGeometry([current, previous], { type: 'line', labels: DAYS });
    expect(geometry.legend).toEqual([
      { name: '1 – 5 Dec', series: 1, value: null },
      { name: '24 – 28 Nov', series: 0, value: null, comparison: true },
    ]);
    expect(geometry.lines).toHaveLength(1);
    expect(geometry.areas).toEqual([]);
    expect(geometry.comparison?.name).toBe('24 – 28 Nov');
    // Lined up by index (day offset), broken where its own data is missing.
    expect(geometry.comparison?.line).toMatch(
      /^M40\.0,[\d.]+ L158\.0,[\d.]+ L276\.0,[\d.]+ L394\.0,/,
    );
    expect(geometry.comparison?.line).not.toContain('512.0');
    expect(geometry.points[0]!.dots).toEqual([
      { series: 1, cx: '40.0', cy: expect.any(String) },
      { series: 0, cx: '40.0', cy: expect.any(String), comparison: true },
    ]);
  });

  it('counts its values on the axis, and has no area in an area chart', () => {
    const geometry = chartGeometry(
      [
        { name: 'Now', data: [1, 2] },
        { name: 'Before', data: [80, 90], comparison: true },
      ],
      { type: 'area' },
    );
    expect(geometry.ticks.at(-1)!.label).toBe('100');
    expect(geometry.areas).toHaveLength(1);
  });

  it('gives each category tooltip rows: the series, the comparison and the change', () => {
    const geometry = chartGeometry([current, previous], { type: 'line', labels: DAYS });
    expect(geometry.marks[0]).toMatchObject({
      title: '1 of 5',
      rows: [
        { name: 'Mon 1', value: '10', series: 1 },
        { name: 'Mon 24', value: '12', comparison: true },
        { name: 'Change', value: '-16.7%', change: true },
      ],
      body: 'Mon 1 10 · Mon 24 12 · Change -16.7%',
      label: '1 of 5: Mon 1 10, Mon 24 12, Change -16.7%',
    });
    expect(geometry.marks.map((mark) => mark.rows!.at(-1)!.value)).toEqual([
      '-16.7%',
      'New',
      '+20.0%',
      '—',
      '—',
    ]);
  });

  it('names rows by series and titles by category when the comparison has no dates', () => {
    const geometry = chartGeometry(
      [
        { name: 'Visitors', data: [5, 6] },
        { name: 'Previous', data: [4, 6], comparison: true },
      ],
      { type: 'line', labels: ['Mon', 'Tue'] },
    );
    expect(geometry.marks[1]).toMatchObject({
      title: 'Tue',
      rows: [
        { name: 'Visitors', value: '6' },
        { name: 'Previous', value: '6' },
        { name: 'Change', value: '0.0%' },
      ],
    });
  });

  it('adds the comparison, its dates and the change to the table', () => {
    const geometry = chartGeometry([current, previous], { type: 'line', labels: DAYS });
    expect(geometry.table.columns).toEqual([
      '',
      '1 – 5 Dec',
      'Compared with',
      '24 – 28 Nov',
      'Change',
    ]);
    expect(geometry.table.rows[1]).toEqual({ label: 'Tue 2', cells: ['20', 'Tue 25', '0', 'New'] });
  });

  it('draws a dashed outline per category on vertical bars', () => {
    const geometry = chartGeometry(
      [
        { name: 'Now', data: [10, 20] },
        { name: 'Before', data: [20, null], comparison: true },
      ],
      { type: 'bar', labels: ['A', 'B'] },
    );
    expect(geometry.comparison?.bars).toEqual([
      {
        index: 0,
        x: geometry.marks[0]!.x,
        y: expect.any(String),
        width: geometry.marks[0]!.width,
        height: expect.any(String),
      },
    ]);
    expect(geometry.marks[0]!.rows).toHaveLength(3);
  });

  it('is ignored by the donut and the heatmap', () => {
    for (const type of ['donut', 'heatmap'] as const) {
      const geometry = chartGeometry([current, previous], { type, labels: DAYS });
      expect(geometry).not.toHaveProperty('comparison');
      expect(geometry.table.columns).not.toContain('24 – 28 Nov');
    }
  });

  it('prints the change with one decimal and a sign', () => {
    expect(chartChange(1131, 605)).toBe('+86.9%');
    expect(chartChange(5, 10)).toBe('-50.0%');
    expect(chartChange(10, -5)).toBe('+300.0%');
    expect(chartChange(10.0001, 10)).toBe('0.0%');
    expect(chartChange(3, 0)).toBe('New');
    expect(chartChange(0, 0)).toBe('0.0%');
    expect(chartChange(null, 4)).toBe('—');
    expect(chartChange(4, null, { missing: 'n/a' })).toBe('n/a');
  });
});

describe('annotations (#165)', () => {
  const options: ChartOptions = {
    type: 'line',
    labels: DAYS,
    annotations: [
      { id: 'deploy', at: 'Wed 3', title: 'Deploy 2.4', kind: 'deploy' },
      { at: 0, end: 'Tue 2', title: 'Newsletter', kind: 'campaign' },
      { at: 4, title: 'Goal edited' },
      { at: 'Sun 7', title: 'Off the axis' },
    ],
  };

  it('numbers markers in date order above the plot, and moves the plot down for them', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3, 4, 5] }], options);
    expect(geometry.ticks.at(-1)!.y).toBe('36.0');
    expect(geometry.annotations!.markers).toEqual([
      expect.objectContaining({
        ids: ['1'],
        text: '1',
        cluster: false,
        kind: 'campaign',
        cx: '40.0',
        cy: '24.0',
        title: 'Mon 1 – Tue 2',
        body: 'Newsletter',
        label: 'Annotation 1, Mon 1 – Tue 2: Newsletter',
      }),
      expect.objectContaining({ ids: ['deploy'], text: '2', kind: 'deploy', title: 'Wed 3' }),
      expect.objectContaining({ ids: ['2'], text: '3', kind: null, cx: '512.0' }),
    ]);
    expect(geometry.annotations!.lines.map((line) => line.x)).toEqual(['40.0', '276.0', '512.0']);
    expect(geometry.annotations!.ranges).toEqual([
      { x: '40.0', y: '36.0', width: '118.0', height: '160.0' },
    ]);
    expect(geometry.table.columns.at(-1)).toBe('Annotations');
    expect(geometry.table.rows.map((row) => row.cells.at(-1))).toEqual(['1', '', '2', '', '3']);
  });

  it('clusters markers closer than 16 units into one badge with their count', () => {
    const geometry = chartGeometry([{ name: 'V', data: Array.from({ length: 60 }, () => 1) }], {
      type: 'line',
      annotations: [
        { id: 'a', at: 10, title: 'First' },
        { id: 'b', at: 11, title: 'Second' },
        { id: 'c', at: 30, title: 'Third' },
      ],
    });
    const [cluster, single] = geometry.annotations!.markers;
    expect(cluster).toMatchObject({
      ids: ['a', 'b'],
      text: '2',
      cluster: true,
      kind: null,
      body: 'First; Second',
      label: '2 annotations, 11 – 12: First; Second',
    });
    expect(single).toMatchObject({ ids: ['c'], text: '3', cluster: false });
  });

  it('puts bar ranges on the slots, and translates through strings', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3, 4] }], {
      type: 'bar',
      labels: ['A', 'B', 'C', 'D'],
      annotations: [{ at: 1, end: 2, title: 'Sale' }],
      strings: { annotation: 'Nota {number}: {title}', annotationsColumn: 'Notas' },
    });
    // From the first slot's start to the last slot's end.
    expect(geometry.annotations!.ranges[0]).toEqual({
      x: '158.0',
      y: '36.0',
      width: '236.0',
      height: '160.0',
    });
    expect(geometry.annotations!.markers[0]!.label).toBe('Nota 1: Sale');
    expect(geometry.table.columns.at(-1)).toBe('Notas');
  });
});

describe('data gaps and the processing tail (#165)', () => {
  it('breaks the line across a gap and hatches from the last point to the next', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3, 4, 5] }], {
      type: 'line',
      labels: DAYS,
      gaps: [{ start: 'Tue 2', end: 2 }],
    });
    expect(geometry.lines[0]!.d).toBe(
      `M40.0,${geometry.points[0]!.dots[0]!.cy} M394.0,${geometry.points[1]!.dots[0]!.cy} L512.0,${geometry.points[2]!.dots[0]!.cy}`,
    );
    expect(geometry.gaps).toEqual([{ x: '40.0', y: '12.0', width: '354.0', height: '184.0' }]);
    expect(geometry.table.rows[1]!.cells).toEqual(['']);
  });

  it('draws still-processing data as a dotted tail over a hatched band', () => {
    const geometry = chartGeometry(
      [
        { name: 'A', data: [1, 2, 3, 4, 5] },
        { name: 'B', data: [5, 4, 3, 2, 1] },
      ],
      { type: 'line', labels: DAYS, processing: 'Thu 4' },
    );
    expect(geometry.lines[0]!.d.split(' ')).toHaveLength(3);
    expect(geometry.processing!.tails).toEqual([
      { series: 1, d: expect.stringMatching(/^M276\.0,[\d.]+ L394\.0,[\d.]+ L512\.0,[\d.]+$/) },
      { series: 2, d: expect.stringMatching(/^M276\.0,/) },
    ]);
    expect(geometry.processing!.band).toEqual({
      x: '335.0',
      y: '12.0',
      width: '177.0',
      height: '184.0',
    });
  });
});

describe('the labeled value under a marker row', () => {
  it('moves below its point when it would rise into the markers, and stays above otherwise', () => {
    const marked = chartGeometry([{ name: 'V', data: [1, 10, 2] }], {
      type: 'line',
      anomalies: [{ at: 1 }],
    });
    const peak = Number(marked.points[1]!.dots[0]!.cy);
    expect(peak).toBe(36);
    expect(Number(marked.value!.y)).toBe(peak + 18);
    const low = chartGeometry([{ name: 'V', data: [1, 43, 2] }], {
      type: 'bar',
      annotations: [{ at: 0, title: 'A' }],
      height: 400,
    });
    expect(Number(low.value!.y)).toBeLessThan(Number(low.marks[1]!.y));
  });
});

describe('unusual days and the usual range (#165)', () => {
  const series = [{ name: 'Sessions', data: [900, 920, 1412, 940, 930] }];
  const expected = { low: [780, 780, 780, 780, 780], high: [960, 960, 960, 960, 960] };

  it('marks the day with a diamond above the plot and a ring on its point', () => {
    const geometry = chartGeometry(series, {
      type: 'area',
      labels: DAYS,
      anomalies: [{ id: 'spike', at: 2 }],
      expected,
    });
    const [anomaly] = geometry.anomalies!;
    expect(anomaly).toMatchObject({
      id: 'spike',
      index: 2,
      cx: '276.0',
      cy: '24.0',
      rings: [{ cx: '276.0', cy: geometry.points[2]!.dots[0]!.cy }],
      title: 'Unusual',
      label: 'Unusual: 1,412 on Wed 3. The usual range is 780 to 960.',
    });
    expect(geometry.expected).toMatch(/^M40\.0,[\d.]+ L158\.0,.* L40\.0,[\d.]+ Z$/);
    expect(geometry.table.rows.map((row) => row.cells.at(-1))).toEqual(['', '', 'Unusual', '', '']);
  });

  it('spans a run of days, takes its own label, and works without a usual range', () => {
    const geometry = chartGeometry(series, {
      type: 'line',
      labels: DAYS,
      anomalies: [
        { at: 1, end: 3 },
        { at: 4, label: 'Friday dropped' },
      ],
    });
    expect(geometry.anomalies![0]).toMatchObject({
      id: '0',
      cx: '276.0',
      // The run's peak, not its first day (CHART-6).
      label: 'Unusual: 1,412 on Tue 2 – Thu 4.',
    });
    expect(geometry.anomalies![0]!.rings).toHaveLength(3);
    expect(geometry.anomalies![1]!.label).toBe('Friday dropped');
    expect(geometry).not.toHaveProperty('expected');
  });

  it('breaks the usual range where it is missing, and counts it on the axis', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 1, 1] }], {
      type: 'line',
      expected: { low: [0, null, 0], high: [50, 50, 50] },
    });
    expect(geometry.expected!.match(/Z/g)).toHaveLength(2);
    expect(geometry.ticks.at(-1)!.label).toBe('50');
  });
});

describe('horizontal bars (#166)', () => {
  const sources = ['google.com', 'Direct', 'newsletter', 'linkedin.com', 'github.com', 'bing.com'];

  it('draws a row per category, sized against the longest, with a direct label', () => {
    const geometry = chartGeometry([{ name: 'Visitors', data: [6912, 4105, 2388] }], {
      type: 'bar',
      orientation: 'horizontal',
      labels: sources,
    });
    expect(geometry).toMatchObject({ type: 'bar', orientation: 'horizontal', marks: [] });
    expect(geometry.rows).toEqual([
      expect.objectContaining({ index: 0, title: 'google.com', value: '6,912', size: '100.0' }),
      expect.objectContaining({ index: 1, size: '59.4', label: 'Direct: 4,105' }),
      expect.objectContaining({ index: 2, size: '34.5' }),
      expect.objectContaining({ index: 3, title: 'linkedin.com', value: '', size: '0.0' }),
      expect.objectContaining({ index: 4 }),
      expect.objectContaining({ index: 5, label: 'bing.com: —' }),
    ]);
  });

  it('groups what is past the limit into an Other row, last', () => {
    const geometry = chartGeometry([{ name: 'Visitors', data: [60, 40, 20, 10, 5, 1] }], {
      type: 'bar',
      orientation: 'horizontal',
      labels: sources,
      limit: 4,
      strings: { other: 'Other ({count} sources)' },
    });
    expect(geometry.rows!.map((row) => [row.title, row.value, row.other ?? false])).toEqual([
      ['google.com', '60', false],
      ['Direct', '40', false],
      ['newsletter', '20', false],
      ['linkedin.com', '10', false],
      ['Other (2 sources)', '6', true],
    ]);
    expect(geometry.table.rows.at(-1)).toEqual({ label: 'Other (2 sources)', cells: ['6'] });
  });

  it('marks your own last category as Other, and ignores a limit that is not a count', () => {
    const geometry = chartGeometry([{ name: 'V', data: [3, 2, 1] }], {
      type: 'bar',
      orientation: 'horizontal',
      labels: ['a', 'b', 'Other (9)'],
      other: true,
      limit: 0,
    });
    expect(geometry.rows!.map((row) => row.other ?? false)).toEqual([false, false, true]);
  });

  it('outlines the comparison in the same track, with tooltip rows', () => {
    const geometry = chartGeometry(
      [
        { name: 'This period', data: [50, 30] },
        { name: 'Previous', data: [100, 0], comparison: true },
      ],
      { type: 'bar', orientation: 'horizontal', labels: ['a', 'b'] },
    );
    expect(geometry.rows!.map((row) => [row.size, row.comparisonSize])).toEqual([
      ['50.0', '100.0'],
      ['30.0', '0.0'],
    ]);
    expect(geometry.rows![1]!.rows!.at(-1)).toEqual({ name: 'Change', value: 'New', change: true });
    expect(geometry.legend.map((item) => item.comparison ?? false)).toEqual([false, true]);
    expect(geometry.table.columns).toEqual(['', 'This period', 'Previous', 'Change']);
  });

  it('keeps vertical bars for any other orientation', () => {
    const geometry = chartGeometry([1, 2], {
      orientation: 'sideways' as never,
    });
    expect(geometry).not.toHaveProperty('rows');
    expect(geometry.marks).toHaveLength(2);
  });
});

describe('heatmap (#168)', () => {
  const week = [
    { name: 'Mon', data: [0, 5, 10, null] },
    { name: 'Tue', data: [2, 4, 6, 8] },
  ];

  it('draws a cell per row and column on five equal steps of the ramp', () => {
    const geometry = chartGeometry(week, { type: 'heatmap', labels: ['0', '1', '2', '3'] });
    expect(geometry.type).toBe('heatmap');
    expect(geometry.marks.map((cell) => [cell.row, cell.index, cell.step])).toEqual([
      [0, 0, 1],
      [0, 1, 3],
      [0, 2, 5],
      [0, 3, 0],
      [1, 0, 2],
      [1, 1, 3],
      [1, 2, 4],
      [1, 3, 5],
    ]);
    expect(geometry.marks[3]).toMatchObject({ body: '—', label: 'Mon, 3: —' });
    expect(geometry.marks[0]).toMatchObject({
      x: '40.0',
      y: '20.0',
      width: '116.5',
      height: '28.0',
      shape: 'rect',
    });
    expect(geometry.height).toBe(82);
    expect(geometry.rowLabels).toEqual([
      { y: '38.0', label: 'Mon' },
      { y: '68.0', label: 'Tue' },
    ]);
    expect(geometry.scale).toEqual({
      steps: [
        { step: 1, from: '0', to: '2' },
        { step: 2, from: '2', to: '4' },
        { step: 3, from: '4', to: '6' },
        { step: 4, from: '6', to: '8' },
        { step: 5, from: '8', to: '10' },
      ],
      low: 'Fewer',
      high: 'More',
    });
    expect(geometry.table).toEqual({
      columns: ['', 'Mon', 'Tue'],
      rows: [
        { label: '0', cells: ['0', '2'] },
        { label: '1', cells: ['5', '4'] },
        { label: '2', cells: ['10', '6'] },
        { label: '3', cells: ['', '8'] },
      ],
    });
  });

  it('labels every 6th of 24 hours, and puts equal values in the middle step', () => {
    const hours = Array.from({ length: 24 }, (_, hour) => String(hour));
    const geometry = chartGeometry([{ name: 'Mon', data: hours.map(() => 7) }], {
      type: 'heatmap',
      labels: hours,
    });
    expect(geometry.categories.map((category) => category.label)).toEqual(['0', '6', '12', '18']);
    expect(new Set(geometry.marks.map((cell) => cell.step))).toEqual(new Set([3]));
    expect(geometry.marks[0]!.height).toBe('17.8');
  });

  it('draws an empty heatmap without failing', () => {
    const geometry = chartGeometry([], { type: 'heatmap' });
    expect(geometry.marks).toEqual([]);
    expect(geometry.scale!.steps[0]).toEqual({ step: 1, from: '', to: '' });
    expect(JSON.stringify(geometry)).not.toMatch(/NaN|Infinity/);
  });
});

describe('strings', () => {
  it('fills placeholders and leaves unknown ones', () => {
    expect(formatChartLabel('{count} of {total}', { count: 3 })).toBe('3 of {total}');
    expect(Object.keys(CHART_STRINGS)).toContain('anomalyRange');
  });
});

describe('review fixes', () => {
  it('ends a bar annotation range at the last slot edge, like a gap', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3, 4, 5] }], {
      type: 'bar',
      labels: ['a', 'b', 'c', 'd', 'e'],
      annotations: [{ at: 1, end: 3, title: 'Sale' }],
      gaps: [{ start: 1, end: 3 }],
    });
    expect(geometry.annotations!.ranges[0]!.width).toBe(geometry.gaps![0]!.width);
  });

  it('clusters from where the badge is drawn, so markers never overlap', () => {
    const geometry = chartGeometry([{ name: 'V', data: Array.from({ length: 30 }, () => 1) }], {
      type: 'line',
      annotations: [0, 1, 2].map((at) => ({ at, title: `A${at}` })),
    });
    const xs = geometry.annotations!.markers.map((marker) => Number(marker.cx));
    for (let i = 1; i < xs.length; i += 1) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(18);
  });

  it('puts unusual days in their own row above the annotations', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3] }], {
      type: 'line',
      annotations: [{ at: 0, title: 'A' }],
      anomalies: [{ at: 0, label: 7 as unknown as string }],
    });
    expect(geometry.anomalies![0]!.cy).toBe('24.0');
    expect(geometry.annotations!.markers[0]!.cy).toBe('48.0');
    expect(geometry.ticks.at(-1)!.y).toBe('60.0');
    // A label that isn't a string falls back to the built one.
    expect(geometry.anomalies![0]!.label).toBe('Unusual: 1 on .');
  });

  it('keeps huge values finite and drawn in horizontal bars', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1e308, 1e308, 1e308, 5] }], {
      type: 'bar',
      orientation: 'horizontal',
      limit: 1,
    });
    expect(JSON.stringify(geometry)).not.toMatch(/Infinity|NaN/);
    expect(geometry.rows![0]!.size).toBe('100.0');
  });

  it('merges what is past the limit into your own Other bucket, still last', () => {
    const geometry = chartGeometry([{ name: 'V', data: [50, 40, 30, 20, 100] }], {
      type: 'bar',
      orientation: 'horizontal',
      labels: ['a', 'b', 'c', 'd', 'Other (9)'],
      limit: 3,
      other: true,
    });
    expect(geometry.rows!.map((row) => [row.title, row.value, row.other ?? false])).toEqual([
      ['a', '50', false],
      ['b', '40', false],
      ['c', '30', false],
      ['Other (9)', '120', true],
    ]);
  });

  it('counts the usual range on the axis only where it is drawn', () => {
    const lone = chartGeometry([{ name: 'V', data: [1, 1] }], {
      type: 'line',
      expected: { low: [0, 0, 900] },
    });
    expect(lone.ticks.at(-1)!.label).toBe('1');
    const past = chartGeometry([{ name: 'V', data: [1, 1] }], {
      type: 'line',
      expected: { low: [0, 0, 0], high: [2, 2, 900] },
    });
    expect(past.ticks.at(-1)!.label).toBe('2');
  });

  it('names only the middle step of the scale when every heatmap value is equal', () => {
    const geometry = chartGeometry([{ name: 'Mon', data: [4, 4] }], { type: 'heatmap' });
    expect(geometry.scale!.steps.map((step) => step.from)).toEqual(['', '', '4', '', '']);
  });

  it('ignores inherited keys in placeholders', () => {
    expect(formatChartLabel('{constructor} {count}', { count: 2 })).toBe('{constructor} 2');
  });
});

describe('CodeRabbit review fixes', () => {
  it('clusters markers under one hit target (24 units) apart, and keeps them apart past it', () => {
    // 41 points across 472 units are 11.8 apart, so markers two points apart sit 23.6 apart;
    // with 39 points they sit 24.8 apart.
    const near = chartGeometry([{ name: 'V', data: Array.from({ length: 41 }, () => 1) }], {
      type: 'line',
      annotations: [
        { at: 0, title: 'A' },
        { at: 2, title: 'B' },
      ],
    });
    expect(near.annotations!.markers).toHaveLength(1);
    const far = chartGeometry([{ name: 'V', data: Array.from({ length: 39 }, () => 1) }], {
      type: 'line',
      annotations: [
        { at: 0, title: 'A' },
        { at: 2, title: 'B' },
      ],
    });
    expect(far.annotations!.markers).toHaveLength(2);
  });

  it('labels the axis from the current series, not a comparison given as points', () => {
    const geometry = chartGeometry(
      [
        {
          name: 'Before',
          comparison: true,
          data: [
            { x: 'Nov 1', y: 1 },
            { x: 'Nov 2', y: 2 },
          ],
        },
        {
          name: 'Now',
          data: [
            { x: 'Dec 1', y: 3 },
            { x: 'Dec 2', y: 4 },
          ],
        },
      ],
      { type: 'line', annotations: [{ at: 'Dec 2', title: 'Deploy' }] },
    );
    expect(geometry.categories.map((category) => category.label)).toEqual(['Dec 1', 'Dec 2']);
    expect(geometry.annotations!.markers).toHaveLength(1);
  });

  it('counts only complete usual-range pairs on the axis', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 1, 1] }], {
      type: 'line',
      expected: { low: [0, null, 0], high: [2, 900, 2] },
    });
    expect(geometry.ticks.at(-1)!.label).toBe('2');
  });

  it('shades a lone usual-range category across its slot', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 1, 1] }], {
      type: 'line',
      expected: { low: [null, 0, null], high: [null, 2, null] },
    });
    const xs = [...geometry.expected!.matchAll(/[ML]([\d.]+),/g)].map((m) => Number(m[1]));
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0);
  });

  it('titles a cluster through its latest end', () => {
    const geometry = chartGeometry([{ name: 'V', data: Array.from({ length: 60 }, () => 1) }], {
      type: 'line',
      labels: Array.from({ length: 60 }, (_, i) => `d${i}`),
      annotations: [
        { at: 0, end: 5, title: 'Long' },
        { at: 1, title: 'Short' },
      ],
    });
    expect(geometry.annotations!.markers[0]!.title).toBe('d0 – d5');
  });

  it('moves coincident unusual-day diamonds apart so both stay reachable', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3] }], {
      type: 'line',
      anomalies: [
        { id: 'run', at: 0, end: 2 },
        { id: 'day', at: 1 },
      ],
    });
    const [run, day] = geometry.anomalies!.map((anomaly) => Number(anomaly.cx));
    expect(Math.abs(run! - day!)).toBeGreaterThanOrEqual(24);
  });

  it('gives a vertical bar with only a comparison value an empty tooltip target', () => {
    const geometry = chartGeometry(
      [
        { name: 'Now', data: [null, 5] },
        { name: 'Before', data: [20, 4], comparison: true },
      ],
      { type: 'bar', labels: ['A', 'B'] },
    );
    expect(geometry.marks[0]).toMatchObject({
      index: 0,
      empty: true,
      shape: 'rect',
      rows: [
        { name: 'Now', value: '—' },
        { name: 'Before', value: '20' },
        { name: 'Change', value: '—' },
      ],
    });
    expect(geometry.marks[1]).not.toHaveProperty('empty');
  });

  it("keeps the comparison's dates in a horizontal table", () => {
    const geometry = chartGeometry(
      [
        { name: 'Now', data: [5, 3] },
        { name: 'Before', data: [4, 2], comparison: true, labels: ['Nov 1', 'Nov 2'] },
      ],
      { type: 'bar', orientation: 'horizontal', labels: ['a', 'b'] },
    );
    expect(geometry.table.columns).toEqual(['', 'Now', 'Compared with', 'Before', 'Change']);
    expect(geometry.table.rows[1]!.cells).toEqual(['3', 'Nov 2', '2', '+50.0%']);
  });

  it('finds your Other bucket by the current categories, even when the comparison has more', () => {
    const geometry = chartGeometry(
      [
        { name: 'Now', data: [10, 2] },
        { name: 'Before', data: [8, 1, 4], comparison: true },
      ],
      { type: 'bar', orientation: 'horizontal', labels: ['A', 'Other'], other: true, limit: 1 },
    );
    expect(geometry.rows!.map((row) => [row.title, row.other ?? false])).toEqual([
      ['A', false],
      ['Other', true],
    ]);
    expect(geometry.rows![1]!.rows![1]!.value).toBe('5');
  });

  it('keeps heatmap cells drawn when the columns are narrow', () => {
    for (const [width, columns] of [
      [50, 2],
      [520, 300],
    ]) {
      const geometry = chartGeometry([{ name: 'Mon', data: Array(columns).fill(1) }], {
        type: 'heatmap',
        width,
      });
      for (const cell of geometry.marks) expect(Number(cell.width)).toBeGreaterThan(0);
    }
  });
});

describe('1.1 release review fixes', () => {
  it('names annotation markers with the date their tooltip shows (CHART-7)', () => {
    const labels = Array.from({ length: 40 }, (_, i) => `Day ${i + 1}`);
    const geometry = chartGeometry([{ name: 'V', data: labels.map(() => 1) }], {
      type: 'line',
      labels,
      annotations: [
        { at: 'Day 3', title: 'One' },
        { at: 'Day 4', title: 'Two' },
        { at: 'Day 30', title: 'Launch' },
      ],
    });
    const [cluster, single] = geometry.annotations!.markers;
    expect(cluster!.label).toBe('2 annotations, Day 3 – Day 4: One; Two');
    expect(cluster!.label).toContain(cluster!.title);
    expect(single!.label).toBe('Annotation 3, Day 30: Launch');
    expect(single!.label).toContain(single!.title);
  });

  it('keeps unusual-day diamonds at the end inside the plot, 24 apart (CHART-8)', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3, 4, 5] }], {
      type: 'line',
      labels: DAYS,
      anomalies: [{ at: 4 }, { at: 4 }, { at: 4 }],
    });
    const xs = geometry.anomalies!.map((anomaly) => Number(anomaly.cx)).sort((a, b) => a - b);
    for (const x of xs) expect(x).toBeLessThanOrEqual(geometry.width - 8);
    for (let i = 1; i < xs.length; i += 1) {
      expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(CHART_CLUSTER_DISTANCE);
    }
    for (const anomaly of geometry.anomalies!) expect(anomaly.anchorX).toBe(anomaly.cx);
  });

  it('clusters unusual-day diamonds too many to fit apart, as annotations do (CHART-8)', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3, 4, 5] }], {
      type: 'line',
      width: 160,
      labels: DAYS,
      anomalies: [0, 1, 2, 3, 4, 4, 4].map((at, i) => ({ id: `a${i}`, at })),
    });
    const markers = geometry.anomalies!;
    const xs = markers.map((anomaly) => Number(anomaly.cx));
    // Inside the plot (40 to 152), a hit target apart, every id still reachable.
    for (const x of xs) {
      expect(x).toBeGreaterThanOrEqual(40);
      expect(x).toBeLessThanOrEqual(geometry.width - 8);
    }
    for (let i = 1; i < xs.length; i += 1) {
      expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(CHART_CLUSTER_DISTANCE);
    }
    expect(markers.flatMap((anomaly) => anomaly.ids)).toEqual([
      'a0',
      'a1',
      'a2',
      'a3',
      'a4',
      'a5',
      'a6',
    ]);
    const cluster = markers.at(-1)!;
    expect(cluster).toMatchObject({
      id: 'a4',
      ids: ['a4', 'a5', 'a6'],
      cluster: true,
      index: 4,
      cx: '152.0',
      anchorX: '152.0',
      label: `Unusual: 5 on ${DAYS[4]}.`,
    });
    expect(cluster.rings).toHaveLength(1);
    expect(
      markers.slice(0, -1).every((anomaly) => !anomaly.cluster && anomaly.ids.length === 1),
    ).toBe(true);
  });

  it('names a cluster of different unusual days by each of them', () => {
    const geometry = chartGeometry([{ name: 'V', data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }], {
      type: 'line',
      width: 100,
      anomalies: [
        { id: 'x', at: 8 },
        { id: 'y', at: 9 },
        { id: 'z', at: 9 },
        { id: 'w', at: 7 },
      ],
    });
    const markers = geometry.anomalies!;
    for (const anomaly of markers) {
      expect(Number(anomaly.cx)).toBeGreaterThanOrEqual(40);
      expect(Number(anomaly.cx)).toBeLessThanOrEqual(geometry.width - 8);
    }
    const all = markers.flatMap((anomaly) => anomaly.ids).sort();
    expect(all).toEqual(['w', 'x', 'y', 'z']);
    const cluster = markers.find((anomaly) => anomaly.cluster)!;
    expect(cluster.label.split('. ').length).toBeGreaterThan(1);
  });

  it('never prints an exponent or Infinity for a change (CHART-9)', () => {
    expect(chartChange(1e308, -1e308)).toBe('—');
    expect(chartChange(1e30, 1)).not.toMatch(/e/);
    expect(chartChange(1e30, 1)).toMatch(/^\+\d+\.0%$/);
    expect(chartChange(110, 100)).toBe('+10.0%');
    expect(chartChange(100, 100)).toBe('0.0%');
    expect(chartChange(99.99, 100)).toBe('0.0%');
  });

  it('makes room for long heatmap row labels inside the viewBox (CHART-10)', () => {
    const h = chartGeometry([{ name: 'Wednesday', data: [1, 2, 3] }], { type: 'heatmap' });
    expect(Number(h.tickX) - 'Wednesday'.length * CHART_LABEL_CHAR_WIDTH).toBeGreaterThanOrEqual(0);
    expect(Number(h.marks[0]!.x)).toBeGreaterThanOrEqual(Number(h.tickX) + 8);
    expect(Number(h.marks.at(-1)!.x) + Number(h.marks.at(-1)!.width)).toBeLessThanOrEqual(
      h.width - 8 + 0.1,
    );
    // Short names keep the 40-unit inset.
    const short = chartGeometry([{ name: 'Mon', data: [1, 2, 3] }], { type: 'heatmap' });
    expect(short.tickX).toBe('32.0');
  });
});
