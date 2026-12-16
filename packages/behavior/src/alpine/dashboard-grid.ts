/**
 * The `apuiDashboardGrid` Alpine component (#153).
 *
 * The server renders the widgets in reading order with their wide positions
 * (`--apui-_col`, `--apui-_row`, `--apui-_w`, `--apui-_h`); the component
 * starts the shared controller on the root, which projects them for the
 * grid's width and handles pointer, touch and keyboard editing. `layout` is
 * plain Alpine state, so `$wire.entangle()` binds it to Livewire; a change
 * from the user writes it, and a new value from the server is shown.
 *
 *   <div class="apui-dashboard-grid" data-scope="dashboard-grid" data-part="root"
 *     x-data="apuiDashboardGrid({ layout: $wire.entangle('layout'), columns: 12 })"
 *     :data-editing="editing || null">
 *     <div data-scope="dashboard-grid" data-part="grid" role="list" aria-label="Dashboard">
 *       …widgets, in reading order…
 *       <div data-scope="dashboard-grid" data-part="preview" aria-hidden="true" hidden></div>
 *     </div>
 *   </div>
 *
 * It dispatches `layout-change` (detail: `{ layout, change }`) and `remove`
 * (detail: `{ id }`) on the root. Without Livewire, widgets are moved into
 * reading order in the DOM after a change, so the tab order follows.
 */
import {
  createDashboardGrid,
  type DashboardGrid,
  type DashboardGridStrings,
  type DashboardItem,
  type DashboardLayout,
  type DashboardSize,
} from '../widgets/dashboard-grid';

/** Options for `apuiDashboardGrid`. */
export interface DashboardGridAlpineOptions {
  /** Initial or entangled layout, for the widest grid. */
  layout?: Partial<DashboardItem>[] | null;
  /** Initial or entangled edit mode. Unset, the root's `data-editing` decides. */
  editing?: boolean;
  /** The widest grid's columns. @defaultValue 12 */
  columns?: number;
  /** The named sizes, smallest first. */
  sizes?: DashboardSize[];
  /** Replacement strings. */
  strings?: DashboardGridStrings;
}

interface AlpineMagics {
  $root: HTMLElement;
  $watch: (name: string, callback: (value: unknown) => void) => void;
}

interface DashboardGridData {
  layout: Partial<DashboardItem>[] | DashboardLayout;
  editing: boolean | undefined;
}

/** The `apuiDashboardGrid` component. `layout` and `editing` are plain state, so they can be entangled. */
export function dashboardGridComponent(options: DashboardGridAlpineOptions = {}) {
  let controller: DashboardGrid | undefined;

  return {
    layout: (options.layout ?? []) as Partial<DashboardItem>[] | DashboardLayout,
    editing: options.editing,

    init(this: DashboardGridData & Partial<AlpineMagics>) {
      const root = this.$root;
      if (!root) return;
      controller = createDashboardGrid(root, {
        layout: this.layout,
        editing: this.editing,
        columns: options.columns,
        sizes: options.sizes,
        strings: options.strings,
        reorder: true,
        onLayoutChange: (layout) => {
          this.layout = layout;
        },
      });
      this.$watch?.('layout', (value) => {
        controller?.setLayout(value as Partial<DashboardItem>[]);
      });
      this.$watch?.('editing', (value) => {
        controller?.update({ editing: value as boolean | undefined });
      });
    },

    destroy() {
      controller?.destroy();
      controller = undefined;
    },

    /** Cancels a move in progress. */
    cancel() {
      controller?.cancel();
    },
  };
}
