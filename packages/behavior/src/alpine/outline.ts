/**
 * The `apuiOutline` Alpine component (#155).
 *
 * With `items`, the server renders the nested list and the component only
 * follows the scroll: it marks the link to the section being read with
 * `aria-current="location"` and turns clicks into jumps (smooth unless the
 * reader asked for reduced motion; focus moves to the heading). With
 * `target`, a selector for the container holding the document (such as a
 * Markdown preview), it builds the list from that container's headings in
 * the browser, gives headings without an id one from their text, and builds
 * it again when the content changes. The selector is looked up again when
 * the page changes, so a container that appears later (`@if`) or that a
 * morph replaces is followed. The server then renders the content
 * part empty, with `wire:ignore`, and the root `hidden` until there is
 * something to list.
 *
 *   <nav class="apui-outline" data-scope="outline" data-part="root" data-layout="collapsible"
 *     data-state="closed" aria-labelledby="toc-title"
 *     x-data="apuiOutline({ target: '#article', offset: 64 })"
 *     x-bind:data-state="open ? 'open' : 'closed'" x-bind:hidden="empty">
 *     <button type="button" data-scope="outline" data-part="trigger" aria-controls="toc-content"
 *       x-bind:aria-expanded="open" x-on:click="toggle()">
 *       <span id="toc-title" data-scope="outline" data-part="title">On this page</span>
 *       <span data-scope="outline" data-part="icon">…chevron-down…</span>
 *     </button>
 *     <div id="toc-content" data-scope="outline" data-part="content" wire:ignore
 *       x-bind:hidden="!open" x-on:click="click($event)"></div>
 *   </nav>
 *
 * A panel layout has a plain title (`<p data-part="title">`) and no trigger,
 * and its content is never hidden. Server-rendered links bind
 * `x-bind:aria-current="isCurrent($el) ? 'location' : null"`, so a morph
 * keeps the mark. Pass the link, never its id written into the expression:
 * ids can come from content people write, and Alpine evaluates the
 * attribute after the browser decodes Blade's escaping. Likewise, write the
 * options with `@js(...)`, not by joining strings. Opening or closing from
 * the trigger, or closing after a jump, dispatches `open-change` with
 * `{ open }`.
 */
import {
  createOutlineSpy,
  OUTLINE_SCOPE,
  outlineFromHeadings,
  outlineHandlesClick,
  outlineJump,
  outlineLayout,
  outlineLinkTarget,
  outlineListElement,
  outlineMarkCurrent,
  outlineSame,
  outlineTree,
  watchOutlineTarget,
  type OutlineItem,
  type OutlineLayout,
  type OutlineSpy,
} from '../widgets/outline';

/** Options for `apuiOutline`. */
export interface OutlineAlpineOptions {
  /** A selector for the container whose headings to list; leave it out when the server renders the list. */
  target?: string;
  /** The shallowest heading level listed. @defaultValue 2 */
  minLevel?: number;
  /** The deepest heading level listed. @defaultValue 3 */
  maxLevel?: number;
  /** Space kept above a heading, in px: the reading line, and where a jump lands. @defaultValue 0 */
  offset?: number;
  /** Put before every id given to a target's headings, such as `user-content-`. @defaultValue '' */
  idPrefix?: string;
}

interface AlpineMagics {
  $root: HTMLElement;
}

interface OutlineData {
  open: boolean;
  current: string | null;
  empty: boolean;
}

const LINK = `[data-scope="${OUTLINE_SCOPE}"][data-part="link"]`;
const CONTENT = `[data-scope="${OUTLINE_SCOPE}"][data-part="content"]`;

/** The container a selector names, or null for a missing or invalid one. */
function find(doc: Document, selector: string | undefined): Element | null {
  if (!selector) return null;
  try {
    return doc.querySelector(selector);
  } catch {
    return null;
  }
}

