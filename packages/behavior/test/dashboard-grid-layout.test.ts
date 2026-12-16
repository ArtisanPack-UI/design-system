/**
 * DashboardGrid's layout rules (#153): reading order, collisions that only
 * push down, the narrow-grid projection and packing a narrow edit back into
 * the wide layout.
 */
import {
  DASHBOARD_SIZES,
  dashboardColumnCount,
  dashboardMove,
  dashboardNearestSize,
  dashboardNormalize,
  dashboardOrder,
  dashboardOverlaps,
  dashboardPackBack,
  dashboardPlace,
  dashboardProject,
  dashboardPushDown,
  dashboardReadingOrder,
  dashboardRemove,
  dashboardReorder,
  dashboardResize,
  dashboardRows,
  dashboardSameLayout,
  dashboardStepSize,
  dashboardSupportedSizes,
  type DashboardItem,
  type DashboardLayout,
} from '../src/widgets/dashboard-grid/layout';

const item = (id: string, x: number, y: number, w: number, h: number, size?: string) =>
  ({ id, x, y, w, h, ...(size ? { size } : {}) }) as DashboardItem;

/** The layout as `id@x,y wxh` strings, in reading order. */
const cells = (layout: DashboardLayout) =>
  dashboardReadingOrder(layout).map((i) => `${i.id}@${i.x},${i.y} ${i.w}x${i.h}`);

const noOverlaps = (layout: DashboardLayout) =>
  layout.every((a, i) => layout.every((b, j) => i === j || !dashboardOverlaps(a, b)));

/** A 12-column dashboard: a row of three, a wide chart, then two halves. */
const sample = (): DashboardLayout => [
  item('revenue', 0, 0, 4, 4, 'm'),
  item('orders', 4, 0, 4, 4, 'm'),
  item('visitors', 8, 0, 4, 2),
  item('goals', 8, 2, 4, 2),
  item('chart', 0, 4, 12, 4, 'xl'),
  item('top', 0, 8, 6, 4, 'l'),
  item('recent', 6, 8, 6, 4, 'l'),
];

describe('reading order', () => {
  it('reads by row, then column, keeping ties in order', () => {
    const layout = [item('b', 4, 0, 1, 1), item('c', 0, 1, 1, 1), item('a', 0, 0, 1, 1)];
    expect(dashboardOrder(layout)).toEqual(['a', 'b', 'c']);
    expect(dashboardOrder([item('x', 0, 0, 1, 1), item('y', 0, 0, 1, 1)])).toEqual(['x', 'y']);
  });

  it('counts the rows filled', () => {
    expect(dashboardRows(sample())).toBe(12);
    expect(dashboardRows([])).toBe(0);
  });
});

describe('collisions', () => {
  it('only push down, keeping the moved widget where it lands', () => {
    const moved = dashboardMove(sample(), 'top', { x: 2, y: 0 });
    // top covers revenue's and orders' columns, so both go below it; chart
    // goes below them, and recent below chart.
    expect(cells(moved)).toEqual([
      'top@2,0 6x4',
      'visitors@8,0 4x2',
      'goals@8,2 4x2',
      'revenue@0,4 4x4',
      'orders@4,4 4x4',
      'chart@0,8 12x4',
      'recent@6,12 6x4',
    ]);
    expect(moved.find((i) => i.id === 'top')).toMatchObject({ x: 2, y: 0 });
    // Every other widget stays or moves down, never up or sideways.
    for (const before of sample()) {
      if (before.id === 'top') continue;
      const after = moved.find((i) => i.id === before.id)!;
      expect(after.x).toBe(before.x);
      expect(after.y).toBeGreaterThanOrEqual(before.y);
    }
    expect(noOverlaps(moved)).toBe(true);
  });

  it('place a widget with a new span from the same starting layout', () => {
    const placed = dashboardPlace(sample(), 'visitors', { x: 10, y: 0, w: 6, h: 4, size: 'l' });
    expect(placed.find((i) => i.id === 'visitors')).toMatchObject({
      x: 6,
      y: 0,
      w: 6,
      h: 4,
      size: 'l',
    });
    expect(noOverlaps(placed)).toBe(true);
    // Placing it back where it was restores the layout: nothing stays pushed.
    expect(dashboardPlace(sample(), 'visitors', { x: 8, y: 0 })).toEqual(sample());
  });

  it('push in a chain: what a pushed widget lands on moves down too', () => {
    const layout = [item('a', 0, 0, 2, 2), item('b', 0, 2, 2, 2), item('c', 0, 4, 2, 2)];
    // c lands on a, which goes below c and lands on b, which goes below a.
    expect(cells(dashboardMove(layout, 'c', { x: 0, y: 1 }))).toEqual([
      'c@0,1 2x2',
      'a@0,3 2x2',
      'b@0,5 2x2',
    ]);
  });

  it('keep a move inside the grid', () => {
    expect(dashboardMove(sample(), 'revenue', { x: 11, y: -3 })[0]).toMatchObject({ x: 8, y: 0 });
    expect(dashboardMove(sample(), 'nope', { x: 1, y: 1 })).toEqual(sample());
  });

  it('settle a layout that overlaps', () => {
    const settled = dashboardPushDown([item('a', 0, 0, 4, 2), item('b', 2, 1, 4, 2)]);
    expect(cells(settled)).toEqual(['a@0,0 4x2', 'b@2,2 4x2']);
  });
});

