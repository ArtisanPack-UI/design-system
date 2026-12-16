/**
 * `useDashboardGrid` for the React adapter (#153), on the same controller as
 * the Alpine component, so the grid moves, resizes and announces the same in
 * every stack.
 *
 *   const dashboard = useDashboardGrid({ layout, editing, onLayoutChange: setLayout });
 *   <div ref={dashboard.ref} className="apui-dashboard-grid" data-scope="dashboard-grid"
 *     data-part="root" data-editing={editing ? '' : undefined}>
 *     <div data-scope="dashboard-grid" data-part="grid" role="list" aria-label="Dashboard">
 *       {dashboard.order.map((id) => (
 *         <div key={id} className="apui-dashboard-widget" data-scope="dashboard-widget"
 *           data-part="root" role="listitem" data-widget-id={id} style={dashboard.itemStyle(id)}>…</div>
 *       ))}
 *       <div data-scope="dashboard-grid" data-part="preview" aria-hidden="true" hidden />
 *     </div>
 *   </div>
 *
 * Controlled: render the widgets in `order` (reading order, so the tab order
 * follows the screen) and pass back the layout `onLayoutChange` reports. The
 * positions in `itemStyle` are the wide ones, so a server render matches the
 * CSS before the controller projects them for a narrower grid.
 */
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';

import {
  createDashboardGrid,
  DASHBOARD_COLUMNS,
  DASHBOARD_GRID_STRINGS,
  DASHBOARD_SIZES,
  dashboardNormalize,
  dashboardReadingOrder,
  dashboardSize,
  formatDashboardLabel,
  type DashboardGrid,
  type DashboardGridStrings,
  type DashboardItem,
  type DashboardLayout,
  type DashboardLayoutChange,
  type DashboardSize,
} from '../widgets/dashboard-grid';

/** useLayoutEffect in the browser; useEffect on the server, where React 18 warns about layout effects. */
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Options for `useDashboardGrid`: the component's props. */
export interface UseDashboardGridOptions {
  /** The stored layout, for the widest grid. */
  layout?: readonly Partial<DashboardItem>[] | null;
  /** Whether widgets can be moved, resized and removed. @defaultValue false */
  editing?: boolean;
  /** The widest grid's columns. @defaultValue 12 */
  columns?: number;
  /** The named sizes, smallest first. */
  sizes?: readonly DashboardSize[];
  /** Replacement strings. */
  strings?: DashboardGridStrings;
  /** Called with the new layout after a drop, a resize or a removal. */
  onLayoutChange?: (layout: DashboardLayout, change: DashboardLayoutChange) => void;
  /** Called with a widget's id when it's removed. */
  onRemove?: (id: string) => void;
}

/** What `useDashboardGrid` returns. */
export interface UseDashboardGridResult {
  /** The root's ref. */
  ref: (element: HTMLElement | null) => void;
  /** The widget ids in reading order: render them in this order. */
  order: string[];
  /** The layout, normalized. */
  layout: DashboardLayout;
  /** A widget's position, as the custom properties the CSS reads. */
  itemStyle: (id: string) => CSSProperties;
  /** A widget's size label for the size chip, such as Medium. */
  sizeLabel: (id: string) => string;
  /** The grip's name for a widget title. */
  gripLabel: (name: string) => string;
  /** The remove button's name for a widget title. */
  removeLabel: (name: string) => string;
  /** How to use the grip. */
  instructions: string;
}

/** The grid's order, positions and strings, with the controller on the root after mount. */
export function useDashboardGrid(options: UseDashboardGridOptions = {}): UseDashboardGridResult {
  const columns = options.columns ?? DASHBOARD_COLUMNS;
  const sizes = options.sizes ?? DASHBOARD_SIZES;
  const layout = useMemo(
    () => dashboardNormalize(options.layout, columns, sizes),
    [options.layout, columns, sizes],
  );
  const controller = useRef<DashboardGrid | null>(null);
  const latest = useRef(options);
  const shown = useRef(layout);
  // Written on commit, not render, so a render React throws away can't hand
  // the drop callback or the restore timer props the screen never showed.
  useIsomorphicLayoutEffect(() => {
    latest.current = options;
    shown.current = layout;
  });

  // The ref owns the controller's whole life: React calls it with null when
  // the root goes away, and StrictMode's effect replay leaves it alone.
  const ref = useCallback((element: HTMLElement | null) => {
    controller.current?.destroy();
    controller.current = null;
    if (!element) return;
    const current = latest.current;
    controller.current = createDashboardGrid(element, {
      layout: current.layout,
      editing: current.editing ?? false,
      columns: current.columns,
      sizes: current.sizes,
      strings: current.strings,
      onLayoutChange: (next, change) => {
        latest.current.onLayoutChange?.(next, change);
        // Controlled: once React has rendered, show the layout the consumer
        // has, which is the old one if it didn't take the change.
        setTimeout(() => controller.current?.setLayout(shown.current), 0);
      },
      onRemove: (id) => latest.current.onRemove?.(id),
    });
  }, []);

  useEffect(() => {
    controller.current?.update({
      editing: options.editing ?? false,
      columns: options.columns,
      sizes: options.sizes,
      strings: options.strings,
    });
  }, [options.editing, options.columns, options.sizes, options.strings]);

  // After every render: the consumer's layout wins over what the controller
  // showed, and re-rendered widgets get their projected positions back.
  useEffect(() => {
    controller.current?.setLayout(layout);
    controller.current?.sync();
  });

  const byId = useMemo(() => new Map(layout.map((item) => [item.id, item])), [layout]);
  const label = (key: keyof typeof DASHBOARD_GRID_STRINGS) =>
    options.strings?.[key] ?? DASHBOARD_GRID_STRINGS[key];

  return {
    ref,
    order: dashboardReadingOrder(layout).map((item) => item.id),
    layout,
    itemStyle: (id) => {
      const item = byId.get(id);
      if (!item) return {};
      return {
        '--apui-_col': item.x + 1,
        '--apui-_row': item.y + 1,
        '--apui-_w': item.w,
        '--apui-_h': item.h,
      } as CSSProperties;
    },
    sizeLabel: (id) => {
      const size = dashboardSize(sizes, byId.get(id)?.size);
      return size ? (size.label ?? size.name) : '';
    },
    gripLabel: (name) => formatDashboardLabel(label('grip'), { name }),
    removeLabel: (name) => formatDashboardLabel(label('remove'), { name }),
    instructions: label('instructions'),
  };
}
