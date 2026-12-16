/**
 * The Chart tooltip (#63): one small DOM controller every stack attaches to
 * the chart's root (Alpine's `apuiChart`, a React effect, a Vue mount hook),
 * so hover and keyboard focus behave the same everywhere. Not a Zag machine:
 * the marks are server- or framework-rendered SVG, and the controller only
 * listens on the root, so Livewire's morph and re-renders never detach it.
 *
 * Each mark (`[data-scope="chart"][data-part="mark"]`) is focusable, has an
 * accessible name, and carries `data-index`, `data-tooltip-title`,
 * `data-tooltip-body`, `data-anchor-x` and `data-anchor-y` (viewBox units).
 * Hovering or focusing one fills the tooltip part, places it above the
 * anchor, marks the mark `data-state="active"` and shows the line or area
 * chart's point (crosshair and dots) for that category. Escape, blur and
 * pointer leave hide it, but the pointer may move onto the tooltip and it
 * stays (SC 1.4.13, hoverable). The tooltip is `aria-hidden`: the mark's
 * name already says the same.
 *
 * The 1.1 additions (#164 to #168):
 *
 * - `data-tooltip-rows` (JSON, from the geometry's `rows`) draws the tooltip
 *   as rows with a key each: the series, the dashed comparison, the change.
 * - A mark outside the SVG (a horizontal bar's row) is anchored above its own
 *   box, so it needs no `data-anchor-*`.
 * - Annotation markers (`data-part="annotation"`, `data-ids`) and unusual-day
 *   markers (`data-part="anomaly"`, `data-id`, and `data-ids` on a cluster)
 *   show their tooltip too, and are buttons: a click, Enter or Space
 *   dispatches a bubbling `annotation-select` (`detail: { ids }`) or
 *   `anomaly-select` (`detail: { id, index, ids }`) from the root, for the
 *   app's panel. As with
 *   marks, a held (repeating) or modified key dispatches nothing.
 * - In a heatmap (`data-type="heatmap"`) only one cell is in the tab order;
 *   the arrow keys, Home and End move between cells by `data-row` and
 *   `data-index`, and the cell they land on takes the tab stop.
 *
 * Interactive marks (#170, D-069): a root with `data-dimension` has one mark
 * in the tab order. The arrow keys move it, Left and Up back, Right and Down
 * forward in the marks' order, Home and End to the ends. A mark with
 * `data-category` is a button: a click, Enter or Space dispatches a bubbling
 * `mark-select` (`detail: { dimension, value, index, series }`) from the
 * root, for the app to filter by. Pressed state is the app's: it re-renders
 * with `selected`.
 */

const MARK = '[data-scope="chart"][data-part="mark"]';
const ANNOTATION = '[data-scope="chart"][data-part="annotation"]';
const ANOMALY = '[data-scope="chart"][data-part="anomaly"]';
const TIP = `${MARK}, ${ANNOTATION}, ${ANOMALY}`;
const TOOLTIP = '[data-scope="chart"][data-part="tooltip"]';
const POINT = '[data-scope="chart"][data-part="point"]';

/** A tooltip row, as the geometry's `rows` writes it to `data-tooltip-rows`. */
interface TooltipRow {
  name: string;
  value: string;
  series?: number;
  comparison?: boolean;
  change?: boolean;
}

/** The rows in `data-tooltip-rows`, or null when it's missing or not a list of rows. */
function tooltipRows(mark: Element): TooltipRow[] | null {
  const raw = mark.getAttribute('data-tooltip-rows');
  if (!raw) return null;
  try {
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) return null;
    const usable = rows.filter(
      (row): row is TooltipRow =>
        typeof row === 'object' &&
        row !== null &&
        typeof (row as TooltipRow).name === 'string' &&
        typeof (row as TooltipRow).value === 'string',
    );
    // No usable row: the plain title and body instead.
    return usable.length > 0 ? usable : null;
  } catch {
    return null;
  }
}

/**
 * A marker's ids (an annotation's, or an unusual-day cluster's): a JSON list of strings, so an id may hold a
 * space. A value that isn't JSON is read as space-separated ids.
 */
export function markerIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {
    // Not JSON: fall through to space-separated ids.
  }
  return raw.split(/\s+/).filter(Boolean);
}

