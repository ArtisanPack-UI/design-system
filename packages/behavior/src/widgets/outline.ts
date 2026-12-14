/**
 * Outline (#155): the "On this page" list for a long document. It's built
 * from the headings of a container (or a list passed in), nested by level,
 * and marks the section being read with `aria-current="location"`.
 *
 * Framework-free, so the Alpine component and the React and Vue hooks share
 * one set of rules:
 *
 * - {@link outlineFromHeadings} reads `h1` to `h6` from a container between
 *   `minLevel` and `maxLevel`, gives a heading without an id one made from
 *   its text ({@link outlineSlug}, unique in the document), and skips
 *   headings that are hidden, inside an Outline or marked
 *   `data-outline-ignore`. `data-outline-label` replaces a heading's text.
 * - {@link outlineTree} nests a flat list by level; a skipped level (an h4
 *   under an h2) nests under the nearest shallower heading.
 * - {@link createOutlineSpy} follows the scrolling element the headings
 *   live in (the window, or a scrolling pane such as Markdown's split
 *   preview) and reports the current section: the last heading whose top
 *   has passed the reading line (`offset` px below the top), or the last one
 *   in view once the end is reached.
 * - {@link outlineJump} scrolls to a heading (instantly under reduced
 *   motion), puts its id in the URL and moves focus to it, so the next Tab
 *   continues from there.
 */

/** The `data-scope` every Outline part carries. */
export const OUTLINE_SCOPE = 'outline';

/** The default user-facing strings. Livewire translates the same English with `__()`. */
export const OUTLINE_LABELS = {
  /** The visible title, which also names the navigation landmark. */
  title: 'On this page',
} as const;

/** Replacement strings for {@link OUTLINE_LABELS}. */
export type OutlineLabels = Partial<Record<keyof typeof OUTLINE_LABELS, string>>;

/** The layouts: a side panel, or a panel that collapses behind its title for narrow widths. */
export type OutlineLayout = 'panel' | 'collapsible';

/** Every layout. */
export const OUTLINE_LAYOUTS: readonly OutlineLayout[] = ['panel', 'collapsible'];

/** The shallowest heading level listed by default: the h1 is the page's title. */
export const OUTLINE_MIN_LEVEL = 2;

/** The deepest heading level listed by default. */
export const OUTLINE_MAX_LEVEL = 3;

/**
 * How far below the reading line a heading may sit and still count as
 * reached, in px, so a heading a jump has just scrolled to (rounded to a
 * device pixel) is current.
 */
export const OUTLINE_SLACK = 8;

/** How long scrolling must be still before a jump stops holding its section, in ms. */
export const OUTLINE_SETTLE = 150;

/** One entry: the heading's id, its text and its level (1 to 6). */
export interface OutlineItem {
  id: string;
  label: string;
  level: number;
}

/** An entry with the entries nested under it. */
export interface OutlineNode extends OutlineItem {
  children: OutlineNode[];
}

/** Which heading levels to list. */
export interface OutlineLevelOptions {
  /** @defaultValue 2 */
  minLevel?: number;
  /** @defaultValue 3 */
  maxLevel?: number;
}

/** Options for {@link outlineFromHeadings}. */
export interface OutlineHeadingOptions extends OutlineLevelOptions {
  /**
   * Put before every id Outline gives a heading (`user-content-` makes
   * "Config" `user-content-config`), so ids made from text people write
   * can't take an id the app uses or shadow a global such as `window.config`.
   * Ids a heading already has are kept as they are. @defaultValue ''
   */
  idPrefix?: string;
}

/** The layout, `panel` for an unknown one. */
export function outlineLayout(value: unknown): OutlineLayout {
  return OUTLINE_LAYOUTS.includes(value as OutlineLayout) ? (value as OutlineLayout) : 'panel';
}

const level = (value: unknown, fallback: number): number => {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number)
    ? Math.min(6, Math.max(1, Math.round(number)))
    : fallback;
};