describe('sizes', () => {
  it('step through the supported sizes, smallest first', () => {
    const medium = item('w', 0, 0, 4, 4, 'm');
    expect(dashboardStepSize(DASHBOARD_SIZES, null, medium, 1)?.name).toBe('l');
    expect(dashboardStepSize(DASHBOARD_SIZES, null, medium, -1)?.name).toBe('s');
    expect(dashboardStepSize(DASHBOARD_SIZES, ['m', 'xl'], medium, 1)?.name).toBe('xl');
    expect(dashboardStepSize(DASHBOARD_SIZES, ['m', 'xl'], medium, -1)).toBeNull();
    // No named size: step from the nearest.
    expect(dashboardStepSize(DASHBOARD_SIZES, null, { w: 3, h: 3 }, 1)?.name).toBe('m');
    expect(dashboardSupportedSizes(DASHBOARD_SIZES, ['l', 's']).map((s) => s.name)).toEqual([
      's',
      'l',
    ]);
  });

  it('snap a dragged span to the nearest supported size', () => {
    expect(dashboardNearestSize(DASHBOARD_SIZES, null, { w: 5, h: 4 })?.name).toBe('m');
    expect(dashboardNearestSize(DASHBOARD_SIZES, null, { w: 10, h: 5 })?.name).toBe('xl');
    expect(dashboardNearestSize(DASHBOARD_SIZES, ['s'], { w: 10, h: 5 })?.name).toBe('s');
  });

  it('resize in place, shifting toward the start at the end of the grid, and push down', () => {
    const resized = dashboardResize(sample(), 'visitors', DASHBOARD_SIZES[2]!);
    expect(resized.find((i) => i.id === 'visitors')).toMatchObject({
      x: 6,
      y: 0,
      w: 6,
      h: 4,
      size: 'l',
    });
    expect(noOverlaps(resized)).toBe(true);
    expect(dashboardResize(sample(), 'chart', DASHBOARD_SIZES[3]!, 6)[4]).toMatchObject({ w: 6 });
  });

  it('remove without pulling anything up', () => {
    const removed = dashboardRemove(sample(), 'chart');
    expect(removed.map((i) => i.id)).not.toContain('chart');
    expect(removed.find((i) => i.id === 'top')!.y).toBe(8);
  });
});

describe('normalize', () => {
  it('makes a stored layout safe: whole cells, inside the grid, unique, without overlaps', () => {
    const layout = dashboardNormalize(
      [
        { id: 'a', x: 10.4, y: -2, w: 4, h: 2 },
        { id: 'a', x: 0, y: 0, w: 1, h: 1 },
        { id: 'b', x: 0, y: 0, size: 'm' },
        { id: 'c', x: 0, y: 0, w: 30, h: 1 },
        { x: 0, y: 0, w: 1, h: 1 },
      ],
      12,
    );
    expect(cells(layout)).toEqual(['b@0,0 4x4', 'a@8,0 4x2', 'c@0,4 12x1']);
    expect(dashboardNormalize(null)).toEqual([]);
  });
});

