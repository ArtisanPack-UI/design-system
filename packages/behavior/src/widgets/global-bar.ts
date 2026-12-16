/**
 * GlobalBar's controller (#176, D-074, G17): the DOM work every stack shares
 * on top of the report state in `data/report-state`. One function,
 * `attachGlobalBar`, wired by Alpine's `apuiGlobalBar`, React's and Vue's
 * `useGlobalBar`.
 *
 * - **Overflow (G13).** The filter chips stay in one row. When the next chip
 *   would wrap, it and the rest move into the "+N more" chip's Popover: each
 *   row chip past the fold gets `data-overflow` and `hidden`, and the
 *   matching overflow item (same `data-key`) gets `data-overflow` and loses
 *   `hidden`. The more chip has `hidden` while nothing is folded. State is
 *   in the markup, so headless mode (D-012) hides the same things; without
 *   the component CSS the list isn't a flex row, so nothing folds. The more
 *   trigger reads "+N more" and is named "Show N more filters". It runs
 *   again whenever the bar resizes or its chips change, so Livewire's morph
 *   and a React or Vue re-render keep it right. Inside the bottom sheet
 *   (narrow bars) the list isn't shown, so nothing is folded.
 *   The more chip's Popover may be teleported (Popover's `portal`, on by
 *   default): the controller finds its content through the more trigger's
 *   `aria-controls` and marks, observes and listens to it there too.
 * - **Copy link.** Copies the report's URL. The button's label reads
 *   "Copied" for 2 seconds and the change is announced. Without clipboard
 *   access it opens the link panel (rendered with `hidden`, which the
 *   controller toggles with its `data-state`) with the URL selected; Escape or a click
 *   outside closes it and returns focus to the button. Either way the root
 *   dispatches a bubbling `link-copy` event, `{ url, copied }` (named apart
 *   from the native `copy` event).
 * - **Focus.** After a chip's clear button removes its filter, focus moves
 *   to the next chip, else the previous one, else Add filter; after Clear
 *   all, to Add filter. `markAdded(key)` rings a new chip for 2 seconds and
 *   focuses it. Chips fold before focus moves, and a focused chip that folds
 *   hands focus to the more chip, so focus never drops to the page.
 * - **Announcements.** The bar never has a live region of its own: it
 *   dispatches a bubbling `announce` event (`{ message, politeness }`) that
 *   the page's Announcer (G15) reads. That includes the mode strip: when it
 *   appears or its text changes, its text is announced once.
 *
 * Markup (scope `global-bar`; every part is `data-scope="global-bar"
 * data-part="…"`):
 *
 *   <div class="apui-global-bar" data-scope="global-bar" data-part="root">
 *     <section data-part="bar" aria-label="Report scope and filters">
 *       <div data-part="scope">…site, range, comparison, extra, timeZone, copyLink,
 *         <div data-part="linkPanel" data-state="closed" hidden>…linkInput…</div></div>
 *       <div data-part="filters" role="group" aria-label="Filters, 2 active">
 *         <span data-part="filtersLabel">Filters</span>
 *         <div data-part="filterList">
 *           <div data-part="filter" data-key="country:is">…a FilterChip…</div>
 *           <div data-part="more" hidden><button data-part="moreTrigger"><span data-part="moreLabel"></span></button></div>
 *         </div>
 *         <button data-part="addFilter">Add filter</button>
 *         <button data-part="clearAll">Clear all</button>
 *       </div>
 *       <button data-part="sheetTrigger">Filters (2)</button>
 *     </section>
 *     <div data-part="mode">…</div>
 *   </div>
 *
 * The more chip's Popover content holds `overflowItem` parts, one per
 * filter with the same `data-key`, each a removable chip, rendered with
 * `hidden` until the controller folds its chip.
 */
import { normalizeLocale, pluralForm } from '../i18n';

/** The part scope. */
export const GLOBAL_BAR_SCOPE = 'global-bar';

/** The controller's built-in text. Livewire translates each through __(). */
export const GLOBAL_BAR_STRINGS = {
  /** The more chip's visible text. */
  more: '+{count} more',
  /** The more chip's name. A translation may hold more plural forms separated by `|` (D-093). */
  moreAccessible: 'Show {count} more filters',
  /** The more chip's name when the count is one (the locale's `one` plural category). */
  moreAccessibleOne: 'Show {count} more filter',
  /** The copy button's label after a copy. */
  copied: 'Copied',
  /** What the announcer reads after a copy. */
  copiedAnnouncement: 'Link to this view copied',
};

