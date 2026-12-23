/**
 * The GeoMap controller (#171, D-071): one small DOM controller every stack
 * attaches to the map's root (Alpine's `apuiGeoMap`, a React effect, a Vue
 * mount hook), so hover, keyboard and filtering behave the same everywhere.
 * Like the Chart's, it listens on the root only, so Livewire's morph and
 * re-renders never detach it.
 *
 * - A tile with a value (`[data-scope="geo-map"][data-part="tile"]` with
 *   `data-tooltip-title`) shows the tooltip on hover and focus, placed above
 *   it, and is marked `data-state="active"`. Escape, blur and pointer leave
 *   hide it, but the pointer may move onto the tooltip and it stays (SC
 *   1.4.13, hoverable). The tooltip is `aria-hidden`: the tile's name says
 *   the same.
 * - An interactive tile is a button: a click (and so Enter or Space)
 *   dispatches a bubbling `tile-select` from the root with
 *   `{ dimension, code, value, index }`, for the app's filter. A held
 *   (repeating) Enter dispatches it once.
 * - Only one tile is in the tab order. The arrow keys move it across the
 *   grid by `data-row` and `data-column` to the nearest tile with a value,
 *   Home and End to the first and last in reading order. The grid never
 *   mirrors (D-071), so ArrowLeft is always toward the west.
 */
import { chartTooltipPosition } from './chart-tooltip';

const ROOT = '.apui-geo-map';
const TILE = '[data-scope="geo-map"][data-part="tile"]';
const BUTTON = `button${TILE}`;
const TOOLTIP = '[data-scope="geo-map"][data-part="tooltip"]';

const place = (tile: Element) => ({
  row: Number(tile.getAttribute('data-row') ?? 0),
  column: Number(tile.getAttribute('data-column') ?? 0),
});

/**
 * The tile an arrow key moves to from `from`: the nearest in that direction,
 * the straight line first, then the closest across. Null at the edge.
 */
export function geoMapNeighbor<T extends { row: number; column: number }>(
  tiles: readonly T[],
  from: { row: number; column: number },
  key: string,
): T | null {
  const reading = [...tiles].sort((a, b) => a.row - b.row || a.column - b.column);
  if (key === 'Home') return reading[0] ?? null;
  if (key === 'End') return reading[reading.length - 1] ?? null;
  const axis: Record<string, [number, number]> = {
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
  };
  const direction = axis[key];
  if (!direction) return null;
  const [dRow, dColumn] = direction;
  let best: T | null = null;
  let bestScore = Infinity;
  for (const tile of tiles) {
    const along = (tile.row - from.row) * dRow + (tile.column - from.column) * dColumn;
    if (along <= 0) continue;
    const across = Math.abs(dRow !== 0 ? tile.column - from.column : tile.row - from.row);
    // A tile on the straight line wins, the nearest first; past it, the
    // closest, counting a step across as two along.
    const value = across === 0 ? along : 1e6 + along + across * 2;
    if (value < bestScore) {
      best = tile;
      bestScore = value;
    }
  }
  return best;
}

