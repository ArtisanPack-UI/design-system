/**
 * DashboardGrid's controller (#153, D-063): pointer, touch and keyboard
 * editing over the grid every stack renders, on the layout rules in
 * `./layout`.
 *
 * The markup (each stack renders it; the controller only reads it and
 * writes positions, state attributes and announcements):
 *
 *   <div class="apui-dashboard-grid" data-scope="dashboard-grid" data-part="root" data-editing>
 *     <div data-scope="dashboard-grid" data-part="grid" role="list" aria-label="Dashboard">
 *       <div class="apui-dashboard-widget" data-scope="dashboard-widget" data-part="root"
 *         role="listitem" data-widget-id="revenue" data-size="m" data-sizes="s m l"
 *         style="--apui-_col: 1; --apui-_row: 1; --apui-_w: 4; --apui-_h: 4">
 *         <div data-scope="dashboard-widget" data-part="header">
 *           <button data-scope="dashboard-widget" data-part="grip" aria-label="Move Revenue">…</button>
 *           <h3 data-scope="dashboard-widget" data-part="title">Revenue</h3>
 *           <button type="button" data-scope="dashboard-widget" data-part="sizeChip">Medium</button> …
 *         </div>
 *         <div data-scope="dashboard-widget" data-part="body" inert>…</div>
 *         <span data-scope="dashboard-widget" data-part="resize" aria-hidden="true"></span>
 *       </div>
 *       <div data-scope="dashboard-grid" data-part="preview" aria-hidden="true" hidden></div>
 *     </div>
 *   </div>
 *
 * Positions are written as `--apui-_col`, `--apui-_row` (one-based grid
 * lines), `--apui-_w` and `--apui-_h` on each widget, and the grid gets
 * `data-placed` so CSS uses them in every grid width. The current column
 * count is read from the grid's `--apui-_cols`, which the CSS sets per
 * container width.
 *
 * Every drag has a single-click alternative (WCAG 2.5.7): clicking the
 * grip picks the widget up (arrow keys then move it, as after Space), a
 * click on the grid puts it there, a second click on the grip drops it in
 * place, and a size chip rendered as a button steps to the next size.
 *
 * Announcements go to the page's Announcer (D-073) when one heard them,
 * else to the drag-and-drop engine's live region.
 *
 * Controlled: `layout` in, `onLayoutChange(layout, change)` out. The
 * controller shows previews while a widget is held and reports a change only
 * on a drop, a resize step's drop or a removal; it shows the committed
 * layout again until the consumer passes the new one back (`setLayout`).
 */
import { autoScrollAt } from '../drag-and-drop/pointer';
import { announce, ensureDragLiveRegion } from '../drag-and-drop/dom';
import {
  DASHBOARD_COLUMNS,
  DASHBOARD_SIZES,
  dashboardColumnCount,
  dashboardNearestSize,
  dashboardNormalize,
  dashboardOrder,
  dashboardPlace,
  dashboardProject,
  dashboardReadingOrder,
  dashboardRemove,
  dashboardReorder,
  dashboardResize,
  dashboardSameLayout,
  dashboardSize,
  dashboardStepSize,
  dashboardSupportedSizes,
  type DashboardItem,
  type DashboardLayout,
  type DashboardSize,
} from './layout';

/** The `data-scope` the grid's parts carry. */
export const DASHBOARD_GRID_SCOPE = 'dashboard-grid';

/** The `data-scope` a widget frame's parts carry. */
export const DASHBOARD_WIDGET_SCOPE = 'dashboard-widget';

/** How long a touch is held before it picks a widget up, in ms. */
export const DASHBOARD_LONG_PRESS = 400;

/** How far a mouse or pen moves before a press becomes a drag, in px. */
const DRAG_THRESHOLD = 4;

/** How far a touch may drift during the long-press, in px. */
const TOUCH_SLOP = 8;

/**
 * The built-in strings. Translate them through `strings`. `{name}` is the
 * widget's title, `{row}` and `{column}` its one-based cell, `{position}`
 * and `{count}` its place in a narrow grid, `{size}` the size's label and
 * `{columns}` by `{rows}` its span.
 */
export const DASHBOARD_GRID_STRINGS = {
  /** The grip button's name. */
  grip: 'Move {name}',
  /** The remove button's name. */
  remove: 'Remove {name}',
  /** How to use the grip, read after its name (aria-describedby). */
  instructions:
    'Press Space or Enter, or click, to pick up. Arrow keys move, Shift and arrow keys resize, Space or Enter drops, Escape cancels, Delete removes. Or click where it should go.',
  /** The size chip's name, when the chip is a button that steps to the next size. */
  sizeButton: 'Change size of {name}, now {size}',
  /** Announced on pick-up in the widest grid. */
  grabbed: '{name} picked up, row {row}, column {column}.',
  /** Announced on pick-up in a narrower grid. */
  grabbedOrder: '{name} picked up, position {position} of {count}.',
  /** Announced after each move in the widest grid. */
  moved: '{name}, row {row}, column {column}.',
  /** Announced after each move in a narrower grid. */
  movedOrder: '{name}, position {position} of {count}.',
  /** Announced after each resize step. */
  resized: '{name}, {size}, {columns} by {rows}.',
  /** Announced when a move or resize can't go further. */
  limit: "{name} can't go further.",
  /** Announced on drop in the widest grid. */
  dropped: '{name} dropped, row {row}, column {column}.',
  /** Announced on drop in a narrower grid. */
  droppedOrder: '{name} dropped, position {position} of {count}.',
  /** Announced when a move is cancelled. */
  cancelled: '{name} is back where it was.',
  /** Announced when a widget is removed. */
  removed: '{name} removed.',
} as const;