/** The controller's strings, any of them replaced. */
export type GlobalBarStrings = Partial<typeof GLOBAL_BAR_STRINGS>;

/** How loud an announcement is. */
export type GlobalBarPoliteness = 'polite' | 'assertive';

/** Options for `attachGlobalBar`. */
export interface GlobalBarOptions {
  /** Replacement strings, or a getter read each time they're used (the React and Vue hooks pass one, so changed strings apply). */
  strings?: GlobalBarStrings | (() => GlobalBarStrings | undefined);
  /** The URL Copy link copies. @defaultValue location.href */
  url?: () => string;
  /** How long the button reads Copied, in ms. @defaultValue 2000 */
  copiedFor?: number;
  /** How long a new chip keeps its ring, in ms. @defaultValue 2000 */
  addedFor?: number;
  /** The clipboard to write to. @defaultValue navigator.clipboard */
  clipboard?: Pick<Clipboard, 'writeText'> | null;
}

/** What `attachGlobalBar` returns. */
export interface GlobalBarController {
  /** Folds the chips into the more chip again; it also runs on its own on resize and change. */
  update(): void;
  /** Copies the URL; opens the link panel when the clipboard isn't available. Resolves true when copied. */
  copyLink(): Promise<boolean>;
  /** Closes the link panel. */
  closeLinkPanel(options?: { focus?: boolean }): void;
  /** Rings the chip with this `data-key` for a moment and, unless `focus` is false, focuses it. */
  markAdded(key: string, options?: { focus?: boolean }): void;
  /** Dispatches the bubbling `announce` event for the page's announcer. */
  announce(message: string, politeness?: GlobalBarPoliteness): void;
  /** Removes the listeners and observers. */
  destroy(): void;
}

const fill = (template: string, count: number) =>
  template.replace(/\{count\}/g, () => String(count));

/**
 * The more chip's name in the count's plural form, in the page's language.
 * The caller's own forms win, and the English `moreAccessibleOne` never
 * shadows a translated `moreAccessible`.
 */
function moreName(overrides: GlobalBarStrings | undefined, count: number, lang: string | null) {
  const locale = normalizeLocale(lang);
  let one: boolean;
  try {
    one = new Intl.PluralRules(locale).select(count) === 'one';
  } catch {
    one = count === 1;
  }
  const own = (name: 'moreAccessible' | 'moreAccessibleOne') => {
    const value = overrides?.[name];
    return typeof value === 'string' && value !== '' ? value : undefined;
  };
  const text = one
    ? (own('moreAccessibleOne') ?? own('moreAccessible') ?? GLOBAL_BAR_STRINGS.moreAccessibleOne)
    : (own('moreAccessible') ?? GLOBAL_BAR_STRINGS.moreAccessible);
  return fill(pluralForm(text, count, locale), count);
}

const CHIP_TRIGGER = '[data-scope="filter-chip"][data-part="trigger"]';
const CHIP_CLEAR = '[data-scope="filter-chip"][data-part="clear"]';

type Pending =
  { kind: 'remove'; key: string; index: number; fromOverflow: boolean } | { kind: 'clear' };

