/**
 * DashboardGrid's layout rules (#153, D-063): pure functions over a layout,
 * shared by the pointer and keyboard controller and by every stack.
 *
 * A layout is the positions for the widest grid, the only one a consumer
 * stores: `{ id, x, y, w, h, size }` per widget, in cells, zero-based, with
 * `x` counted from the inline start (it mirrors in RTL). Narrower grids are
 * worked out from it:
 *
 * - **Reading order** is by row, then column: the order the widgets render
 *   in, so the tab order follows what's on screen.
 * - **Projection** places the widgets in reading order with CSS Grid's
 *   sparse auto-placement, each as wide as the narrow grid allows. A
 *   server render with `grid-auto-flow: row` lands on the same cells, so
 *   nothing moves when the script starts.
 * - **Pack-back**: a move in a narrow grid changes the order. The widgets
 *   before the first one whose place changed keep their wide positions; the
 *   rest are placed after them in the new order. The wide layout's reading
 *   order is then exactly the new order.
 * - **Collisions** only ever push widgets down: a widget that's moved or
 *   resized keeps its place and anything it overlaps moves below it, which
 *   can push others further down in turn.
 */

/** A size widgets snap to, in cells, such as S 3×2. */
export interface DashboardSize {
  /** The name a widget's `size` and `sizes` use, such as `s`. */
  name: string;
  /** Columns. */
  w: number;
  /** Rows. */
  h: number;
  /** The name shown on the size chip and announced, such as Small. Defaults to `name`. */
  label?: string;
}

/** One widget's place in the widest grid. */
export interface DashboardItem {
  /** The widget's key. */
  id: string;
  /** The column it starts in, from the inline start, zero-based. */
  x: number;
  /** The row it starts in, zero-based. */
  y: number;
  /** Columns it spans. */
  w: number;
  /** Rows it spans. */
  h: number;
  /** The named size it has, if any. */
  size?: string;
}

/** A dashboard's layout: one item per widget, for the widest grid. */
export type DashboardLayout = DashboardItem[];

/** The widest grid's columns, unless the consumer sets `columns`. */
export const DASHBOARD_COLUMNS = 12;

/** The default named sizes, smallest first. Consumers define their own. */
export const DASHBOARD_SIZES: readonly DashboardSize[] = Object.freeze([
  { name: 's', w: 3, h: 2, label: 'Small' },
  { name: 'm', w: 4, h: 4, label: 'Medium' },
  { name: 'l', w: 6, h: 4, label: 'Large' },
  { name: 'xl', w: 12, h: 4, label: 'Extra large' },
]);

const clampInt = (value: unknown, min: number, max: number): number => {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
};

const copy = (item: DashboardItem): DashboardItem => ({ ...item });

/**
 * A column count as a whole number of at least one; one that isn't a
 * number (`NaN`, an unparsed attribute) is the default, 12.
 */
export function dashboardColumnCount(columns: unknown): number {
  const number = Math.round(Number(columns));
  return Number.isFinite(number) ? Math.max(1, number) : DASHBOARD_COLUMNS;
}

/** Whether two items share a cell. */
export function dashboardOverlaps(a: DashboardItem, b: DashboardItem): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** The rows the layout fills. */
export function dashboardRows(layout: readonly DashboardItem[]): number {
  return layout.reduce((rows, item) => Math.max(rows, item.y + item.h), 0);
}

/** The items by row, then column; items in the same cell keep their order. */
export function dashboardReadingOrder(layout: readonly DashboardItem[]): DashboardItem[] {
  return layout
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.y - b.item.y || a.item.x - b.item.x || a.index - b.index)
    .map(({ item }) => item);
}

/** The ids by reading order. */
export function dashboardOrder(layout: readonly DashboardItem[]): string[] {
  return dashboardReadingOrder(layout).map((item) => item.id);
}

/** Whether two layouts put the same widgets in the same places. */
export function dashboardSameLayout(
  a: readonly DashboardItem[],
  b: readonly DashboardItem[],
): boolean {
  if (a.length !== b.length) return false;
  const byId = new Map(b.map((item) => [item.id, item]));
  return a.every((item) => {
    const other = byId.get(item.id);
    return (
      other !== undefined &&
      other.x === item.x &&
      other.y === item.y &&
      other.w === item.w &&
      other.h === item.h &&
      (other.size ?? null) === (item.size ?? null)
    );
  });
}

/** The size named `name`, if it's defined. */
export function dashboardSize(
  sizes: readonly DashboardSize[],
  name: string | null | undefined,
): DashboardSize | undefined {
  return name == null ? undefined : sizes.find((size) => size.name === name);
}

/** The sizes a widget supports, in the order `sizes` defines them. All of them when it names none. */
export function dashboardSupportedSizes(
  sizes: readonly DashboardSize[],
  supported?: readonly string[] | null,
): DashboardSize[] {
  if (!supported?.length) return [...sizes];
  return sizes.filter((size) => supported.includes(size.name));
}