/**
 * The levels to list, each clamped to 1–6; when `maxLevel` is shallower than
 * `minLevel`, only `minLevel` is listed.
 */
export function outlineLevels(options: OutlineLevelOptions = {}): [number, number] {
  const min = level(options.minLevel, OUTLINE_MIN_LEVEL);
  return [min, Math.max(min, level(options.maxLevel, OUTLINE_MAX_LEVEL))];
}

/**
 * An id made from a heading's text: lowercase letters (with their marks) and digits in any
 * script, joined by hyphens, with accents dropped from Latin, Greek and
 * Cyrillic letters ("Café au lait" is "cafe-au-lait", "Über uns" is
 * "uber-uns"); other scripts keep theirs ("日本語 ガイド" is "日本語-ガイド").
 * `section` when nothing is left.
 */
export function outlineSlug(text: string): string {
  const slug = text
    .normalize('NFKD')
    // Accents go from Latin, Greek and Cyrillic letters only: other scripts
    // need their marks (ガ is カ plus a mark), so they're composed back.
    .replace(/([\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}])\p{M}+/gu, '$1')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return slug === '' ? 'section' : slug;
}

const text = (value: string | null | undefined): string =>
  (value ?? '').replace(/\s+/g, ' ').trim();

/**
 * A list passed in, made safe: entries need an id and a label, levels are
 * clamped to 1–6 (a missing one is `minLevel`), entries outside the levels
 * are dropped, and so is a repeated id after its first entry.
 */
export function outlineItems(items: unknown, options: OutlineLevelOptions = {}): OutlineItem[] {
  if (!Array.isArray(items)) return [];
  const [min, max] = outlineLevels(options);
  const seen = new Set<string>();
  const result: OutlineItem[] = [];
  for (const entry of items) {
    if (entry === null || typeof entry !== 'object') continue;
    const { id: rawId, label: rawLabel, level: rawLevel } = entry as Record<string, unknown>;
    const id = typeof rawId === 'string' ? rawId.trim().replace(/^#/, '') : '';
    const label = typeof rawLabel === 'string' ? text(rawLabel) : '';
    const depth = level(rawLevel, min);
    if (id === '' || label === '' || seen.has(id) || depth < min || depth > max) continue;
    seen.add(id);
    result.push({ id, label, level: depth });
  }
  return result;
}

/** Nests a flat list by level. A skipped level nests under the nearest shallower entry. */
export function outlineTree(items: readonly OutlineItem[]): OutlineNode[] {
  const roots: OutlineNode[] = [];
  const stack: OutlineNode[] = [];
  for (const item of items) {
    const node: OutlineNode = { id: item.id, label: item.label, level: item.level, children: [] };
    while (stack.length > 0 && stack[stack.length - 1]!.level >= node.level) stack.pop();
    (stack.length > 0 ? stack[stack.length - 1]!.children : roots).push(node);
    stack.push(node);
  }
  return roots;
}

/** Every id in a tree, in reading order. */
export function outlineIds(nodes: readonly OutlineNode[]): string[] {
  const ids: string[] = [];
  const walk = (list: readonly OutlineNode[]) => {
    for (const node of list) {
      ids.push(node.id);
      walk(node.children);
    }
  };
  walk(nodes);
  return ids;
}

/** Whether two lists hold the same entries, so a rebuild can be skipped. */
export function outlineSame(a: readonly OutlineItem[], b: readonly OutlineItem[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (item, index) =>
        item.id === b[index]!.id &&
        item.label === b[index]!.label &&
        item.level === b[index]!.level,
    )
  );
}

/** The headings of a container an Outline lists, in document order. */
export function outlineHeadings(
  container: ParentNode,
  options: OutlineLevelOptions = {},
): HTMLElement[] {
  const [min, max] = outlineLevels(options);
  const selector = Array.from({ length: max - min + 1 }, (_, index) => `h${min + index}`).join(',');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (heading) =>
      !heading.closest('[data-outline-ignore], [hidden], .apui-outline') &&
      outlineVisible(heading) &&
      text(heading.getAttribute('data-outline-label') ?? heading.textContent) !== '',
  );
}