/** Attaches the GeoMap controller to a map's root. Returns the cleanup. */
export function attachGeoMap(root: HTMLElement): () => void {
  let active: Element | null = null;
  const owns = (element: Element): boolean => element.closest(ROOT) === root;
  const ownTooltip = () =>
    Array.from(root.querySelectorAll<HTMLElement>(TOOLTIP)).find(owns) ?? null;
  const ownButtons = () => Array.from(root.querySelectorAll<HTMLElement>(BUTTON)).filter(owns);

  const tileOf = (target: EventTarget | null): Element | null => {
    const found = target instanceof Element ? target.closest(TILE) : null;
    return found && owns(found) && found.hasAttribute('data-tooltip-title') ? found : null;
  };

  const hide = () => {
    active?.removeAttribute('data-state');
    active = null;
    const tooltip = ownTooltip();
    if (tooltip) {
      tooltip.hidden = true;
      tooltip.removeAttribute('data-placement');
    }
  };

  const show = (tile: Element) => {
    const tooltip = ownTooltip();
    // Skip only while the tile's tooltip is still up: a morph (a poll) can
    // keep the tile but reset its state and hide the tooltip.
    if (
      active === tile &&
      tile.getAttribute('data-state') === 'active' &&
      (!tooltip || !tooltip.hidden)
    ) {
      return;
    }
    active?.removeAttribute('data-state');
    active = tile;
    tile.setAttribute('data-state', 'active');
    if (!tooltip) return;
    const title = document.createElement('strong');
    title.textContent = tile.getAttribute('data-tooltip-title') ?? '';
    tooltip.replaceChildren(
      title,
      document.createTextNode(tile.getAttribute('data-tooltip-body') ?? ''),
    );
    tooltip.hidden = false;
    const container = tooltip.offsetParent instanceof HTMLElement ? tooltip.offsetParent : root;
    const box = container.getBoundingClientRect();
    const own = tile.getBoundingClientRect();
    const tip = tooltip.getBoundingClientRect();
    const anchor = {
      x: own.left - box.left - container.clientLeft + own.width / 2,
      y: own.top - box.top - container.clientTop,
    };
    const position = chartTooltipPosition(anchor, container.clientWidth || box.width, {
      width: tip.width,
      height: tip.height,
    });
    // Flipped below: under the tile, not over it.
    if (position.placement === 'bottom') position.top += own.height;
    // An interactive map wider than its card scrolls (target size, D-071):
    // the tooltip moves with it and stays inside it.
    if (
      getComputedStyle(container).overflowY !== 'visible' &&
      position.top + tip.height > container.clientHeight
    ) {
      position.top = Math.max(0, container.clientHeight - tip.height);
    }
    tooltip.style.left = `${position.left + container.scrollLeft}px`;
    tooltip.style.top = `${position.top + container.scrollTop}px`;
    tooltip.setAttribute('data-placement', position.placement);
  };

  const onOver = (event: Event) => {
    const tile = tileOf(event.target);
    if (tile) show(tile);
    // A tile focused by a click takes the tab stop too.
    if (event.type === 'focusin' && tile?.matches(BUTTON)) setStop(tile);
  };

  /** Whether `node` is in the tooltip: the pointer may move onto it (SC 1.4.13). */
  const inTooltip = (node: EventTarget | null): boolean => {
    const tooltip = ownTooltip();
    return tooltip !== null && !tooltip.hidden && node instanceof Node && tooltip.contains(node);
  };

  const onOut = (event: Event) => {
    const related = (event as MouseEvent | FocusEvent).relatedTarget;
    // Moving onto the tooltip keeps it: it's hoverable.
    if (event.type === 'mouseout' && inTooltip(related)) return;
    const tile = tileOf(event.target);
    const next = tileOf(related);
    if (tile && tile === active && next !== tile) {
      if (next) show(next);
      else hide();
      return;
    }
    // Leaving the tooltip: back to its tile keeps it, another tile takes it, else it hides.
    if (!tile && active && event.type === 'mouseout' && inTooltip(event.target)) {
      if (next) show(next);
      else hide();
    }
  };

  const setStop = (target: Element) => {
    for (const each of ownButtons()) {
      each.setAttribute('tabindex', each === target ? '0' : '-1');
    }
  };

  const onClick = (event: MouseEvent) => {
    const tile = event.target instanceof Element ? event.target.closest(BUTTON) : null;
    if (!tile || !owns(tile)) return;
    root.dispatchEvent(
      new CustomEvent('tile-select', {
        bubbles: true,
        detail: {
          dimension: root.getAttribute('data-dimension') ?? '',
          code: tile.getAttribute('data-code') ?? '',
          value: Number(tile.getAttribute('data-value') ?? Number.NaN),
          index: Number(tile.getAttribute('data-index') ?? -1),
        },
      }),
    );
  };

  const onKey = (event: KeyboardEvent) => {
    if (!(event.target instanceof Element) || !owns(event.target)) return;
    if (event.key === 'Escape') {
      if (active) hide();
      return;
    }
    const tile = event.target instanceof Element ? event.target.closest(BUTTON) : null;
    if (!tile || !owns(tile)) return;
    // A held key isn't a choice: one tile-select per press, as mark-select.
    if ((event.key === 'Enter' || event.key === ' ') && event.repeat) {
      event.preventDefault();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const buttons = ownButtons();
    const placed = buttons.map((element) => ({ element, ...place(element) }));
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const next = geoMapNeighbor(placed, place(tile), event.key);
    if (!next) return;
    setStop(next.element);
    next.element.focus();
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
