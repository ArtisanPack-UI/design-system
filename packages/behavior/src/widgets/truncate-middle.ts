/**
 * TruncateMiddle's controller (#182, G38, D-083). The component renders
 *
 *   <span class="apui-truncate-middle" data-scope="truncate-middle" data-part="root" data-kind="path" dir="ltr">
 *     <span class="apui-sr-only" data-scope="truncate-middle" data-part="label">/blog/2026/11/how-we-measure-engaged-time-without-cookies</span>
 *     <span data-scope="truncate-middle" data-part="start" aria-hidden="true">/blog/2026/11/how-we-measure-engaged-time</span><span
 *           data-scope="truncate-middle" data-part="end" aria-hidden="true">-without-cookies</span>
 *     <span class="apui-tooltip" data-scope="truncate-middle" data-part="tooltip" aria-hidden="true" hidden></span>
 *   </span>
 *
 * and the CSS ellipsizes `start`. The `label` is visually hidden by the
 * `apui-sr-only` utility in the markup, so it stays hidden in headless mode
 * (D-012). It is the accessible name, once: start and end are flex items,
 * which a name computed from content would read with a space between them.
 * This controller notices when the start is cut:
 *
 * - it sets `data-truncated` on the root, and dispatches a bubbling
 *   `truncated-change` with `{ truncated }` when that changes;
 * - while truncated, it shows the whole value in the tooltip part (Tooltip's
 *   look: `.apui-tooltip`) after `delay` on hover, at once when the root or
 *   the control it sits in gets keyboard focus, and hides it on leave, blur or
 *   Escape. The pointer can move onto it (WCAG 1.4.13);
 * - while truncated and not inside a focusable control, it gives the root
 *   `tabindex="0"` so keyboard users can reach the tooltip, and takes it away
 *   again when the value fits.
 *
 * The tooltip is aria-hidden and never linked with aria-describedby: the
 * label already makes the whole value the accessible name, so a description
 * would read it twice. Its text is set with textContent, never as markup.
 */
import { position, type LogicalPlacement } from '../positioning';
import { TOOLTIP_DELAY, TOOLTIP_GUTTER } from './tooltip';

/** The `data-scope` TruncateMiddle's parts carry. */
export const TRUNCATE_MIDDLE_SCOPE = 'truncate-middle';

/** The event the root dispatches when the value starts or stops being cut. */
export const TRUNCATED_CHANGE_EVENT = 'truncated-change';

export interface TruncateMiddleControllerOptions {
  /** Milliseconds the pointer rests before the tooltip shows. @defaultValue 400 */
  delay?: number;
  /** Milliseconds before it hides once the pointer leaves. @defaultValue 150 */
  closeDelay?: number;
  /** The root's side the tooltip sits on. @defaultValue 'top' */
  placement?: LogicalPlacement;
  /** No tooltip, even when cut (the cell already shows the value elsewhere). */
  disabled?: boolean;
  /** Called when the value starts or stops being cut. */
  onTruncatedChange?: (truncated: boolean) => void;
}

export interface TruncateMiddleController {
  /** Whether the value is cut right now. */
  readonly truncated: boolean;
  /** Measures again (after the value changed outside a re-render the controller sees). */
  update(): void;
  /** Changes the options; the next show and measure use them. */
  setOptions(options: TruncateMiddleControllerOptions): void;
  /** Shows the tooltip now, if the value is cut. */
  show(): void;
  /** Hides the tooltip. */
  hide(): void;
  destroy(): void;
}

/**
 * The controls a value can sit in: links, buttons and widget roles that take
 * focus themselves (a grid's roving cells included). Never any element with a
 * tabindex, so a `<main tabindex="-1">` skip target or a dialog panel is
 * never mistaken for one.
 */
const CONTROL = [
  'a[href]',
  'button',
  'summary',
  ...['button', 'link', 'gridcell', 'row', 'option', 'menuitem', 'tab', 'treeitem'].map(
    (role) => `[role="${role}"][tabindex]`,
  ),
].join(', ');