/**
 * Whether a heading is shown: not inside `display: none` (a closed
 * `<details>`, an inactive tab panel, `x-show`) and not `visibility:
 * hidden`, where the browser can tell.
 */
export function outlineVisible(heading: Element): boolean {
  const check = (
    heading as Element & {
      checkVisibility?: (options?: { visibilityProperty?: boolean }) => boolean;
    }
  ).checkVisibility;
  return typeof check === 'function' ? check.call(heading, { visibilityProperty: true }) : true;
}

/**
 * Which attribute changes can show, hide, drop or re-point a heading, so the
 * adapters rebuild the list when one changes. `id` is among them for ids the
 * page changes; the ids Outline gives stay put, so the rebuild they cause
 * finds nothing new. `tabindex` and `style` writes from a jump only cause a
 * rebuild that finds nothing new.
 */
export const OUTLINE_WATCHED_ATTRIBUTES: readonly string[] = [
  'id',
  'hidden',
  'style',
  'class',
  'open',
  'data-outline-ignore',
  'data-outline-label',
];

/** Options for {@link watchOutlineTarget}. */
export interface OutlineWatchOptions {
  /** Called at most once a frame after a change that can change the list. */
  onChange: () => void;
  /** Changes inside this element (the Outline itself, when it sits in the target) are ignored. */
  ignore?: Node | null;
}

/**
 * Watches a target for changes that can change its outline: its content
 * (a Markdown preview re-rendering), its headings' ids and visibility, and
 * the visibility of its ancestors, so a target inside a closed tab or
 * `<details>` is listed once it's revealed. Returns a function that stops.
 */
export function watchOutlineTarget(container: Element, options: OutlineWatchOptions): () => void {
  const view = container.ownerDocument.defaultView;
  if (typeof MutationObserver === 'undefined' || !view) return () => undefined;
  let frame: number | undefined;
  const attributeFilter = [...OUTLINE_WATCHED_ATTRIBUTES];
  const observer = new MutationObserver((records) => {
    const ignore = options.ignore;
    if (ignore && records.every((record) => ignore.contains(record.target))) return;
    if (frame !== undefined) return;
    frame = view.requestAnimationFrame(() => {
      frame = undefined;
      options.onChange();
    });
  });
  observer.observe(container, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter,
  });
  for (let node = container.parentElement; node; node = node.parentElement) {
    observer.observe(node, { attributes: true, attributeFilter });
  }
  return () => {
    observer.disconnect();
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    frame = undefined;
  };
}

/**
 * The entries for a container's headings. A heading without an id gets one
 * from its text, unique in the document (`setup`, `setup-2`…); one that has
 * an id keeps it, so links into the page keep working.
 */
export function outlineFromHeadings(
  container: ParentNode,
  options: OutlineHeadingOptions = {},
): OutlineItem[] {
  const prefix = typeof options.idPrefix === 'string' ? options.idPrefix : '';
  // Content can repeat an id it already has; only its first heading is listed.
  const seen = new Set<string>();
  // The next suffix to try per base, so many headings with the same text
  // cost one lookup each instead of one per heading before them.
  const next = new Map<string, number>();
  const items: OutlineItem[] = [];
  for (const heading of outlineHeadings(container, options)) {
    const label = text(heading.getAttribute('data-outline-label') ?? heading.textContent);
    if (heading.id === '') {
      const base = `${prefix}${outlineSlug(label)}`;
      const doc = heading.ownerDocument;
      let n = next.get(base) ?? 1;
      let id = n === 1 ? base : `${base}-${n}`;
      while (doc.getElementById(id) !== null) {
        n += 1;
        id = `${base}-${n}`;
      }
      next.set(base, n + 1);
      heading.id = id;
    }
    if (seen.has(heading.id)) continue;
    seen.add(heading.id);
    items.push({ id: heading.id, label, level: Number(heading.tagName.slice(1)) });
  }
  return items;
}