/** A tooltip row: its key (a series swatch or the dashed comparison), name and value. */
function rowElement(row: TooltipRow): HTMLElement {
  const line = document.createElement('span');
  line.setAttribute('data-scope', 'chart');
  line.setAttribute('data-part', 'tooltipRow');
  if (!row.change) {
    const key = document.createElement('span');
    key.setAttribute('data-scope', 'chart');
    key.setAttribute('data-part', 'swatch');
    if (row.comparison) key.setAttribute('data-comparison', '');
    else if (typeof row.series === 'number') key.setAttribute('data-series', String(row.series));
    line.append(key);
  } else {
    line.setAttribute('data-change', '');
  }
  const name = document.createElement('span');
  name.textContent = row.name;
  const value = document.createElement('span');
  value.setAttribute('data-scope', 'chart');
  value.setAttribute('data-part', 'tooltipValue');
  value.textContent = row.value;
  line.append(name, value);
  return line;
}

/**
 * The tooltip's top-left corner, relative to its containing block (the
 * chart's `body` part, which is `position: relative`).
 */
export interface ChartTooltipPosition {
  left: number;
  top: number;
  placement: 'top' | 'bottom';
}

/**
 * Where the tooltip goes: centered over the anchor and `gap` above it, kept
 * inside its containing block's width, or below the anchor when there's no
 * room above. The anchor is in the containing block's coordinates.
 */
export function chartTooltipPosition(
  anchor: { x: number; y: number },
  containerWidth: number,
  tip: { width: number; height: number },
  gap = 8,
): ChartTooltipPosition {
  const left = Math.min(
    Math.max(anchor.x - tip.width / 2, 0),
    Math.max(containerWidth - tip.width, 0),
  );
  const above = anchor.y - tip.height - gap;
  return above >= 0
    ? { left, top: above, placement: 'top' }
    : { left, top: anchor.y + gap, placement: 'bottom' };
}