/** Replacement strings, by name. */
export type DashboardGridStrings = Partial<Record<keyof typeof DASHBOARD_GRID_STRINGS, string>>;

/** Fills `{key}` placeholders. */
export function formatDashboardLabel(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** What changed, passed with the new layout. */
export interface DashboardLayoutChange {
  type: 'move' | 'resize' | 'remove';
  /** The widget's id. */
  id: string;
  /** How it was changed. */
  method: 'pointer' | 'keyboard';
}

/** Options for {@link createDashboardGrid}. */
export interface DashboardGridOptions {
  /** The stored layout, for the widest grid. */
  layout?: readonly Partial<DashboardItem>[] | null;
  /** The widest grid's columns. @defaultValue 12 */
  columns?: number;
  /** The named sizes, smallest first. @defaultValue S 3×2, M 4×4, L 6×4, XL 12×4 */
  sizes?: readonly DashboardSize[];
  /** Whether widgets can be moved, resized and removed. Unset, the root's `data-editing` decides. */
  editing?: boolean;
  /** Replacement strings. */
  strings?: DashboardGridStrings;
  /** Called with the new layout after a drop, a resize or a removal. */
  onLayoutChange?: (layout: DashboardLayout, change: DashboardLayoutChange) => void;
  /** Called with a widget's id when it's removed, before `onLayoutChange`. */
  onRemove?: (id: string) => void;
  /**
   * Move widget elements into reading order after a change, for markup no
   * framework re-renders (plain Alpine). Livewire, React and Vue re-render in
   * the new order themselves.
   */
  reorder?: boolean;
}

/** The controller {@link createDashboardGrid} returns. */
export interface DashboardGrid {
  /** The committed layout, normalized. */
  readonly layout: DashboardLayout;
  /** The columns the grid shows now. */
  readonly columns: number;
  /** The id of the widget being moved or resized, if any. */
  readonly active: string | null;
  /** Takes a new layout, such as the one `onLayoutChange` reported coming back. */
  setLayout(layout: readonly Partial<DashboardItem>[] | null | undefined): void;
  /** Takes new options. */
  update(options: Partial<DashboardGridOptions>): void;
  /** Re-reads the widgets and writes positions; call after re-rendering them. */
  sync(): void;
  /** Cancels a move in progress. */
  cancel(): void;
  /** Removes the listeners and observers. */
  destroy(): void;
}

type Mode = 'keyboard' | 'pointer';

interface Target {
  x: number;
  y: number;
  w: number;
  h: number;
  size?: string;
}

interface Session {
  id: string;
  mode: Mode;
  kind: 'move' | 'resize';
  /** The committed layout when the widget was picked up. */
  base: DashboardLayout;
  /** Where it's going in the widest grid, and its span. */
  target: Target;
  /** Its place in the reading order, for a narrower grid. */
  index: number;
  /** The layout shown while the widget is held: `base` with the target applied. */
  draft: DashboardLayout;
  /**
   * Pointer drags: where the widget was grabbed, in px, from its top-left
   * corner (`x`, `y`) and from its right edge (`end`, for RTL cells).
   */
  grab?: { x: number; y: number; end: number };
  point?: { x: number; y: number };
  pointerId?: number;
}

const css = (value: string) =>
  typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(value)
    : value.replace(/["\\]/g, '\\$&');

const isRtl = (el: Element) => getComputedStyle(el).direction === 'rtl';

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whether two size lists define the same sizes (a re-render often passes a new array). */
const sameSizes = (a: readonly DashboardSize[], b: readonly DashboardSize[]) =>
  a === b ||
  (a.length === b.length &&
    a.every((size, i) => size.name === b[i]!.name && size.w === b[i]!.w && size.h === b[i]!.h));

/** Parses a widget's `data-sizes`: names separated by spaces or commas. */
export function dashboardSizesAttribute(value: string | null | undefined): string[] {
  return (value ?? '').split(/[\s,]+/).filter(Boolean);
}

/**
 * Starts editing on a rendered DashboardGrid. Returns the controller; call
 * `destroy()` when the grid goes away.
 */
export function createDashboardGrid(
  root: HTMLElement,
  initial: DashboardGridOptions = {},
): DashboardGrid {
  const options: DashboardGridOptions = { ...initial };
  const wide = () => dashboardColumnCount(options.columns ?? DASHBOARD_COLUMNS);
  const sizes = () => options.sizes ?? DASHBOARD_SIZES;
  const label = (key: keyof typeof DASHBOARD_GRID_STRINGS) =>
    options.strings?.[key] ?? DASHBOARD_GRID_STRINGS[key];

  let layout = dashboardNormalize(options.layout, wide(), sizes());
  let session: Session | null = null;
  let pendingFocus: string | null = null;
  let press: {
    id: string;
    kind: 'move' | 'resize';
    pointerId: number;
    start: { x: number; y: number };
    touch: boolean;
    timer?: ReturnType<typeof setTimeout>;
  } | null = null;
  let scrolling = false;
  /** When Space or Enter last picked up or dropped, so the click a key can follow with doesn't toggle again. */
  let keyToggledAt = -Infinity;
  /** Swallows the click that ends a pointer drag or a click-to-place. */
  let suppressClick = false;
  const suppressNextClick = () => {
    suppressClick = true;
    setTimeout(() => {
      suppressClick = false;
    }, 0);
  };
  let columns = wide();
  /** Until when a re-render that loses focus gives it back to `pendingFocus`. */
  let focusUntil = 0;
  const focusLater = (id: string) => {
    pendingFocus = id;
    focusUntil = Date.now() + 1500;
  };

  const grid = (): HTMLElement | null =>
    root.querySelector<HTMLElement>(`[data-scope="${DASHBOARD_GRID_SCOPE}"][data-part="grid"]`);
  const preview = (): HTMLElement | null =>
    root.querySelector<HTMLElement>(`[data-scope="${DASHBOARD_GRID_SCOPE}"][data-part="preview"]`);
  const widgets = (): HTMLElement[] => {
    const container = grid();
    if (!container) return [];
    return [...container.children].filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement &&
        el.getAttribute('data-scope') === DASHBOARD_WIDGET_SCOPE &&
        el.getAttribute('data-part') === 'root' &&
        el.hasAttribute('data-widget-id'),
    );
  };
  const widget = (id: string): HTMLElement | null =>
    grid()?.querySelector<HTMLElement>(
      `:scope > [data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-widget-id="${css(id)}"]`,
    ) ?? null;
  const part = (el: Element | null, name: string): HTMLElement | null =>
    el?.querySelector<HTMLElement>(
      `[data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-part="${name}"]`,
    ) ?? null;
  const widgetOf = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    const el = target.closest<HTMLElement>(
      `[data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-part="root"][data-widget-id]`,
    );
    return el && el.parentElement === grid() ? el : null;
  };
  // Unset, the root's data-editing decides, so a server render can switch it.
  const editing = () =>
    options.editing === undefined ? root.hasAttribute('data-editing') : options.editing === true;

  /** The widget's name, for announcements: its title, else its id. */
  const nameOf = (id: string): string => {
    const el = widget(id);
    const named = el?.getAttribute('data-widget-label');
    if (named) return named;
    const text = part(el, 'title')?.textContent?.replace(/\s+/g, ' ').trim();
    return text || id;
  };

  const supported = (id: string) => dashboardSizesAttribute(widget(id)?.getAttribute('data-sizes'));

  /** The columns the CSS shows now. */
  const readColumns = (): number => {
    const container = grid();
    if (!container || typeof getComputedStyle !== 'function') return wide();
    const style = getComputedStyle(container);
    const fromVar = Number.parseInt(style.getPropertyValue('--apui-_cols'), 10);
    if (Number.isFinite(fromVar) && fromVar > 0) return Math.min(fromVar, wide());
    const tracks = style.gridTemplateColumns.split(/\s+/).filter(Boolean).length;
    return tracks > 0 ? Math.min(tracks, wide()) : wide();
  };

  /**
   * Whether the CSS flows widgets in reading order (`--apui-_flow: 1`, under
   * its widest breakpoint) though the grid has as many columns as the widest
   * one, so a server render and the controller place them the same.
   */
  const readFlow = (): boolean => {
    const container = grid();
    if (!container || typeof getComputedStyle !== 'function') return false;
    return getComputedStyle(container).getPropertyValue('--apui-_flow').trim() === '1';
  };

  let flowing = false;

  /** Whether the grid shows the reading order, not the stored cells. */
  const narrow = () => flowing || columns < wide();

  /** The layout as the grid shows it now: stored cells, or flowed in reading order. */
  const project = (shown: DashboardLayout) =>
    dashboardProject(shown, columns, narrow() ? Infinity : wide());

  /**
   * Says a message through the page's Announcer (D-073), or the
   * drag-and-drop engine's live region when no Announcer heard it.
   */
  const speak = (text: string) => announce(text, 'polite', root);

  /** The cell, or the place in a narrow grid, announced for an item. */
  const where = (shown: DashboardLayout, id: string) => {
    const projected = project(shown);
    const item = projected.find((candidate) => candidate.id === id);
    return {
      name: nameOf(id),
      row: (item?.y ?? 0) + 1,
      column: (item?.x ?? 0) + 1,
      position: projected.findIndex((candidate) => candidate.id === id) + 1,
      count: projected.length,
    };
  };
  const say = (
    wideKey: keyof typeof DASHBOARD_GRID_STRINGS,
    orderKey: keyof typeof DASHBOARD_GRID_STRINGS,
    shown: DashboardLayout,
    id: string,
  ) => speak(formatDashboardLabel(label(narrow() ? orderKey : wideKey), where(shown, id)));

  // --- Rendering -----------------------------------------------------------

  /** What `writeItem` last wrote on each element, to tell a morph's reset from our own writes. */
  const written = new WeakMap<Element, string>();
  const positionOf = (el: HTMLElement) =>
    ['--apui-_col', '--apui-_row', '--apui-_w', '--apui-_h']
      .map((name) => el.style.getPropertyValue(name).trim())
      .join(',');

  const writeItem = (el: HTMLElement, item: DashboardItem) => {
    el.style.setProperty('--apui-_col', String(item.x + 1));
    el.style.setProperty('--apui-_row', String(item.y + 1));
    el.style.setProperty('--apui-_w', String(item.w));
    el.style.setProperty('--apui-_h', String(item.h));
    written.set(el, positionOf(el));
  };

  /**
   * Writes the shown layout (the draft while a widget is held) onto the
   * widgets. While one is held, the others glide from their old cells to
   * their new ones, unless motion is reduced.
   */
  const render = () => {
    const container = grid();
    if (!container) return;
    const glide = session !== null && !reducedMotion();
    const before = glide
      ? new Map(widgets().map((el) => [el, el.getBoundingClientRect()] as const))
      : null;
    columns = readColumns();
    flowing = readFlow();
    const shown = session?.draft ?? layout;
    const projected = new Map(project(shown).map((item) => [item.id, item]));
    const byId = new Map(shown.map((item) => [item.id, item]));
    for (const el of widgets()) {
      const id = el.getAttribute('data-widget-id')!;
      const item = projected.get(id);
      if (!item) continue;
      writeItem(el, item);
      const size = byId.get(id)?.size;
      if (size) el.setAttribute('data-size', size);
      const chip = part(el, 'sizeChip');
      const named = dashboardSize(sizes(), size);
      if (chip && named) {
        const text = named.label ?? named.name;
        if (chip.textContent !== text) chip.textContent = text;
        // A chip rendered as a button steps to the next size when clicked.
        if (chip instanceof HTMLButtonElement) {
          chip.setAttribute(
            'aria-label',
            formatDashboardLabel(label('sizeButton'), { name: nameOf(id), size: text }),
          );
        }
      }
    }
    container.setAttribute('data-placed', '');
    renderPreview();
    if (!before) return;
    for (const [el, rect] of before) {
      if (el.getAttribute('data-widget-id') === session?.id) continue;
      const after = el.getBoundingClientRect();
      const dx = rect.left - after.left;
      const dy = rect.top - after.top;
      if ((dx || dy) && typeof el.animate === 'function') {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
          duration: 150,
          easing: 'cubic-bezier(0.2, 0, 0, 1)',
        });
      }
    }
  };

  const renderPreview = () => {
    const el = preview();
    if (!el) return;
    if (!session || session.mode !== 'pointer') {
      el.hidden = true;
      return;
    }
    const item = project(session.draft).find((candidate) => candidate.id === session!.id);
    if (!item) return;
    el.hidden = false;
    writeItem(el, item);
  };

  /** Puts widget elements in reading order, for markup no framework re-renders. */
  const reorderDom = () => {
    const container = grid();
    if (!container || !options.reorder) return;
    const order = dashboardOrder(layout);
    const els = widgets();
    const sorted = [...els].sort(
      (a, b) =>
        order.indexOf(a.getAttribute('data-widget-id')!) -
        order.indexOf(b.getAttribute('data-widget-id')!),
    );
    if (sorted.every((el, i) => el === els[i])) return;
    const anchor = els[els.length - 1]!.nextSibling;
    for (const el of sorted) container.insertBefore(el, anchor);
  };

  /** Where `pendingFocus` sends focus: the widget's grip, or the root when none is left. */
  const focusTarget = (): HTMLElement | null => {
    if (pendingFocus === null) return null;
    const grip = pendingFocus === '' ? null : part(widget(pendingFocus), 'grip');
    return grip && !grip.hidden ? grip : pendingFocus === '' ? root : null;
  };

  /**
   * Focuses the grip of the widget a change moved (or the next one after a
   * removal), and does again for a short while when a re-render loses focus:
   * a framework moving the node into reading order blurs it. Only the first
   * call after a change (`initial`) takes focus from elsewhere in the grid;
   * later ones give it back only when it was lost. Focus someone moved
   * elsewhere is left alone.
   */
  const restoreFocus = (initial = false) => {
    if (pendingFocus === null) return;
    if (Date.now() > focusUntil) {
      pendingFocus = null;
      return;
    }
    const target = focusTarget();
    if (!target) return;
    const active = document.activeElement;
    if (active === target) return;
    const lost = !active || active === document.body || !active.isConnected;
    if (!lost && !(initial && root.contains(active))) return;
    if (target === root && !root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
    target.focus();
  };

  const setState = () => {
    for (const el of widgets()) {
      const id = el.getAttribute('data-widget-id');
      const held = session?.id === id;
      el.toggleAttribute('data-grabbed', held);
      el.toggleAttribute(
        'data-dragging',
        held && session?.mode === 'pointer' && session.kind === 'move',
      );
      el.toggleAttribute('data-resizing', held && session?.kind === 'resize');
      const grip = part(el, 'grip');
      if (grip)
        grip.setAttribute('aria-pressed', held && session?.mode === 'keyboard' ? 'true' : 'false');
      if (!held) {
        el.style.removeProperty('--apui-_dx');
        el.style.removeProperty('--apui-_dy');
      }
    }
    root.toggleAttribute('data-moving', session !== null);
  };

  // --- Committing ----------------------------------------------------------

  const commit = (next: DashboardLayout, change: DashboardLayoutChange) => {
    const changed = !dashboardSameLayout(next, layout);
    if (change.type !== 'remove') focusLater(change.id);
    if (changed) {
      // Shown until the consumer passes it back, or reverted by `setLayout`.
      layout = next;
      options.onLayoutChange?.(
        next.map((item) => ({ ...item })),
        change,
      );
      root.dispatchEvent(
        new CustomEvent('layout-change', {
          bubbles: true,
          detail: { layout: next.map((item) => ({ ...item })), change },
        }),
      );
    }
    render();
    reorderDom();
    restoreFocus(true);
  };

  /** Forgets a press that hasn't picked a widget up yet. */
  const clearPress = () => {
    if (press?.timer) clearTimeout(press.timer);
    press = null;
  };

  const end = () => {
    clearPress();
    session = null;
    scrolling = false;
    setState();
  };

  const drop = () => {
    if (!session) return;
    const { id, draft, mode, kind } = session;
    if (mode === 'pointer') suppressNextClick();
    end();
    say('dropped', 'droppedOrder', draft, id);
    commit(draft, { type: kind, id, method: mode });
  };

  const cancel = (say = true, refocus = true) => {
    if (!session) return;
    const { id, mode } = session;
    if (mode === 'pointer') suppressNextClick();
    end();
    render();
    if (say) speak(formatDashboardLabel(label('cancelled'), { name: nameOf(id) }));
    if (mode === 'keyboard' && refocus) {
      focusLater(id);
      restoreFocus(true);
    }
  };

  const remove = (id: string, method: Mode) => {
    if (!layout.some((item) => item.id === id)) return;
    if (session) cancel(false);
    const order = dashboardOrder(layout);
    const index = order.indexOf(id);
    const next = order[index + 1] ?? order[index - 1] ?? '';
    const name = nameOf(id);
    options.onRemove?.(id);
    root.dispatchEvent(new CustomEvent('remove', { bubbles: true, detail: { id } }));
    speak(formatDashboardLabel(label('removed'), { name }));
    focusLater(next);
    commit(dashboardRemove(layout, id), { type: 'remove', id, method });
  };

  // --- Keyboard ------------------------------------------------------------

  /** A session on the committed layout, with the widget's current place as its target. */
  const begin = (id: string, mode: Mode, kind: 'move' | 'resize'): Session | null => {
    const base = layout.map((item) => ({ ...item }));
    const item = base.find((candidate) => candidate.id === id);
    if (!item) return null;
    return {
      id,
      mode,
      kind,
      base,
      target: { x: item.x, y: item.y, w: item.w, h: item.h, size: item.size },
      index: dashboardOrder(project(base)).indexOf(id),
      draft: base,
    };
  };

  /**
   * The layout the target makes, from the layout at pick-up. The widest
   * grid places the widget at its target cell; a narrower one sizes it in
   * place and moves it to its place in the reading order.
   */
  const compute = (current: Session): DashboardLayout => {
    const { id, target } = current;
    if (!narrow()) return dashboardPlace(current.base, id, target, wide());
    const start = current.base.find((item) => item.id === id)!;
    const sized = dashboardPlace(current.base, id, { ...target, x: start.x, y: start.y }, wide());
    return dashboardReorder(sized, id, current.index, wide());
  };

  /** Applies the target; returns whether anything on screen changed. */
  const apply = (): boolean => {
    if (!session) return false;
    const next = compute(session);
    if (dashboardSameLayout(next, session.draft)) return false;
    session.draft = next;
    render();
    return true;
  };

  /** Sets the target's size, keeping it inside the grid. */
  const sizeTarget = (size: DashboardSize) => {
    if (!session) return;
    const w = Math.min(Math.max(1, size.w), wide());
    session.target = {
      ...session.target,
      w,
      h: Math.max(1, size.h),
      size: size.name,
      x: Math.min(session.target.x, wide() - w),
    };
    session.kind = 'resize';
  };

  const sayResized = (id: string) => {
    const item = session?.draft.find((candidate) => candidate.id === id);
    const size = dashboardSize(sizes(), item?.size);
    if (!item) return;
    speak(
      formatDashboardLabel(label('resized'), {
        name: nameOf(id),
        size: size?.label ?? size?.name ?? '',
        columns: item.w,
        rows: item.h,
      }),
    );
  };

  const limit = (id: string) => speak(formatDashboardLabel(label('limit'), { name: nameOf(id) }));

  const grab = (id: string) => {
    session = begin(id, 'keyboard', 'move');
    if (!session) return;
    setState();
    say('grabbed', 'grabbedOrder', session.draft, id);
  };

  /** One arrow press while held: a cell in the widest grid, a place in a narrower one. */
  const step = (dx: number, dy: number) => {
    if (!session) return;
    const { id, target } = session;
    if (narrow()) {
      const index = session.index + (dx || dy);
      if (index < 0 || index >= session.base.length) return limit(id);
      session.index = index;
    } else {
      const x = target.x + dx;
      const y = target.y + dy;
      if (x < 0 || y < 0 || x + target.w > wide()) return limit(id);
      session.target = { ...target, x, y };
    }
    apply();
    say('moved', 'movedOrder', session.draft, id);
  };

  /** One Shift+arrow press while held: the next or previous supported size. */
  const stepSize = (delta: number) => {
    if (!session) return;
    const { id } = session;
    const size = dashboardStepSize(sizes(), supported(id), session.target, delta);
    if (!size) return limit(id);
    sizeTarget(size);
    apply();
    sayResized(id);
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (!editing() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const target = event.target as Element | null;
    const el = widgetOf(target);
    if (!el || !target?.matches(`[data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-part="grip"]`))
      return;
    const id = el.getAttribute('data-widget-id')!;
    const held = session?.id === id && session.mode === 'keyboard';
    const rtl = isRtl(el);
    const key = event.key;

    if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      keyToggledAt = Date.now();
      if (held) drop();
      else {
        if (session) cancel(false);
        grab(id);
      }
      return;
    }
    if (key === 'Delete' || key === 'Backspace') {
      // Only a widget that shows its remove button is removable.
      const button = part(el, 'remove');
      if (!button || button.hidden) return;
      event.preventDefault();
      remove(id, 'keyboard');
      return;
    }
    if (!held) return;
    if (key === 'Escape') {
      event.preventDefault();
      cancel();
      return;
    }
    const inline = rtl ? -1 : 1;
    const arrows: Record<string, [number, number]> = {
      ArrowLeft: [-inline, 0],
      ArrowRight: [inline, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const arrow = arrows[key];
    if (!arrow) return;
    event.preventDefault();
    if (event.shiftKey) stepSize(arrow[0] + arrow[1] > 0 ? 1 : -1);
    else step(arrow[0], arrow[1]);
  };

  const onFocusout = (event: FocusEvent) => {
    if (!session || session.mode !== 'keyboard') return;
    const next = event.relatedTarget as Node | null;
    // A re-render can blur the grip; only leaving the widget cancels.
    if (next && widget(session.id)?.contains(next)) return;
    if (next) {
      cancel(true, false);
      return;
    }
    // Focus went nowhere: a click on the page, another window, or a
    // re-render that replaced the grip. Wait a frame: a replaced grip gets
    // focus back and the widget stays held; otherwise it's let go.
    const id = session.id;
    const left = event.target as Element | null;
    requestAnimationFrame(() => {
      if (!session || session.mode !== 'keyboard' || session.id !== id) return;
      const active = document.activeElement;
      if (active && active !== document.body && widget(id)?.contains(active)) return;
      const grip = part(widget(id), 'grip');
      if (left && !left.isConnected && grip) {
        grip.focus();
        return;
      }
      cancel(true, false);
    });
  };

  /** Focus moved to another control in the grid on purpose: stop giving it back. */
  const onFocusin = (event: FocusEvent) => {
    if (pendingFocus === null) return;
    const target = focusTarget();
    if (target && event.target !== target) pendingFocus = null;
  };

  /** A click on a size chip that is a button: the next supported size, wrapping to the smallest. */
  const cycleSize = (id: string) => {
    const item = layout.find((candidate) => candidate.id === id);
    if (!item) return;
    const size =
      dashboardStepSize(sizes(), supported(id), item, 1) ??
      dashboardSupportedSizes(sizes(), supported(id))[0];
    if (!size || size.name === item.size) return;
    if (session) cancel(false);
    const next = dashboardResize(layout, id, size, wide());
    const resized = next.find((candidate) => candidate.id === id)!;
    speak(
      formatDashboardLabel(label('resized'), {
        name: nameOf(id),
        size: size.label ?? size.name,
        columns: resized.w,
        rows: resized.h,
      }),
    );
    commit(next, { type: 'resize', id, method: 'pointer' });
  };

  /**
   * Clicks (WCAG 2.5.7: everything dragging does works with single clicks or
   * taps, which touch screen readers send too): the grip picks a widget up
   * and drops it, a size chip that is a button steps the size, and the
   * remove button removes.
   */
  const onClick = (event: MouseEvent) => {
    if (!editing()) return;
    if (suppressClick) {
      suppressClick = false;
      event.preventDefault();
      return;
    }
    const target = event.target as Element | null;
    const grip = target?.closest<HTMLElement>(
      `[data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-part="grip"]`,
    );
    const gripWidget = widgetOf(grip ?? null);
    if (grip && gripWidget) {
      // The click a Space keyup sends (Firefox) after the keydown already toggled.
      if (event.detail === 0 && Date.now() - keyToggledAt < 500) return;
      event.preventDefault();
      const id = gripWidget.getAttribute('data-widget-id')!;
      if (session?.id === id && session.mode === 'keyboard') {
        session.mode = 'pointer';
        drop();
      } else {
        if (session) cancel(false);
        grab(id);
        if (document.activeElement !== grip) grip.focus();
      }
      return;
    }
    const chip = target?.closest<HTMLElement>(
      `button[data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-part="sizeChip"]`,
    );
    const chipWidget = widgetOf(chip ?? null);
    if (chip && chipWidget) {
      event.preventDefault();
      cycleSize(chipWidget.getAttribute('data-widget-id')!);
      return;
    }
    const button = target?.closest(`[data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-part="remove"]`);
    const el = widgetOf(button ?? null);
    if (!button || !el) return;
    event.preventDefault();
    remove(el.getAttribute('data-widget-id')!, 'pointer');
  };

  // --- Pointer -------------------------------------------------------------

  /** Cell size and origin, in px, for turning a point into a cell. */
  const metrics = () => {
    const container = grid()!;
    const rect = container.getBoundingClientRect();
    const style = getComputedStyle(container);
    const gapX = Number.parseFloat(style.columnGap) || 0;
    const gapY = Number.parseFloat(style.rowGap) || 0;
    const rows = style.gridAutoRows.split(/\s+/)[0] ?? '';
    const rowHeight = Number.parseFloat(rows) || 80;
    const colWidth = (rect.width - gapX * (columns - 1)) / columns;
    return { rect, gapX, gapY, colWidth, rowHeight, rtl: style.direction === 'rtl' };
  };

  /** The cell a widget's start corner is over, with the point it was grabbed at. */
  const cellAt = (
    point: { x: number; y: number },
    grabAt: { x: number; y: number; end: number },
  ) => {
    const m = metrics();
    const left = point.x - grabAt.x - m.rect.left;
    // In RTL the start corner is the widget's right edge.
    const right = m.rect.right - (point.x + grabAt.end);
    const inline = m.rtl ? right : left;
    const top = point.y - grabAt.y - m.rect.top;
    return {
      x: Math.round(inline / (m.colWidth + m.gapX)),
      y: Math.max(0, Math.round(top / (m.rowHeight + m.gapY))),
      m,
    };
  };

  /** The cell under a point, for a resize handle. */
  const spanTo = (point: { x: number; y: number }, item: DashboardItem) => {
    const m = metrics();
    const inline = m.rtl ? m.rect.right - point.x : point.x - m.rect.left;
    const top = point.y - m.rect.top;
    return {
      w: Math.max(1, Math.ceil(inline / (m.colWidth + m.gapX)) - item.x),
      h: Math.max(1, Math.ceil(top / (m.rowHeight + m.gapY)) - item.y),
    };
  };

  /** Moves the held widget with the pointer, so it sits under it over its target cell. */
  const follow = () => {
    if (!session?.point || !session.grab || session.kind !== 'move') return;
    const el = widget(session.id);
    if (!el) return;
    if (reducedMotion()) return;
    const rect = el.getBoundingClientRect();
    const dx =
      session.point.x -
      session.grab.x -
      rect.left +
      Number.parseFloat(el.style.getPropertyValue('--apui-_dx') || '0');
    const dy =
      session.point.y -
      session.grab.y -
      rect.top +
      Number.parseFloat(el.style.getPropertyValue('--apui-_dy') || '0');
    el.style.setProperty('--apui-_dx', `${dx}px`);
    el.style.setProperty('--apui-_dy', `${dy}px`);
  };

  const pointerMove = (point: { x: number; y: number }) => {
    if (!session) return;
    session.point = point;
    const { id } = session;
    if (session.kind === 'resize') {
      const shown = project(session.draft).find((c) => c.id === id)!;
      const span = spanTo(point, shown);
      // A narrow grid can't show the wide width: reaching its end keeps it.
      const w = narrow() && span.w >= columns ? Math.max(session.target.w, columns) : span.w;
      const size = dashboardNearestSize(sizes(), supported(id), { w, h: span.h });
      if (size && size.name !== session.target.size) {
        sizeTarget(size);
        if (apply()) sayResized(id);
      }
    } else {
      const cell = cellAt(point, session.grab!);
      if (narrow()) {
        const others = project(session.draft).filter((candidate) => candidate.id !== id);
        session.index = others.filter(
          (candidate) => candidate.y < cell.y || (candidate.y === cell.y && candidate.x < cell.x),
        ).length;
      } else {
        session.target = {
          ...session.target,
          x: Math.min(Math.max(0, cell.x), wide() - session.target.w),
          y: Math.max(0, cell.y),
        };
      }
      apply();
    }
    follow();
  };

  const autoScrollLoop = () => {
    if (!session || session.mode !== 'pointer' || scrolling) return;
    scrolling = true;
    const tick = () => {
      if (!session || session.mode !== 'pointer') {
        scrolling = false;
        return;
      }
      if (session.point && autoScrollAt(session.point.x, session.point.y)) {
        pointerMove(session.point);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const startPointer = (
    id: string,
    kind: 'move' | 'resize',
    point: { x: number; y: number },
    pointerId: number,
  ) => {
    if (session) cancel(false);
    const el = widget(id);
    const started = begin(id, 'pointer', kind);
    if (!el || !started) return;
    const rect = el.getBoundingClientRect();
    session = {
      ...started,
      grab: { x: point.x - rect.left, y: point.y - rect.top, end: rect.right - point.x },
      point,
      pointerId,
    };
    try {
      root.setPointerCapture?.(pointerId);
    } catch {
      // A synthetic or finished pointer can't be captured; moves still arrive.
    }
    setState();
    render();
    say('grabbed', 'grabbedOrder', session.draft, id);
    autoScrollLoop();
  };

  /** Where a press can pick a widget up: its grip, its header, or its resize handle. */
  const handleOf = (target: Element): 'move' | 'resize' | null => {
    const handle = target.closest(`[data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-part]`);
    if (!handle) return null;
    const name = handle.getAttribute('data-part');
    if (name === 'resize') return 'resize';
    if (name === 'grip') return 'move';
    const header = target.closest(`[data-scope="${DASHBOARD_WIDGET_SCOPE}"][data-part="header"]`);
    if (!header) return null;
    // The header drags, but not from its buttons, links or menu.
    if (
      target.closest('button, a, input, select, textarea, [role="menu"], [data-part="actions"]')
    ) {
      return target.closest(`[data-part="grip"]`) ? 'move' : null;
    }
    return 'move';
  };

  /** A widget held from its grip (click or keyboard) goes where the grid is clicked. */
  const placeAt = (point: { x: number; y: number }) => {
    if (!session) return;
    const { id } = session;
    const cell = cellAt(point, { x: 0, y: 0, end: 0 });
    if (narrow()) {
      const others = project(session.base).filter((candidate) => candidate.id !== id);
      session.index = others.filter(
        (candidate) => candidate.y < cell.y || (candidate.y === cell.y && candidate.x < cell.x),
      ).length;
    } else {
      session.target = {
        ...session.target,
        x: Math.min(Math.max(0, cell.x), wide() - session.target.w),
        y: Math.max(0, cell.y),
      };
    }
    apply();
    session.mode = 'pointer';
    drop();
  };

  const onPointerdown = (event: PointerEvent) => {
    if (!editing() || event.button !== 0 || !event.isPrimary) return;
    const target = event.target as Element | null;
    if (
      session?.mode === 'keyboard' &&
      target &&
      grid()?.contains(target) &&
      !widget(session.id)?.contains(target)
    ) {
      event.preventDefault();
      placeAt({ x: event.clientX, y: event.clientY });
      return;
    }
    const el = widgetOf(target);
    if (!el || !target) return;
    const kind = handleOf(target);
    if (!kind) return;
    const id = el.getAttribute('data-widget-id')!;
    const touch = event.pointerType === 'touch';
    press = {
      id,
      kind,
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      touch,
    };
    if (touch) {
      const pointerId = event.pointerId;
      const start = press.start;
      press.timer = setTimeout(() => {
        if (press?.pointerId !== pointerId) return;
        press = null;
        if (!editing()) return;
        startPointer(id, kind, start, pointerId);
      }, DASHBOARD_LONG_PRESS);
    } else {
      // Keeps a mouse press from selecting text on the way to a drag.
      event.preventDefault();
    }
  };

  const onPointermove = (event: PointerEvent) => {
    const point = { x: event.clientX, y: event.clientY };
    if (press && press.pointerId === event.pointerId) {
      const distance = Math.hypot(point.x - press.start.x, point.y - press.start.y);
      if (press.touch) {
        if (distance > TOUCH_SLOP) {
          clearTimeout(press.timer);
          press = null;
        }
        return;
      }
      if (distance < DRAG_THRESHOLD) return;
      const { id, kind, start } = press;
      press = null;
      if (!editing()) return;
      startPointer(id, kind, start, event.pointerId);
    }
    if (session?.mode === 'pointer' && session.pointerId === event.pointerId) {
      event.preventDefault();
      pointerMove(point);
    }
  };

  const onPointerup = (event: PointerEvent) => {
    if (press && press.pointerId === event.pointerId) {
      clearTimeout(press.timer);
      press = null;
    }
    if (session?.mode === 'pointer' && session.pointerId === event.pointerId) {
      event.preventDefault();
      pointerMove({ x: event.clientX, y: event.clientY });
      drop();
    }
  };

  const onPointercancel = (event: PointerEvent) => {
    if (press && press.pointerId === event.pointerId) {
      clearTimeout(press.timer);
      press = null;
    }
    if (session?.mode === 'pointer' && session.pointerId === event.pointerId) cancel();
  };

  /** While a touch holds a widget, the page doesn't scroll under it (auto-scroll does). */
  const onTouchmove = (event: TouchEvent) => {
    if (session?.mode === 'pointer' && event.cancelable) event.preventDefault();
  };

  /** Escape lets go of a held widget wherever focus is (the grip's own keydown handles it there). */
  const onDocumentKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !session || event.defaultPrevented) return;
    event.preventDefault();
    cancel(true, session.mode === 'keyboard');
  };

  // --- Wiring --------------------------------------------------------------

  root.addEventListener('keydown', onKeydown);
  root.addEventListener('focusout', onFocusout);
  root.addEventListener('focusin', onFocusin);
  root.addEventListener('click', onClick);
  root.addEventListener('pointerdown', onPointerdown);
  root.addEventListener('touchmove', onTouchmove, { passive: false });
  document.addEventListener('pointermove', onPointermove);
  document.addEventListener('pointerup', onPointerup);
  document.addEventListener('pointercancel', onPointercancel);
  document.addEventListener('keydown', onDocumentKeydown);

  const resize =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          if (readColumns() !== columns || readFlow() !== flowing) {
            if (session) cancel(false);
            render();
          }
        });
  const container = grid();
  if (resize && container) resize.observe(container);

  // A framework re-render (Livewire's morph, React, Vue) can replace widgets,
  // or keep them and reset their style to the server's wide cells and drop
  // the grid's `data-placed`: write positions back and restore focus. Our
  // own writes are told apart by what `writeItem` last wrote.
  const mutations =
    typeof MutationObserver === 'undefined'
      ? null
      : new MutationObserver((records) => {
          const container = grid();
          const stale = records.some((record) => {
            if (record.type === 'childList') return record.target === container;
            const el = record.target as HTMLElement;
            if (el === container) return !el.hasAttribute('data-placed');
            return (
              el.parentElement === container &&
              el.hasAttribute('data-widget-id') &&
              written.get(el) !== positionOf(el)
            );
          });
          if (stale) {
            render();
            setState();
          }
          restoreFocus();
        });
  if (mutations && container) {
    mutations.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'data-placed'],
    });
  }

  // The fallback live region exists before the first pick-up is said.
  if (typeof document !== 'undefined' && document.body) ensureDragLiveRegion();

  render();
  reorderDom();

  return {
    get layout() {
      return layout.map((item) => ({ ...item }));
    },
    get columns() {
      return columns;
    },
    get active() {
      return session?.id ?? null;
    },
    setLayout(next) {
      const normalized = dashboardNormalize(next, wide(), sizes());
      if (!dashboardSameLayout(normalized, layout)) {
        if (session) cancel(false);
        layout = normalized;
      }
      render();
      reorderDom();
      restoreFocus();
    },
    update(next) {
      const wasColumns = wide();
      const wasSizes = sizes();
      Object.assign(options, next);
      if (wide() !== wasColumns || !sameSizes(sizes(), wasSizes)) {
        // A held widget's draft was made for the old grid: drop it.
        if (session) cancel(false);
        layout = dashboardNormalize(layout, wide(), sizes());
      }
      if (next.layout !== undefined) {
        const normalized = dashboardNormalize(next.layout, wide(), sizes());
        if (!dashboardSameLayout(normalized, layout)) {
          if (session) cancel(false);
          layout = normalized;
        }
      }
      if (!editing()) {
        clearPress();
        if (session) cancel(false);
      }
      render();
    },
    sync() {
      render();
      setState();
      reorderDom();
      restoreFocus();
    },
    cancel() {
      cancel();
    },
    destroy() {
      if (session) cancel(false);
      clearPress();
      root.removeEventListener('keydown', onKeydown);
      root.removeEventListener('focusout', onFocusout);
      root.removeEventListener('focusin', onFocusin);
      root.removeEventListener('click', onClick);
      root.removeEventListener('pointerdown', onPointerdown);
      root.removeEventListener('touchmove', onTouchmove);
      document.removeEventListener('pointermove', onPointermove);
      document.removeEventListener('pointerup', onPointerup);
      document.removeEventListener('pointercancel', onPointercancel);
      document.removeEventListener('keydown', onDocumentKeydown);
      resize?.disconnect();
      mutations?.disconnect();
    },
  };
}

/**
 * The ids of a stored layout in reading order: the order to render the
 * widgets in, so the tab order follows the screen.
 */
export function dashboardRenderOrder(
  layout: readonly Partial<DashboardItem>[] | null | undefined,
  columns: number = DASHBOARD_COLUMNS,
  sizes: readonly DashboardSize[] = DASHBOARD_SIZES,
): string[] {
  return dashboardReadingOrder(dashboardNormalize(layout, columns, sizes)).map((item) => item.id);
}