describe('projection', () => {
  it('shows the widest grid as stored', () => {
    expect(cells(dashboardProject(sample(), 12))).toEqual(cells(sample()));
    expect(cells(dashboardProject(sample(), 16))).toEqual(cells(sample()));
  });

  it('places the widgets in reading order in a narrower grid, each as wide as it allows', () => {
    // Two 4-wide widgets don't fit side by side in 6 columns; the 12-wide
    // chart and the 6-wide halves take the full width.
    expect(cells(dashboardProject(sample(), 6))).toEqual([
      'revenue@0,0 4x4',
      'orders@0,4 4x4',
      'visitors@0,8 4x2',
      'goals@0,10 4x2',
      'chart@0,12 6x4',
      'top@0,16 6x4',
      'recent@0,20 6x4',
    ]);
    const halves = dashboardProject([item('a', 0, 0, 3, 2), item('b', 3, 0, 3, 2)], 6);
    expect(cells(halves)).toEqual(['a@0,0 3x2', 'b@3,0 3x2']);
  });

  it('stacks everything in one column', () => {
    const projected = dashboardProject(sample(), 1);
    expect(projected.map((i) => i.id)).toEqual(dashboardOrder(sample()));
    expect(projected.every((i) => i.x === 0 && i.w === 1)).toBe(true);
    expect(projected.map((i) => i.y)).toEqual([0, 4, 8, 10, 12, 16, 20]);
  });

  it('never goes back to an earlier gap, as CSS sparse auto-placement does', () => {
    const projected = dashboardProject([item('a', 0, 0, 4, 1), item('b', 4, 0, 4, 1)], 6);
    // b doesn't fit beside a, so it starts a new row; a 2-wide gap stays.
    expect(cells(projected)).toEqual(['a@0,0 4x1', 'b@0,1 4x1']);
    const small = dashboardProject(
      [item('a', 0, 0, 4, 1), item('b', 4, 0, 4, 1), item('c', 8, 0, 2, 1)],
      6,
    );
    expect(cells(small)).toEqual(['a@0,0 4x1', 'b@0,1 4x1', 'c@4,1 2x1']);
  });

  it('keeps every projection free of overlaps', () => {
    for (const columns of [1, 2, 3, 4, 5, 6, 8, 11]) {
      expect(noOverlaps(dashboardProject(sample(), columns))).toBe(true);
    }
  });
});