/** Attaches the tooltip to a chart's root. Returns the cleanup. */
export function attachChartTooltip(root: HTMLElement): () => void {
  let active: Element | null = null;

  const markOf = (target: EventTarget | null): Element | null => {
    const found = target instanceof Element ? target.closest(TIP) : null;
    return found && root.contains(found) ? found : null;
  };

  /**
   * The box the tooltip's `left` and `top` are measured from: the padding box
   * of its offset parent (the `body` part), or the root when it has none.
   */
  const containerOf = (
    tooltip: HTMLElement,
  ): {
    left: number;
    top: number;
    width: number;
    height: number;
    clips: boolean;
    scrollLeft: number;
    scrollTop: number;
  } => {
    const container = tooltip.offsetParent instanceof HTMLElement ? tooltip.offsetParent : root;
    const box = container.getBoundingClientRect();
    return {
      left: box.left + container.clientLeft,
      top: box.top + container.clientTop,
      width: container.clientWidth || box.width,
      height: container.clientHeight || box.height,
      // A plot wider than its card scrolls (target size): the tooltip moves
      // with it, and must stay inside it, as the body clips.
      clips: getComputedStyle(container).overflowY !== 'visible',
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
    };
  };

  const anchorOf = (
    mark: Element,
    container: { left: number; top: number },
  ): { x: number; y: number; height?: number } => {
    const svg = mark.closest('svg');
    if (!svg) {
      // An HTML mark (a horizontal bar's row): above its own box, or below it.
      const own = mark.getBoundingClientRect();
      return {
        x: own.left - container.left + own.width / 2,
        y: own.top - container.top,
        height: own.height,
      };
    }
    const x = Number(mark.getAttribute('data-anchor-x') ?? 0);
    const y = Number(mark.getAttribute('data-anchor-y') ?? 0);
    const box = svg.getBoundingClientRect();
    const view = svg.viewBox?.baseVal;
    const scaleX = view && view.width ? box.width / view.width : 1;
    const scaleY = view && view.height ? box.height / view.height : 1;
    const anchor = {
      x: box.left - container.left + x * scaleX,
      y: box.top - container.top + y * scaleY,
    };
    // The tooltip takes the pointer (SC 1.4.13), so it must never cover the
    // mark it describes: above a marker's, bar's, slice's or cell's box, or
    // below it when flipped. A line or area chart's marks are whole columns:
    // those keep their point.
    const type = root.getAttribute('data-type');
    const boxed = type === 'bar' || type === 'donut' || type === 'heatmap';
    if (mark.matches(MARK) && !boxed) return anchor;
    const own = mark.getBoundingClientRect();
    const top = Math.min(anchor.y, own.top - container.top);
    return { x: anchor.x, y: top, height: Math.max(0, own.bottom - container.top - top) };
  };

  const setPoints = (index: string | null) => {
    for (const point of Array.from(root.querySelectorAll(POINT))) {
      point.setAttribute(
        'visibility',
        index !== null && point.getAttribute('data-index') === index ? 'visible' : 'hidden',
      );
    }
  };

  const hide = () => {
    active?.removeAttribute('data-state');
    active = null;
    setPoints(null);
    const tooltip = root.querySelector<HTMLElement>(TOOLTIP);
    if (tooltip) {
      tooltip.hidden = true;
      tooltip.removeAttribute('data-placement');
    }
  };

  const show = (mark: Element) => {
    if (active === mark) return;
    active?.removeAttribute('data-state');
    active = mark;
    mark.setAttribute('data-state', 'active');
    setPoints(mark.getAttribute('data-index'));
    const tooltip = root.querySelector<HTMLElement>(TOOLTIP);
    if (!tooltip) return;
    const title = document.createElement('strong');
    title.textContent = mark.getAttribute('data-tooltip-title') ?? '';
    const rows = tooltipRows(mark);
    tooltip.replaceChildren(
      title,
      ...(rows
        ? rows.map(rowElement)
        : [document.createTextNode(mark.getAttribute('data-tooltip-body') ?? '')]),
    );
    tooltip.hidden = false;
    const tipBox = tooltip.getBoundingClientRect();
    const container = containerOf(tooltip);
    const anchor = anchorOf(mark, container);
    const position = chartTooltipPosition(anchor, container.width, {
      width: tipBox.width,
      height: tipBox.height,
    });
    // Flipped below an HTML mark: under its bottom edge, not over it.
    if (position.placement === 'bottom' && anchor.height) position.top += anchor.height;
    // A scrolling body clips: keep the tooltip inside it.
    if (container.clips && position.top + tipBox.height > container.height) {
      position.top = Math.max(0, container.height - tipBox.height);
    }
    tooltip.style.left = `${position.left + container.scrollLeft}px`;
    tooltip.style.top = `${position.top + container.scrollTop}px`;
    tooltip.setAttribute('data-placement', position.placement);
  };

  const onOver = (event: Event) => {
    const mark = markOf(event.target);
    if (mark) show(mark);
    // A heatmap cell or interactive mark focused by a click takes the tab stop too.
    if (
      event.type === 'focusin' &&
      mark?.matches(MARK) &&
      (root.getAttribute('data-type') === 'heatmap' || interactiveRoot())
    ) {
      takeStop(mark);
    }
  };
  /** Whether `node` is in the tooltip: the pointer may move onto it (SC 1.4.13). */
  const inTooltip = (node: EventTarget | null): boolean => {
    const tooltip = root.querySelector<HTMLElement>(TOOLTIP);
    return tooltip !== null && !tooltip.hidden && node instanceof Node && tooltip.contains(node);
  };

  const onOut = (event: Event) => {
    const related = (event as MouseEvent | FocusEvent).relatedTarget;
    // Moving onto the tooltip keeps it: it's hoverable.
    if (event.type === 'mouseout' && inTooltip(related)) return;
    const mark = markOf(event.target);
    const next = markOf(related);
    if (mark && mark === active && next !== mark) {
      if (next) show(next);
      else hide();
      return;
    }
    // Leaving the tooltip: back to its mark keeps it, another mark takes it, else it hides.
    if (!mark && active && event.type === 'mouseout' && inTooltip(event.target)) {
      if (next) show(next);
      else hide();
    }
  };
  /** An annotation or unusual-day marker was chosen: tell the app, which opens its panel. */
  const select = (marker: Element) => {
    if (marker.matches(ANNOTATION)) {
      const ids = markerIds(marker.getAttribute('data-ids'));
      root.dispatchEvent(new CustomEvent('annotation-select', { bubbles: true, detail: { ids } }));
    } else if (marker.matches(ANOMALY)) {
      const id = marker.getAttribute('data-id') ?? '';
      // A cluster lists every day it stands for; one day is its own id.
      const ids = markerIds(marker.getAttribute('data-ids'));
      root.dispatchEvent(
        new CustomEvent('anomaly-select', {
          bubbles: true,
          detail: {
            id,
            index: Number(marker.getAttribute('data-index') ?? -1),
            ids: ids.length > 0 ? ids : [id],
          },
        }),
      );
    }
  };

  const markerOf = (target: EventTarget | null): Element | null => {
    const found = target instanceof Element ? target.closest(`${ANNOTATION}, ${ANOMALY}`) : null;
    return found && root.contains(found) ? found : null;
  };

  const onClick = (event: MouseEvent) => {
    const marker = markerOf(event.target);
    if (marker) {
      select(marker);
      return;
    }
    const mark = event.target instanceof Element ? event.target.closest(MARK) : null;
    if (mark && root.contains(mark)) choose(mark);
  };

  const interactiveRoot = () => root.hasAttribute('data-dimension');

  /** The marks a mark's arrow keys move between: its own plot's, or its rows'. */
  const siblingsOf = (mark: Element): Element[] => {
    const group = mark.closest('svg') ?? mark.closest('[data-scope="chart"][data-part="rows"]');
    return Array.from((group ?? root).querySelectorAll(MARK));
  };

  /** Puts the tab stop on `mark` alone. */
  const takeStop = (mark: Element) => {
    for (const each of siblingsOf(mark)) each.setAttribute('tabindex', each === mark ? '0' : '-1');
  };

  /** An interactive chart's arrow keys: the previous or next mark, or the first or last. */
  const moveMark = (mark: Element, key: string): boolean => {
    if (!interactiveRoot() || root.getAttribute('data-type') === 'heatmap') return false;
    const marks = siblingsOf(mark);
    const at = marks.indexOf(mark);
    const to: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowUp: at - 1,
      ArrowRight: at + 1,
      ArrowDown: at + 1,
      Home: 0,
      End: marks.length - 1,
    };
    if (!(key in to)) return false;
    const next = marks[to[key]!];
    if (!next) return true;
    takeStop(next);
    (next as HTMLElement | SVGElement).focus();
    return true;
  };

  /** A filtering mark was chosen: tell the app which category. */
  const choose = (mark: Element) => {
    const value = mark.getAttribute('data-category');
    if (value === null || !interactiveRoot()) return;
    root.dispatchEvent(
      new CustomEvent('mark-select', {
        bubbles: true,
        detail: {
          dimension: root.getAttribute('data-dimension') ?? '',
          value,
          index: Number(mark.getAttribute('data-index') ?? -1),
          series: Number(mark.getAttribute('data-series') ?? 0),
        },
      }),
    );
  };

  /** A heatmap's arrow keys: move the tab stop and focus to the next cell. */
  const moveCell = (cell: Element, key: string): boolean => {
    const plot = cell.closest('svg');
    if (!plot || root.getAttribute('data-type') !== 'heatmap') return false;
    const cells = Array.from(plot.querySelectorAll<SVGElement>(MARK));
    const row = Number(cell.getAttribute('data-row') ?? 0);
    const column = Number(cell.getAttribute('data-index') ?? 0);
    let rows = 0;
    let columns = 0;
    for (const each of cells) {
      rows = Math.max(rows, Number(each.getAttribute('data-row') ?? 0));
      columns = Math.max(columns, Number(each.getAttribute('data-index') ?? 0));
    }
    const target: Record<string, [number, number]> = {
      ArrowLeft: [row, column - 1],
      ArrowRight: [row, column + 1],
      ArrowUp: [row - 1, column],
      ArrowDown: [row + 1, column],
      Home: [row, 0],
      End: [row, columns],
    };
    const to = target[key];
    if (!to) return false;
    const [nextRow, nextColumn] = to;
    if (nextRow < 0 || nextRow > rows || nextColumn < 0 || nextColumn > columns) return true;
    const next = cells.find(
      (each) =>
        Number(each.getAttribute('data-row') ?? 0) === nextRow &&
        Number(each.getAttribute('data-index') ?? 0) === nextColumn,
    );
    if (!next) return true;
    for (const each of cells) each.setAttribute('tabindex', each === next ? '0' : '-1');
    next.focus();
    return true;
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && active) {
      hide();
      return;
    }
    const marker = markerOf(event.target);
    if (marker && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      // As marks: a held key or a shortcut isn't a choice.
      if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) select(marker);
      return;
    }
    const mark = event.target instanceof Element ? event.target.closest(MARK) : null;
    if (!mark || !root.contains(mark)) return;
    if ((event.key === 'Enter' || event.key === ' ') && mark.hasAttribute('data-category')) {
      event.preventDefault();
      // A held key or a shortcut isn't a choice: one filter per press.
      if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) choose(mark);
      return;
    }
    if (
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      (moveCell(mark, event.key) || moveMark(mark, event.key))
    ) {
      event.preventDefault();
    }
  };

  root.addEventListener('mouseover', onOver);
  root.addEventListener('mouseout', onOut);
  root.addEventListener('focusin', onOver);
  root.addEventListener('focusout', onOut);
  root.addEventListener('keydown', onKey);
  root.addEventListener('click', onClick);
  return () => {
    root.removeEventListener('mouseover', onOver);
    root.removeEventListener('mouseout', onOut);
    root.removeEventListener('focusin', onOver);
    root.removeEventListener('focusout', onOut);
    root.removeEventListener('keydown', onKey);
    root.removeEventListener('click', onClick);
  };
}