/**
 * The supported size `delta` steps from the item's, in the order `sizes`
 * defines them (smallest first), or null at either end. An item with no
 * named size steps from the size nearest its cells.
 */
export function dashboardStepSize(
  sizes: readonly DashboardSize[],
  supported: readonly string[] | null | undefined,
  item: Pick<DashboardItem, 'w' | 'h' | 'size'>,
  delta: number,
): DashboardSize | null {
  const options = dashboardSupportedSizes(sizes, supported);
  if (!options.length) return null;
  const current = dashboardSize(options, item.size) ?? dashboardNearestSize(options, null, item);
  const index = options.indexOf(current!);
  return options[index + delta] ?? null;
}

/** The supported size nearest a span of cells, for snapping a resize handle. */
export function dashboardNearestSize(
  sizes: readonly DashboardSize[],
  supported: readonly string[] | null | undefined,
  span: Pick<DashboardItem, 'w' | 'h'>,
): DashboardSize | undefined {
  let best: DashboardSize | undefined;
  let bestDistance = Infinity;
  for (const size of dashboardSupportedSizes(sizes, supported)) {
    const distance = Math.abs(size.w - span.w) + Math.abs(size.h - span.h);
    if (distance < bestDistance) {
      best = size;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Pushes every item that overlaps another down until none do, keeping the
 * `fixed` item where it is. Items are settled in reading order, so a push
 * only ever moves an item down. Returns a new layout in the input's order.
 */
export function dashboardPushDown(
  layout: readonly DashboardItem[],
  fixed?: string | null,
): DashboardLayout {
  const items = layout.map(copy);
  const pinned = fixed == null ? undefined : items.find((item) => item.id === fixed);
  const placed: DashboardItem[] = pinned ? [pinned] : [];
  for (const item of dashboardReadingOrder(items)) {
    if (item === pinned) continue;
    for (;;) {
      const below = placed.filter((other) => dashboardOverlaps(item, other));
      if (!below.length) break;
      item.y = Math.max(...below.map((other) => other.y + other.h));
    }
    placed.push(item);
  }
  return items;
}

/**
 * A stored layout made safe for a grid of `columns`: whole cells, spans
 * within the grid, no duplicate ids, and no overlaps (pushed down in reading
 * order). Sizes the consumer named but didn't define are kept as given.
 */
export function dashboardNormalize(
  layout: readonly Partial<DashboardItem>[] | null | undefined,
  columns: number = DASHBOARD_COLUMNS,
  sizes: readonly DashboardSize[] = DASHBOARD_SIZES,
): DashboardLayout {
  const cols = dashboardColumnCount(columns);
  const seen = new Set<string>();
  const items: DashboardItem[] = [];
  for (const raw of layout ?? []) {
    if (!raw || raw.id == null) continue;
    const id = String(raw.id);
    if (seen.has(id)) continue;
    seen.add(id);
    const named = dashboardSize(sizes, raw.size);
    const w = clampInt(raw.w ?? named?.w ?? 1, 1, cols);
    const h = clampInt(raw.h ?? named?.h ?? 1, 1, 1000);
    const item: DashboardItem = {
      id,
      x: clampInt(raw.x ?? 0, 0, cols - w),
      y: clampInt(raw.y ?? 0, 0, 100_000),
      w,
      h,
    };
    if (raw.size != null) item.size = String(raw.size);
    items.push(item);
  }
  return dashboardPushDown(items);
}

/**
 * Puts an item at a cell with a span (and named size), kept inside the
 * grid, and pushes what it covers down. Returns a new layout. A preview
 * computes from the layout at pick-up each time, so widgets a drag passes
 * over aren't left pushed down.
 */
export function dashboardPlace(
  layout: readonly DashboardItem[],
  id: string,
  place: { x: number; y: number; w?: number; h?: number; size?: string },
  columns: number = DASHBOARD_COLUMNS,
): DashboardLayout {
  const items = layout.map(copy);
  const item = items.find((candidate) => candidate.id === id);
  if (!item) return items;
  const cols = dashboardColumnCount(columns);
  item.w = clampInt(place.w ?? item.w, 1, cols);
  item.h = clampInt(place.h ?? item.h, 1, 1000);
  if (place.size !== undefined) item.size = place.size;
  item.x = clampInt(place.x, 0, Math.max(0, cols - item.w));
  item.y = clampInt(place.y, 0, 100_000);
  return dashboardPushDown(items, id);
}

/**
 * Moves an item to a cell, kept inside the grid, and pushes what it lands
 * on down. Returns a new layout.
 */
export function dashboardMove(
  layout: readonly DashboardItem[],
  id: string,
  to: { x: number; y: number },
  columns: number = DASHBOARD_COLUMNS,
): DashboardLayout {
  const items = layout.map(copy);
  const item = items.find((candidate) => candidate.id === id);
  if (!item) return items;
  const cols = dashboardColumnCount(columns);
  item.x = clampInt(to.x, 0, Math.max(0, cols - item.w));
  item.y = clampInt(to.y, 0, 100_000);
  return dashboardPushDown(items, id);
}

/**
 * Gives an item a named size, kept inside the grid (it shifts toward the
 * start if it would overflow the end), and pushes what it now covers down.
 */
export function dashboardResize(
  layout: readonly DashboardItem[],
  id: string,
  size: DashboardSize,
  columns: number = DASHBOARD_COLUMNS,
): DashboardLayout {
  const items = layout.map(copy);
  const item = items.find((candidate) => candidate.id === id);
  if (!item) return items;
  const cols = dashboardColumnCount(columns);
  item.w = Math.min(Math.max(1, size.w), cols);
  item.h = Math.max(1, size.h);
  item.size = size.name;
  item.x = Math.max(0, Math.min(item.x, cols - item.w));
  return dashboardPushDown(items, id);
}

/** Removes an item. Nothing moves up to fill the gap. */
export function dashboardRemove(layout: readonly DashboardItem[], id: string): DashboardLayout {
  return layout.filter((item) => item.id !== id).map(copy);
}

/**
 * Places items with CSS Grid's sparse auto-placement: in the given order,
 * each at the first cell at or after the cursor where it fits, the cursor
 * moving on past it. `occupied` are cells already taken.
 */
function autoPlace(
  items: readonly DashboardItem[],
  columns: number,
  cursor: { x: number; y: number } = { x: 0, y: 0 },
  occupied: readonly DashboardItem[] = [],
): DashboardItem[] {
  // At least one column, or nothing would ever fit.
  columns = Math.max(1, Math.round(columns) || 1);
  const placed: DashboardItem[] = [...occupied];
  const out: DashboardItem[] = [];
  let { x, y } = cursor;
  for (const source of items) {
    const item = { ...source, w: Math.min(source.w, columns) };
    for (;;) {
      if (x + item.w > columns) {
        x = 0;
        y++;
        continue;
      }
      const candidate = { ...item, x, y };
      if (placed.some((other) => dashboardOverlaps(candidate, other))) {
        x++;
        continue;
      }
      placed.push(candidate);
      out.push(candidate);
      x += item.w;
      break;
    }
  }
  return out;
}

/**
 * The layout for a grid of `columns`. The widest grid (`columns` at least
 * `wideColumns`) shows the layout as stored; a narrower one places the
 * widgets in reading order, each as wide as the grid allows, the way CSS
 * Grid's `grid-auto-flow: row` would. Items come back in reading order.
 */
export function dashboardProject(
  layout: readonly DashboardItem[],
  columns: number,
  wideColumns: number = DASHBOARD_COLUMNS,
): DashboardLayout {
  const ordered = dashboardReadingOrder(layout);
  if (columns >= wideColumns) return ordered.map(copy);
  return autoPlace(ordered, columns);
}

/**
 * Packs a new reading order back into the wide layout. Items before the
 * first one whose place in the order changed keep their positions; the rest
 * are placed after them, in the new order, from where the first changed one
 * was. The result's reading order is exactly `order`. Ids `order` leaves
 * out keep their places after the ones it lists.
 */
export function dashboardPackBack(
  layout: readonly DashboardItem[],
  order: readonly string[],
  columns: number = DASHBOARD_COLUMNS,
): DashboardLayout {
  const current = dashboardReadingOrder(layout);
  const byId = new Map(current.map((item) => [item.id, item]));
  const ids = [
    ...order.filter((id) => byId.has(id)),
    ...current.map((item) => item.id).filter((id) => !order.includes(id)),
  ];
  const first = ids.findIndex((id, index) => current[index]?.id !== id);
  if (first === -1) return current.map(copy);
  const prefix = current.slice(0, first).map(copy);
  const start = current[first]!;
  // The cursor starts where the first changed item was, so everything placed
  // after it reads after the unchanged prefix.
  const rest = autoPlace(
    ids.slice(first).map((id) => byId.get(id)!),
    columns,
    { x: start.x, y: start.y },
    prefix,
  );
  return [...prefix, ...rest];
}

/**
 * Moves an item to another place in the reading order and packs the order
 * back into the wide layout: how a narrow grid moves a widget.
 */
export function dashboardReorder(
  layout: readonly DashboardItem[],
  id: string,
  toIndex: number,
  columns: number = DASHBOARD_COLUMNS,
): DashboardLayout {
  const order = dashboardOrder(layout);
  const from = order.indexOf(id);
  if (from === -1) return layout.map(copy);
  order.splice(from, 1);
  order.splice(clampInt(toIndex, 0, order.length), 0, id);
  return dashboardPackBack(layout, order, columns);
}