describe('pack-back', () => {
  it('treats fewer than one column as one instead of looping', () => {
    const order = dashboardOrder(sample()).reverse();
    const packed = dashboardPackBack(sample(), order, 0);
    expect(dashboardOrder(packed)).toEqual(order);
    expect(packed.every((item) => item.x === 0 && item.w === 1)).toBe(true);
  });

  it('changes nothing when the order is the same', () => {
    expect(cells(dashboardPackBack(sample(), dashboardOrder(sample())))).toEqual(cells(sample()));
  });

  it('keeps the widgets before the first change, and reads in the new order after it', () => {
    const order = dashboardOrder(sample());
    // Move "recent" to third in a one-column grid.
    const moved = dashboardReorder(sample(), 'recent', 2);
    expect(dashboardOrder(moved)).toEqual([
      'revenue',
      'orders',
      'recent',
      'visitors',
      'goals',
      'chart',
      'top',
    ]);
    expect(moved.find((i) => i.id === 'revenue')).toEqual(sample()[0]);
    expect(moved.find((i) => i.id === 'orders')).toEqual(sample()[1]);
    expect(order).toHaveLength(moved.length);
    expect(noOverlaps(moved)).toBe(true);
    // The wide sizes are kept.
    expect(moved.find((i) => i.id === 'recent')).toMatchObject({ w: 6, h: 4, size: 'l' });
  });

  it('projects back to the order the narrow grid was given', () => {
    const order = ['chart', 'revenue', 'top', 'orders', 'visitors', 'recent', 'goals'];
    const packed = dashboardPackBack(sample(), order);
    expect(dashboardOrder(packed)).toEqual(order);
    for (const columns of [1, 6]) {
      expect(dashboardProject(packed, columns).map((i) => i.id)).toEqual(order);
    }
    expect(noOverlaps(packed)).toBe(true);
  });

  it('moves to the start and to the end', () => {
    expect(dashboardOrder(dashboardReorder(sample(), 'recent', 0))[0]).toBe('recent');
    expect(dashboardOrder(dashboardReorder(sample(), 'revenue', 99)).at(-1)).toBe('revenue');
    expect(dashboardReorder(sample(), 'nope', 0)).toEqual(sample());
  });

  it('keeps ids the order leaves out after the ones it lists', () => {
    const packed = dashboardPackBack(sample(), ['goals', 'revenue']);
    expect(dashboardOrder(packed).slice(0, 2)).toEqual(['goals', 'revenue']);
    expect(packed).toHaveLength(7);
  });

  it('round-trips random orders: exact order and no overlaps', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let run = 0; run < 50; run++) {
      const order = dashboardOrder(sample()).sort(() => random() - 0.5);
      const packed = dashboardPackBack(sample(), order);
      expect(dashboardOrder(packed)).toEqual(order);
      expect(noOverlaps(packed)).toBe(true);
    }
  });
});

describe('dashboardSameLayout', () => {
  it('compares places and sizes by id, in any order', () => {
    expect(dashboardSameLayout(sample(), [...sample()].reverse())).toBe(true);
    expect(dashboardSameLayout(sample(), dashboardMove(sample(), 'top', { x: 0, y: 20 }))).toBe(
      false,
    );
    expect(dashboardSameLayout(sample(), sample().slice(1))).toBe(false);
  });
});

describe('fewer than one column', () => {
  it.each([0, -1, 0.2])('treats %s columns as one when normalizing', (columns) => {
    expect(dashboardNormalize([{ id: 'a', x: 3, y: 0, w: 4, h: 2 }], columns)).toEqual([
      { id: 'a', x: 0, y: 0, w: 1, h: 2 },
    ]);
  });

  it('keeps the default of 12 when columns are left out', () => {
    expect(dashboardNormalize([{ id: 'a', x: 3, y: 0, w: 4, h: 2 }])[0]).toMatchObject({
      x: 3,
      w: 4,
    });
  });

  it.each([0, -1])('treats %s columns as one when resizing', (columns) => {
    const layout = [{ id: 'a', x: 0, y: 0, w: 1, h: 1 }];
    expect(dashboardResize(layout, 'a', DASHBOARD_SIZES[1]!, columns)[0]).toMatchObject({
      x: 0,
      w: 1,
    });
  });
});

describe("a column count that isn't a number", () => {
  const layout = [item('a', 0, 0, 4, 2), item('b', 4, 0, 4, 2)];

  it('is the default, 12', () => {
    expect(dashboardColumnCount(Number.NaN)).toBe(12);
    expect(dashboardColumnCount('six')).toBe(12);
    expect(dashboardColumnCount('6')).toBe(6);
    expect(dashboardColumnCount(0)).toBe(1);
  });

  it('places and moves in 12 columns, never NaN', () => {
    const placed = dashboardPlace(layout, 'a', { x: 9, y: 0 }, Number.NaN);
    expect(placed.find((candidate) => candidate.id === 'a')).toMatchObject({ x: 8, y: 0, w: 4 });
    const moved = dashboardMove(layout, 'b', { x: 20, y: 1 }, Number.NaN);
    expect(moved.find((candidate) => candidate.id === 'b')).toMatchObject({ x: 8, y: 1 });
    for (const shown of [placed, moved]) {
      for (const candidate of shown) {
        expect(Number.isFinite(candidate.x) && Number.isFinite(candidate.w)).toBe(true);
      }
    }
  });
});