/** Attaches GlobalBar's controller to its root. */
export function attachGlobalBar(
  root: HTMLElement,
  options: GlobalBarOptions = {},
): GlobalBarController {
  const text = (): typeof GLOBAL_BAR_STRINGS => ({
    ...GLOBAL_BAR_STRINGS,
    ...(typeof options.strings === 'function' ? options.strings() : options.strings),
  });
  const copiedFor = options.copiedFor ?? 2000;
  const addedFor = options.addedFor ?? 2000;
  const view = root.ownerDocument.defaultView;

  const part = (name: string, within: ParentNode = root) =>
    within.querySelector<HTMLElement>(`[data-scope="${GLOBAL_BAR_SCOPE}"][data-part="${name}"]`);
  const parts = (name: string, within: ParentNode = root) =>
    Array.from(
      within.querySelectorAll<HTMLElement>(
        `[data-scope="${GLOBAL_BAR_SCOPE}"][data-part="${name}"]`,
      ),
    );
  const rowItems = () => {
    const list = part('filterList');
    return list ? parts('filter', list).filter((item) => item.parentElement === list) : [];
  };
  const keyOf = (item: HTMLElement, index: number) => item.dataset.key ?? String(index);
  const shown = (el: HTMLElement) => el.getClientRects().length > 0;

  /* The more chip's Popover content, when it's teleported out of the root */

  let portal: HTMLElement | null = null;

  function portalContent(): HTMLElement | null {
    const id = part('moreTrigger')?.getAttribute('aria-controls');
    const content = id ? root.ownerDocument.getElementById(id) : null;
    return content && !root.contains(content) ? content : null;
  }

  /** Every overflow item, in the root or in the teleported Popover. */
  const overflowItems = () => [
    ...parts('overflowItem'),
    ...(portal ? parts('overflowItem', portal) : []),
  ];

  /* Overflow */

  let frame = 0;
  let destroyed = false;
  let mutations: MutationObserver | null = null;

  function setCount(count: number): void {
    const more = part('more');
    if (!more) return;
    if (count > 0) more.setAttribute('data-count', String(count));
    else more.removeAttribute('data-count');
    more.hidden = count === 0;
    const strings = text();
    const label = part('moreLabel', more);
    const visible = fill(strings.more, count);
    if (label && label.textContent !== visible) label.textContent = visible;
    const trigger = part('moreTrigger', more);
    const name = moreName(
      typeof options.strings === 'function' ? options.strings() : options.strings,
      count,
      root.closest('[lang]')?.getAttribute('lang') ?? null,
    );
    if (trigger && trigger.getAttribute('aria-label') !== name)
      trigger.setAttribute('aria-label', name);
  }

  /** Folds the chips, then drops the mutations it made itself, so it never wakes itself up. */
  function layout(): void {
    if (frame) view?.cancelAnimationFrame?.(frame);
    frame = 0;
    bindPortal();
    fold();
    watchMode();
    mutations?.takeRecords();
  }

  function fold(): void {
    // Read before anything hides: a hidden element loses focus on the next style read.
    const active = root.ownerDocument.activeElement;
    foldChips();
    const moved = rowItems().find(
      (item) => item.hasAttribute('data-overflow') && active && item.contains(active),
    );
    if (moved) part('moreTrigger')?.focus();
  }

  /** Folds or unfolds a row chip (`over` false) or an overflow item (`over` true), in the markup. */
  function setFolded(item: HTMLElement, folded: boolean, over: boolean): void {
    item.toggleAttribute('data-overflow', folded);
    item.hidden = over ? !folded : folded;
  }

  function foldChips(): void {
    const list = part('filterList');
    const items = rowItems();
    for (const item of items) setFolded(item, false, false);
    const overflow = overflowItems();
    for (const item of overflow) setFolded(item, false, true);
    setCount(0);
    if (!list || !items.length || !shown(list)) return;
    // Headless (no component CSS): the list isn't a row, so there's nothing to fold.
    if (!/flex/.test(view?.getComputedStyle(list).display ?? 'flex')) return;

    const first = items[0]!.getBoundingClientRect();
    const fits = (el: HTMLElement) => el.getBoundingClientRect().top < first.top + first.height / 2;
    if (items.every(fits)) return;

    const more = part('more');
    let visible = items.length;
    while (visible > 0) {
      visible -= 1;
      setFolded(items[visible]!, true, false);
      setCount(items.length - visible);
      const last = visible > 0 ? items[visible - 1]! : null;
      if ((!last || fits(last)) && (!more || !shown(more) || fits(more))) break;
    }

    const folded = new Set(items.slice(visible).map((item, i) => keyOf(item, visible + i)));
    overflow.forEach((item, index) => {
      if (folded.has(keyOf(item, index))) setFolded(item, true, true);
    });
  }

  function schedule(): void {
    if (destroyed || frame) return;
    frame = view?.requestAnimationFrame ? view.requestAnimationFrame(layout) : (layout(), 0);
  }

  /* Focus after removing */

  let pending: Pending | null = null;
  let pendingTimer: ReturnType<typeof setTimeout> | undefined;

  function settle(): void {
    if (!pending) return;
    // Fold now, so the more chip's count is current before focus moves.
    layout();
    const items = rowItems();
    const addFilter = part('addFilter');
    if (pending.kind === 'clear') {
      if (items.length) return;
      pending = null;
      addFilter?.focus();
      return;
    }
    const { key, index, fromOverflow } = pending;
    if (items.some((item, i) => keyOf(item, i) === key)) return;
    pending = null;
    if (fromOverflow) {
      const trigger = part('moreTrigger');
      if (trigger && part('more')?.hasAttribute('data-count')) {
        trigger.focus();
        return;
      }
    }
    const candidates = items.filter((item) => !item.hasAttribute('data-overflow'));
    const next = candidates[Math.min(index, candidates.length - 1)];
    const target = next?.querySelector<HTMLElement>(CHIP_TRIGGER) ?? addFilter;
    target?.focus();
  }

  function expect(next: Pending): void {
    pending = next;
    clearTimeout(pendingTimer);
    // A removal the page refused leaves the chip; stop waiting for it.
    pendingTimer = setTimeout(() => (pending = null), 3000);
  }

  function onClick(event: Event): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest(`[data-scope="${GLOBAL_BAR_SCOPE}"][data-part="copyLink"]`)) {
      event.preventDefault();
      void copyLink();
      return;
    }
    if (target.closest(`[data-scope="${GLOBAL_BAR_SCOPE}"][data-part="moreTrigger"]`)) {
      // A teleported Popover may only now hold its content: find and mark it.
      schedule();
      return;
    }
    if (target.closest(`[data-scope="${GLOBAL_BAR_SCOPE}"][data-part="clearAll"]`)) {
      expect({ kind: 'clear' });
      return;
    }
    if (!target.closest(CHIP_CLEAR)) return;
    const item = target.closest<HTMLElement>(
      `[data-scope="${GLOBAL_BAR_SCOPE}"]:is([data-part="filter"], [data-part="overflowItem"])`,
    );
    if (!item) return;
    const fromOverflow = item.dataset.part === 'overflowItem';
    const siblings = fromOverflow ? overflowItems() : rowItems();
    const index = siblings.indexOf(item);
    const key = keyOf(item, index);
    const rowIndex = rowItems().findIndex((row, i) => keyOf(row, i) === key);
    expect({ kind: 'remove', key, index: rowIndex < 0 ? index : rowIndex, fromOverflow });
  }

  /* Copy link */

  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  let restLabel: string | null = null;

  function announce(message: string, politeness: GlobalBarPoliteness = 'polite'): void {
    if (!message) return;
    root.dispatchEvent(
      new CustomEvent('announce', {
        bubbles: true,
        composed: true,
        detail: { message, politeness },
      }),
    );
  }

  function openLinkPanel(url: string): void {
    const panel = part('linkPanel');
    const button = part('copyLink');
    if (!panel) return;
    panel.setAttribute('data-state', 'open');
    panel.hidden = false;
    button?.setAttribute('aria-expanded', 'true');
    const input = part('linkInput', panel) as HTMLInputElement | null;
    if (input) {
      input.value = url;
      input.focus();
      input.select();
    }
  }

  function closeLinkPanel({ focus = true } = {}): void {
    const panel = part('linkPanel');
    if (!panel || panel.getAttribute('data-state') !== 'open') return;
    panel.setAttribute('data-state', 'closed');
    panel.hidden = true;
    const button = part('copyLink');
    button?.setAttribute('aria-expanded', 'false');
    if (focus) button?.focus();
  }

  function linkCopy(url: string, copied: boolean): void {
    root.dispatchEvent(
      new CustomEvent('link-copy', { bubbles: true, composed: true, detail: { url, copied } }),
    );
  }

  async function copyLink(): Promise<boolean> {
    const url = options.url?.() ?? view?.location.href ?? '';
    const clipboard =
      options.clipboard === undefined ? (view?.navigator.clipboard ?? null) : options.clipboard;
    try {
      if (!clipboard) throw new Error('no clipboard');
      await clipboard.writeText(url);
    } catch {
      openLinkPanel(url);
      linkCopy(url, false);
      return false;
    }
    const strings = text();
    const button = part('copyLink');
    const label = button ? part('copyLabel', button) : null;
    if (button) {
      if (label && restLabel === null) restLabel = label.textContent;
      if (label) label.textContent = strings.copied;
      button.setAttribute('data-copied', '');
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => {
        button.removeAttribute('data-copied');
        if (label && restLabel !== null) label.textContent = restLabel;
        restLabel = null;
      }, copiedFor);
    }
    announce(strings.copiedAnnouncement);
    linkCopy(url, true);
    return true;
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    const panel = part('linkPanel');
    if (panel?.getAttribute('data-state') === 'open' && panel.contains(event.target as Node)) {
      event.preventDefault();
      closeLinkPanel();
    }
  }

  function onPointerDown(event: Event): void {
    const panel = part('linkPanel');
    if (panel?.getAttribute('data-state') !== 'open') return;
    const target = event.target as Node;
    if (panel.contains(target) || part('copyLink')?.contains(target)) return;
    closeLinkPanel({ focus: false });
  }

  /* New chips */

  const addedTimers = new Map<string, ReturnType<typeof setTimeout>>();

  function markAdded(key: string, { focus = true } = {}): void {
    // Fold now: a chip added to a full row folds, and focus goes to the more chip instead.
    layout();
    settle();
    const items = rowItems();
    const item = items.find((el, i) => keyOf(el, i) === key);
    if (!item) return;
    item.setAttribute('data-added', '');
    clearTimeout(addedTimers.get(key));
    addedTimers.set(
      key,
      setTimeout(() => {
        addedTimers.delete(key);
        rowItems()
          .find((el, i) => keyOf(el, i) === key)
          ?.removeAttribute('data-added');
      }, addedFor),
    );
    if (!focus) return;
    const target = item.hasAttribute('data-overflow')
      ? part('moreTrigger')
      : item.querySelector<HTMLElement>(CHIP_TRIGGER);
    target?.focus();
  }

  /* The mode strip, announced when it appears or changes */

  let modeText: string | null = null;

  function watchMode(): void {
    const strip = part('mode');
    const text = strip
      ? ((part('modeText', strip) ?? strip).textContent?.replace(/\s+/g, ' ').trim() ?? '')
      : '';
    // The strip a page loads with isn't news; only a change is announced.
    if (modeText !== null && text && text !== modeText) announce(text);
    modeText = text;
  }

  /* Wiring */

  const doc = root.ownerDocument;
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKeydown);
  doc.addEventListener('pointerdown', onPointerDown, true);

  const observed = { childList: true, subtree: true, characterData: true };
  mutations = new MutationObserver(() => {
    schedule();
    settle();
  });
  mutations.observe(root, observed);

  /** Follows the more chip's Popover content when it's teleported: listens, observes and marks it there. */
  function bindPortal(): void {
    const next = portalContent();
    if (next === portal) return;
    portal?.removeEventListener('click', onClick);
    portal = next;
    if (!mutations) return;
    mutations.disconnect();
    mutations.observe(root, observed);
    if (portal) {
      portal.addEventListener('click', onClick);
      mutations.observe(portal, observed);
    }
  }

  const ResizeObserverCtor = view?.ResizeObserver;
  const resizes = ResizeObserverCtor ? new ResizeObserverCtor(() => schedule()) : null;
  resizes?.observe(root);

  const linkPanel = part('linkPanel');
  if (linkPanel) linkPanel.hidden = linkPanel.getAttribute('data-state') !== 'open';
  layout();

  return {
    // layout() drops pending mutation records, so a removal they carried settles here instead.
    update: () => {
      layout();
      settle();
    },
    copyLink,
    closeLinkPanel,
    markAdded,
    announce,
    destroy() {
      destroyed = true;
      if (frame) view?.cancelAnimationFrame?.(frame);
      root.removeEventListener('click', onClick);
      portal?.removeEventListener('click', onClick);
      portal = null;
      root.removeEventListener('keydown', onKeydown);
      doc.removeEventListener('pointerdown', onPointerDown, true);
      mutations?.disconnect();
      resizes?.disconnect();
      clearTimeout(copiedTimer);
      clearTimeout(pendingTimer);
      for (const timer of addedTimers.values()) clearTimeout(timer);
    },
  };
}