/** Where the reader is in a scrolling element, for {@link outlineCurrent}. */
export interface OutlineView {
  /** The reading line: px below the scroller's top a heading must pass to be current. */
  line: number;
  /**
   * The scroller's visible height when it's scrolled to the end, so the last
   * heading in view is current even if it can never reach the line; omitted
   * otherwise.
   */
  end?: number;
}

/**
 * The index of the current section, from each heading's top relative to the
 * scroller's top (in reading order): the last heading at or above the line,
 * or, at the end, the last one in view. -1 before the first heading.
 */
export function outlineCurrent(tops: readonly number[], view: OutlineView): number {
  let current = -1;
  tops.forEach((top, index) => {
    if (top <= view.line + OUTLINE_SLACK) current = index;
  });
  if (view.end !== undefined) {
    for (let index = tops.length - 1; index > current; index -= 1) {
      if (tops[index]! < view.end) return index;
    }
  }
  return current;
}

/**
 * What scrolls an element: its nearest ancestor that scrolls (it allows
 * scrolling and has more to show), or the window. An ancestor with only
 * `overflow-x: hidden` computes `overflow-y: auto` too, so the content
 * check keeps it from being taken for the scroller.
 */
export function outlineScrollParent(element: Element): HTMLElement | Window {
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (node === doc.body || node === doc.documentElement) break;
    const overflow = view?.getComputedStyle(node).overflowY ?? '';
    if (/(auto|scroll|overlay)/.test(overflow) && node.scrollHeight > node.clientHeight) {
      return node;
    }
  }
  return view ?? (globalThis as unknown as Window);
}