/** Writes text only when it differs, so the controller's own observer isn't woken by it. */
const setText = (el: HTMLElement, text: string) => {
  if (el.textContent !== text) el.textContent = text;
};

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-scope="${TRUNCATE_MIDDLE_SCOPE}"][data-part="${name}"]`);

/** Attaches the controller to a TruncateMiddle root. */
export function attachTruncateMiddle(
  root: HTMLElement,
  initial: TruncateMiddleControllerOptions = {},
): TruncateMiddleController {
  let options = { ...initial };
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  let truncated = root.hasAttribute('data-truncated');
  let ownTabIndex = false;
  let frame = 0;
  let openTimer: ReturnType<typeof setTimeout> | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  let stopPosition: (() => void) | null = null;
  let destroyed = false;

  /** The control focus lands on: the link, button or widget cell it sits in, else the root itself. */
  const host = (): HTMLElement => root.parentElement?.closest<HTMLElement>(CONTROL) ?? root;

  const fullText = () =>
    part(root, 'label')?.textContent ??
    `${part(root, 'start')?.textContent ?? ''}${part(root, 'end')?.textContent ?? ''}`;

  function measure(): void {
    frame = 0;
    if (destroyed) return;
    const start = part(root, 'start');
    const end = part(root, 'end');
    const cut = (el: HTMLElement | null) => !!el && el.scrollWidth - el.clientWidth > 0.5;
    const next = cut(start) || cut(end);
    if (next !== truncated) {
      truncated = next;
      root.toggleAttribute('data-truncated', next);
      options.onTruncatedChange?.(next);
      root.dispatchEvent(
        new CustomEvent(TRUNCATED_CHANGE_EVENT, { bubbles: true, detail: { truncated: next } }),
      );
      if (!next) hide();
    }
    // Reachable by keyboard only when there's something to reach, and only when
    // no control around it already takes focus.
    const wantsTab = truncated && !options.disabled && host() === root;
    if (wantsTab && !root.hasAttribute('tabindex')) {
      root.tabIndex = 0;
      ownTabIndex = true;
    } else if (!wantsTab && ownTabIndex) {
      root.removeAttribute('tabindex');
      ownTabIndex = false;
    }
    const tip = part(root, 'tooltip');
    if (tip && !tip.hidden) setText(tip, fullText());
  }

  // Writes only attributes that don't change the size, so it never wakes itself.
  const schedule = () => {
    if (frame || destroyed) return;
    frame = view?.requestAnimationFrame?.(measure) ?? 0;
    if (!frame) measure();
  };

  function show(): void {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    if (!truncated || options.disabled || destroyed) return;
    const tip = part(root, 'tooltip');
    if (!tip) return;
    setText(tip, fullText());
    tip.setAttribute('aria-hidden', 'true');
    tip.hidden = false;
    tip.dataset.state = 'open';
    stopPosition?.();
    stopPosition = position(root, tip, {
      placement: options.placement ?? 'top',
      gutter: TOOLTIP_GUTTER,
    });
  }

  function hide(): void {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    stopPosition?.();
    stopPosition = null;
    const tip = part(root, 'tooltip');
    if (!tip) return;
    tip.hidden = true;
    delete tip.dataset.state;
  }

  const enter = () => {
    clearTimeout(closeTimer);
    if (!truncated) return;
    clearTimeout(openTimer);
    openTimer = setTimeout(show, options.delay ?? TOOLTIP_DELAY);
  };
  const leave = (event: PointerEvent) => {
    const next = event.relatedTarget;
    const tip = part(root, 'tooltip');
    if (next instanceof Node && (root.contains(next) || tip?.contains(next))) return;
    clearTimeout(openTimer);
    closeTimer = setTimeout(hide, options.closeDelay ?? 150);
  };

  let focusHost: HTMLElement | null = null;
  const onFocus = (event: FocusEvent) => {
    // Keyboard focus only: a click that focuses a row's button shouldn't flash it.
    const target = event.target as Element | null;
    if (target && typeof target.matches === 'function' && !target.matches(':focus-visible')) return;
    show();
  };
  const onBlur = () => hide();
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !part(root, 'tooltip')?.hidden) hide();
  };

  function bindHost(): void {
    const next = host();
    if (next === focusHost) return;
    focusHost?.removeEventListener('focusin', onFocus);
    focusHost?.removeEventListener('focusout', onBlur);
    focusHost = next;
    focusHost.addEventListener('focusin', onFocus);
    focusHost.addEventListener('focusout', onBlur);
  }

  root.addEventListener('pointerenter', enter);
  root.addEventListener('pointerleave', leave);
  doc.addEventListener('keydown', onKey);
  const tipOf = () => part(root, 'tooltip');
  const tipEnter = () => clearTimeout(closeTimer);
  const tipLeave = (event: PointerEvent) => leave(event);
  const tip = tipOf();
  tip?.addEventListener('pointerenter', tipEnter);
  tip?.addEventListener('pointerleave', tipLeave);
  bindHost();

  const resize = view?.ResizeObserver ? new view.ResizeObserver(schedule) : null;
  resize?.observe(root);
  const start = part(root, 'start');
  if (start) resize?.observe(start);
  // A new value (a morph, a re-render) changes the text, not always the size.
  const mutations = view?.MutationObserver
    ? new view.MutationObserver(() => {
        bindHost();
        schedule();
      })
    : null;
  mutations?.observe(root, { childList: true, characterData: true, subtree: true });
  measure();

  return {
    get truncated() {
      return truncated;
    },
    update: () => {
      bindHost();
      measure();
    },
    setOptions(next) {
      options = { ...options, ...next };
      if (options.disabled) hide();
      measure();
    },
    show,
    hide,
    destroy() {
      destroyed = true;
      if (frame) view?.cancelAnimationFrame?.(frame);
      hide();
      resize?.disconnect();
      mutations?.disconnect();
      root.removeEventListener('pointerenter', enter);
      root.removeEventListener('pointerleave', leave);
      doc.removeEventListener('keydown', onKey);
      tip?.removeEventListener('pointerenter', tipEnter);
      tip?.removeEventListener('pointerleave', tipLeave);
      focusHost?.removeEventListener('focusin', onFocus);
      focusHost?.removeEventListener('focusout', onBlur);
      focusHost = null;
      if (ownTabIndex) root.removeAttribute('tabindex');
      ownTabIndex = false;
    },
  };
}