/** The `apuiOutline` component: `open`, `current` and `empty` for the view to bind. */
export function outlineComponent(options: OutlineAlpineOptions = {}) {
  let spy: OutlineSpy | undefined;
  let unwatch: (() => void) | undefined;
  let frame: number | undefined;
  let root: HTMLElement | undefined;
  let layout: OutlineLayout = 'panel';
  const announceOpen = (open: boolean) =>
    root?.dispatchEvent(new CustomEvent('open-change', { detail: { open }, bubbles: true }));

  return {
    /** Whether a collapsible outline shows its list; a panel always does. */
    open: true,
    /** The id of the section being read. */
    current: null as string | null,
    /** True while there's nothing to list, so the view can hide the root. */
    empty: false,

    init(this: OutlineData & Partial<AlpineMagics>) {
      root = this.$root;
      if (!root) return;
      const doc = root.ownerDocument;
      const view = doc.defaultView;
      layout = outlineLayout(root.getAttribute('data-layout'));
      this.open = layout === 'panel' || root.getAttribute('data-state') === 'open';
      const content = root.querySelector<HTMLElement>(CONTENT) ?? root;
      let container = find(doc, options.target);
      let built: OutlineItem[] = [];
      let ids: string[] = [];

      const collect = () => {
        if (container) {
          const items = outlineFromHeadings(container, options);
          if (!outlineSame(items, built)) {
            built = items;
            content.replaceChildren(outlineListElement(outlineTree(items), doc, this.current));
          }
          ids = items.map((item) => item.id);
        } else if (options.target === undefined) {
          ids = Array.from(root!.querySelectorAll(LINK))
            .map(outlineLinkTarget)
            .filter((id): id is string => id !== null);
        } else {
          ids = [];
        }
        this.empty = ids.length === 0;
      };

      collect();
      spy = createOutlineSpy({
        ids: () => ids,
        offset: options.offset,
        document: doc,
        onChange: (id) => {
          this.current = id;
          if (root) outlineMarkCurrent(root, id);
        },
      });

      const rebuild = () => {
        collect();
        spy?.refresh();
        if (root) outlineMarkCurrent(root, spy?.current ?? null);
      };
      // Once per frame, however many mutations land in it.
      const throttled = (run: () => void) => () => {
        if (frame !== undefined || !view) return;
        frame = view.requestAnimationFrame(() => {
          frame = undefined;
          run();
        });
      };
      if (options.target !== undefined) {
        // The document changed (a Markdown preview re-rendered), a heading
        // was shown, hidden or re-pointed, or an ancestor revealed it.
        let unwatchTarget = container
          ? watchOutlineTarget(container, { onChange: rebuild, ignore: root })
          : undefined;
        // The selector names whichever element matches now: one that appears
        // later (`@if`), or that a morph or `x-if` swapped in.
        const page =
          typeof MutationObserver !== 'undefined' && view
            ? new MutationObserver(
                throttled(() => {
                  const next = find(doc, options.target);
                  if (next === container && (!next || next.isConnected)) return;
                  unwatchTarget?.();
                  container = next;
                  unwatchTarget = container
                    ? watchOutlineTarget(container, { onChange: rebuild, ignore: root })
                    : undefined;
                  rebuild();
                }),
              )
            : null;
        page?.observe(doc.body ?? doc.documentElement, { childList: true, subtree: true });
        unwatch = () => {
          page?.disconnect();
          unwatchTarget?.();
          unwatchTarget = undefined;
          if (frame !== undefined) view?.cancelAnimationFrame(frame);
          frame = undefined;
        };
        return;
      }
      if (typeof MutationObserver === 'undefined' || !view) return;
      // With server-rendered items, a morph replaced the list: follow it.
      const observer = new MutationObserver(throttled(rebuild));
      observer.observe(content, { childList: true, subtree: true });
      unwatch = () => {
        observer.disconnect();
        if (frame !== undefined) view.cancelAnimationFrame(frame);
        frame = undefined;
      };
    },

    destroy() {
      unwatch?.();
      unwatch = undefined;
      spy?.destroy();
      spy = undefined;
    },

    /** Shows or hides a collapsible outline's list, and dispatches `open-change`. */
    toggle(this: OutlineData) {
      if (layout !== 'collapsible') return;
      this.open = !this.open;
      announceOpen(this.open);
    },

    /** Whether a link (or an id) points at the section being read. */
    isCurrent(this: OutlineData, link: Element | string | null): boolean {
      const id = typeof link === 'string' ? link : outlineLinkTarget(link);
      return id !== null && this.current === id;
    },

    /**
     * Jumps to a section: scrolls (instantly under reduced motion), records
     * it in the URL, moves focus to the heading and marks it current. A
     * collapsible outline closes. Returns false when there's no such heading.
     */
    jump(this: OutlineData, id: string): boolean {
      if (!root || !outlineJump(id, { offset: options.offset, document: root.ownerDocument })) {
        return false;
      }
      spy?.hold(id);
      if (layout === 'collapsible' && this.open) {
        this.open = false;
        announceOpen(false);
      }
      return true;
    },

    /** The content's click handler: a plain click on a link jumps; modified clicks keep the browser's meaning. */
    click(this: OutlineData & { jump(id: string): boolean }, event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.(LINK);
      if (!link || !root?.contains(link) || !outlineHandlesClick(event)) return;
      const id = outlineLinkTarget(link);
      if (id !== null && this.jump(id)) event.preventDefault();
    },
  };
}