/** Whether the reader asked for reduced motion. */
export function outlineReducedMotion(view: Window | undefined = globalThis.window): boolean {
  return view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Whether a click on a link should jump in the page: an unmodified primary
 * click that nothing else handled. Ctrl, ⌘, Shift and Alt clicks keep the
 * browser's meaning (new tab, new window, download).
 */
export function outlineHandlesClick(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/** The id a link points at in the page (`#id`), or null. */
export function outlineLinkTarget(link: Element | null): string | null {
  const href = link?.getAttribute('href') ?? '';
  if (!href.startsWith('#') || href.length < 2) return null;
  try {
    return decodeURIComponent(href.slice(1));
  } catch {
    return href.slice(1);
  }
}

/** Whether an element is a heading: `h1` to `h6`, or `role="heading"`. */
export function outlineIsHeading(element: Element): boolean {
  return /^H[1-6]$/.test(element.tagName) || element.getAttribute('role') === 'heading';
}

/** The inline scroll margin a heading had before a jump set one, so it can be put back. */
const margined = new WeakMap<HTMLElement, { value: string; priority: string }>();
const SCROLL_MARGIN = 'scroll-margin-block-start';

/** Options for {@link outlineJump}. */
export interface OutlineJumpOptions {
  /** Space kept above the heading, in px, as for a sticky header. @defaultValue 0 */
  offset?: number;
  /** The document holding the heading. */
  document?: Document;
}

/**
 * Scrolls to a heading, smoothly unless the reader asked for reduced
 * motion, records it in the URL (so Back returns) and moves focus to it
 * without a second scroll. A heading that can't take focus gets
 * `tabindex="-1"`. Returns false when there's no such heading, or the id
 * names something else, so the link keeps the browser's own behavior.
 */
export function outlineJump(id: string, options: OutlineJumpOptions = {}): boolean {
  const doc = options.document ?? globalThis.document;
  const heading = doc?.getElementById(id);
  // Only headings: an id from data mustn't steer focus to a form or a dialog.
  if (!heading || !outlineIsHeading(heading)) return false;
  const view = doc.defaultView ?? undefined;
  const offset = Math.max(0, Number(options.offset) || 0);
  if (offset > 0) {
    if (!margined.has(heading)) {
      margined.set(heading, {
        value: heading.style.getPropertyValue(SCROLL_MARGIN),
        priority: heading.style.getPropertyPriority(SCROLL_MARGIN),
      });
    }
    heading.style.setProperty(SCROLL_MARGIN, `${offset}px`);
  } else {
    // Back to the heading's own scroll margin once there's no offset.
    const original = margined.get(heading);
    if (original) {
      margined.delete(heading);
      if (original.value === '') heading.style.removeProperty(SCROLL_MARGIN);
      else heading.style.setProperty(SCROLL_MARGIN, original.value, original.priority);
    }
  }
  heading.scrollIntoView?.({
    block: 'start',
    behavior: outlineReducedMotion(view) ? 'instant' : 'smooth',
  });
  try {
    if (view && view.location.hash !== `#${encodeURIComponent(id)}`) {
      view.history.pushState(view.history.state, '', `#${encodeURIComponent(id)}`);
    }
  } catch {
    // A sandboxed frame can refuse history; the jump still happened.
  }
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
  return true;
}

/** Options for {@link createOutlineSpy}. */
export interface OutlineSpyOptions {
  /** The ids to follow, in reading order; read again on each `refresh()`. */
  ids: () => readonly string[];
  /**
   * The reading line, in px below the top of the scroller; a heading's own
   * larger scroll-margin-top moves its line down. @defaultValue 0
   */
  offset?: number;
  /** Called with the current id (null before the first section) when it changes. */
  onChange: (id: string | null) => void;
  /** The document holding the headings. */
  document?: Document;
}

/** A running scroll spy. */
export interface OutlineSpy {
  /** The current id. */
  readonly current: string | null;
  /** Finds the headings again (after the content or the list changed) and remeasures. */
  refresh(): void;
  /**
   * Marks a section current now, as after a jump, and keeps it until the
   * scrolling the jump started has settled and the reader scrolls again.
   */
  hold(id: string): void;
  /** Stops listening. */
  destroy(): void;
}

/**
 * Follows the scroll position and reports the section being read. It hears
 * every scroll in the document (capturing), so it follows the window or a
 * pane, whichever the headings turn out to be in, and finds the headings
 * again when the content re-renders them.
 */
export function createOutlineSpy(options: OutlineSpyOptions): OutlineSpy {
  const doc = options.document ?? globalThis.document;
  const view = doc?.defaultView ?? undefined;
  let headings: HTMLElement[] = [];
  let margins: number[] = [];
  let current: string | null = null;
  let frame: number | undefined;
  let held: string | null = null;
  let settled = true;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;

  const report = (id: string | null) => {
    if (id === current) return;
    current = id;
    options.onChange(id);
  };

  /** The headings for the ids, and each one's own scroll-margin-top. */
  const readMargins = () => {
    margins = headings.map(
      (heading) => parseFloat(view?.getComputedStyle(heading).scrollMarginBlockStart ?? '') || 0,
    );
  };

  const resolve = () => {
    headings = options
      .ids()
      .map((id) => doc.getElementById(id))
      .filter((heading): heading is HTMLElement => heading !== null);
    readMargins();
  };

  const measure = () => {
    frame = undefined;
    if (destroyed || held !== null || !view) return;
    // A re-render can replace the headings with new elements under the same ids.
    if (headings.some((heading) => !heading.isConnected)) resolve();
    const offset = Math.max(0, Number(options.offset) || 0);
    const scroller = headings.length > 0 ? outlineScrollParent(headings[0]!) : view;
    const isWindow = scroller === view;
    const element = isWindow ? doc.documentElement : (scroller as HTMLElement);
    const top = isWindow ? 0 : element.getBoundingClientRect().top + element.clientTop;
    const height = isWindow ? view.innerHeight : element.clientHeight;
    const scrollTop = isWindow ? view.scrollY : element.scrollTop;
    const range = element.scrollHeight - height;
    const atEnd = range > 1 && scrollTop > 0 && scrollTop >= range - 2;
    // Headings that aren't rendered have no position, so they're never reached.
    const shown: number[] = [];
    const tops: number[] = [];
    headings.forEach((heading, index) => {
      if (heading.getClientRects().length === 0 || !outlineVisible(heading)) return;
      // A heading's own scroll-margin-top moves its line down, as a jump to it does.
      const below = Math.max(0, margins[index]! - offset);
      shown.push(index);
      tops.push(heading.getBoundingClientRect().top - top - below);
    });
    const index = outlineCurrent(tops, { line: offset, end: atEnd ? height : undefined });
    report(index < 0 ? null : headings[shown[index]!]!.id);
  };

  const schedule = () => {
    if (frame !== undefined || !view) return;
    frame = view.requestAnimationFrame(measure);
  };

  // A media query can change a heading's scroll margin.
  const onResize = () => {
    readMargins();
    schedule();
  };

  const settle = () => {
    clearTimeout(settleTimer);
    settled = false;
    settleTimer = setTimeout(() => {
      settled = true;
    }, OUTLINE_SETTLE);
  };

  const onScroll = () => {
    if (held !== null) {
      // The jump's own scrolling keeps the section held; the reader's next scroll frees it.
      if (!settled) {
        settle();
        return;
      }
      held = null;
    }
    schedule();
  };

  const refresh = () => {
    if (destroyed || !doc) return;
    resolve();
    if (held !== null && !headings.some((heading) => heading.id === held)) held = null;
    if (held === null) measure();
  };

  doc?.addEventListener('scroll', onScroll, { capture: true, passive: true });
  view?.addEventListener('resize', onResize, { passive: true });
  refresh();

  return {
    get current() {
      return current;
    },
    refresh,
    hold(id: string) {
      held = id;
      settle();
      report(id);
    },
    destroy() {
      destroyed = true;
      if (frame !== undefined) view?.cancelAnimationFrame(frame);
      clearTimeout(settleTimer);
      doc?.removeEventListener('scroll', onScroll, { capture: true });
      view?.removeEventListener('resize', onResize);
    },
  };
}

/** The ids of an Outline's parts, from a base id, so labels and controls can point at them. */
export function outlineIdsFor(base: string): { title: string; content: string } {
  return { title: `${base}-title`, content: `${base}-content` };
}

/**
 * The nested list for a tree, as DOM, with the parts and attributes the
 * server renders: `ul` (list), `li` (item, with `data-level`) and `a`
 * (link). Labels are set as text, never parsed as HTML.
 */
export function outlineListElement(
  nodes: readonly OutlineNode[],
  doc: Document,
  current: string | null = null,
): HTMLUListElement {
  const list = doc.createElement('ul');
  list.setAttribute('data-scope', OUTLINE_SCOPE);
  list.setAttribute('data-part', 'list');
  for (const node of nodes) {
    const item = doc.createElement('li');
    item.setAttribute('data-scope', OUTLINE_SCOPE);
    item.setAttribute('data-part', 'item');
    item.setAttribute('data-level', String(node.level));
    const link = doc.createElement('a');
    link.setAttribute('data-scope', OUTLINE_SCOPE);
    link.setAttribute('data-part', 'link');
    link.setAttribute('href', `#${encodeURIComponent(node.id)}`);
    if (node.id === current) link.setAttribute('aria-current', 'location');
    link.textContent = node.label;
    item.append(link);
    if (node.children.length > 0) item.append(outlineListElement(node.children, doc, current));
    list.append(item);
  }
  return list;
}

/** Sets `aria-current="location"` on the link to the current section and removes it from the rest. */
export function outlineMarkCurrent(root: ParentNode, current: string | null): void {
  root
    .querySelectorAll<HTMLAnchorElement>(`[data-scope="${OUTLINE_SCOPE}"][data-part="link"]`)
    .forEach((link) => {
      if (current !== null && outlineLinkTarget(link) === current) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
}
