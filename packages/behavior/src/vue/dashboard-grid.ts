/**
 * `useDashboardGrid` for the Vue adapter (#153), on the same controller as
 * the Alpine component, so the grid moves, resizes and announces the same in
 * every stack.
 *
 *   const root = ref<HTMLElement | null>(null);
 *   const dashboard = useDashboardGrid(root, () => ({ layout: layout.value, editing: editing.value,
 *     onLayoutChange: (next) => (layout.value = next) }));
 *   <div ref="root" class="apui-dashboard-grid" data-scope="dashboard-grid" data-part="root">
 *     <div data-scope="dashboard-grid" data-part="grid" role="list" aria-label="Dashboard">
 *       <div v-for="id in dashboard.order.value" :key="id" class="apui-dashboard-widget"
 *         data-scope="dashboard-widget" data-part="root" role="listitem" :data-widget-id="id"
 *         :style="dashboard.itemStyle(id)">…</div>
 *       <div data-scope="dashboard-grid" data-part="preview" aria-hidden="true" hidden />
 *     </div>
 *   </div>
 *
 * Controlled: render the widgets in `order` and pass back the layout
 * `onLayoutChange` reports (a component emits it as `layout-change` and
 * `update:layout`).
 */
import { computed, type ComputedRef, nextTick, onBeforeUnmount, type Ref, watch } from 'vue';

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
  /** The widget ids in reading order: render them in this order. */
  order: ComputedRef<string[]>;
  /** The layout, normalized. */
  layout: ComputedRef<DashboardLayout>;
  /** A widget's position, as the custom properties the CSS reads. */
  itemStyle: (id: string) => Record<string, number>;
  /** A widget's size label for the size chip, such as Medium. */
  sizeLabel: (id: string) => string;
  /** The grip's name for a widget title. */
  gripLabel: (name: string) => string;
  /** The remove button's name for a widget title. */
  removeLabel: (name: string) => string;
  /** How to use the grip. */
  instructions: ComputedRef<string>;
}

/** The grid's order, positions and strings, with the controller on `root` after mount. */
export function useDashboardGrid(
  root: Ref<HTMLElement | null | undefined>,
  options: () => UseDashboardGridOptions,
): UseDashboardGridResult {
  let controller: DashboardGrid | null = null;
  const columns = computed(() => options().columns ?? DASHBOARD_COLUMNS);
  const sizes = computed(() => options().sizes ?? DASHBOARD_SIZES);
  const layout = computed(() => dashboardNormalize(options().layout, columns.value, sizes.value));
  const byId = computed(() => new Map(layout.value.map((item) => [item.id, item])));
  const label = (key: keyof typeof DASHBOARD_GRID_STRINGS) =>
    options().strings?.[key] ?? DASHBOARD_GRID_STRINGS[key];

  // The controller follows the root: one that renders later (behind a v-if)
  // gets one then, and a replaced root gets a new one.
  watch(
    root,
    (element) => {
      controller?.destroy();
      controller = null;
      if (!element) return;
      const current = options();
      controller = createDashboardGrid(element, {
        layout: current.layout,
        editing: current.editing ?? false,
        columns: current.columns,
        sizes: current.sizes,
        strings: current.strings,
        onLayoutChange: (next, change) => {
          options().onLayoutChange?.(next, change);
          // Controlled: once Vue has re-rendered, show the layout the consumer
          // has, which is the old one if it didn't take the change.
          void nextTick(() => controller?.setLayout(layout.value));
        },
        onRemove: (id) => options().onRemove?.(id),
      });
    },
    { flush: 'post', immediate: true },
  );

  watch(
    () => {
      const current = options();
      return [current.editing, current.columns, current.sizes, current.strings] as const;
    },
    ([editing, cols, list, strings]) => {
      controller?.update({ editing: editing ?? false, columns: cols, sizes: list, strings });
    },
  );

  // The consumer's layout wins over what the controller showed; re-rendered
  // widgets get their projected positions back once the DOM updates.
  watch(layout, async (next) => {
    await nextTick();
    controller?.setLayout(next);
    controller?.sync();
  });

  onBeforeUnmount(() => {
    controller?.destroy();
    controller = null;
  });

  return {
    order: computed(() => dashboardReadingOrder(layout.value).map((item) => item.id)),
    layout,
    itemStyle: (id): Record<string, number> => {
      const item = byId.value.get(id);
      if (!item) return {};
      return {
        '--apui-_col': item.x + 1,
        '--apui-_row': item.y + 1,
        '--apui-_w': item.w,
        '--apui-_h': item.h,
      };
    },
    sizeLabel: (id) => {
      const size = dashboardSize(sizes.value, byId.value.get(id)?.size);
      return size ? (size.label ?? size.name) : '';
    },
    gripLabel: (name) => formatDashboardLabel(label('grip'), { name }),
    removeLabel: (name) => formatDashboardLabel(label('remove'), { name }),
    instructions: computed(() => label('instructions')),
  };
}
