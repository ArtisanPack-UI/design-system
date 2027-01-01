/**
 * `useOutline` for the React adapter (#155), on the same rules as the Alpine
 * component: the tree from `items`, or from the headings of `target` after
 * mount (built again when its content changes); the section being read as
 * the reader scrolls; and jumps that respect reduced motion and move focus.
 *
 *   const outline = useOutline({ target: articleRef });
 *   <nav className="apui-outline" aria-labelledby="toc-title">…
 *     <a data-scope="outline" data-part="link" href={`#${node.id}`}
 *       aria-current={outline.isCurrent(node.id) ? 'location' : undefined}
 *       onClick={(event) => outline.click(event, node.id)}>{node.label}</a>
 *   </nav>
 *
 * With `items` the server renders the list; with `target` it renders after
 * mount, since the headings are only in the browser's DOM.
 *
 * A `collapsible` layout keeps `open` (controlled, or from `defaultOpen`):
 * bind the trigger to `toggle()` and `aria-expanded={outline.open}`. A
 * successful jump closes it, and both call `onOpenChange`, as Alpine
 * dispatches `open-change`. A `panel` is always open.
 */
import {
  type MouseEvent,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  createOutlineSpy,
  outlineFromHeadings,
  outlineHandlesClick,
  outlineIds,
  outlineItems,
  outlineJump,
  outlineLayout,
  outlineLevels,
  outlineSame,
  outlineTree,
  watchOutlineTarget,
  type OutlineItem,
  type OutlineLayout,
  type OutlineNode,
  type OutlineSpy,
} from '../widgets/outline';

/** The container whose headings to list. */
export type OutlineTarget = RefObject<Element | null> | Element | string | null;

/** Options for `useOutline`: the component's props. */
export interface UseOutlineOptions {
  /** The entries as data: `{ id, label, level }`. Wins over `target`. */
  items?: readonly { id: string; label: string; level?: number }[];
  /** The container whose headings to list: a ref, an element or a selector. */
  target?: OutlineTarget;
  /** The shallowest heading level listed. @defaultValue 2 */
  minLevel?: number;
  /** The deepest heading level listed. @defaultValue 3 */
  maxLevel?: number;
  /** Space kept above a heading, in px: the reading line, and where a jump lands. @defaultValue 0 */
  offset?: number;
  /** Put before every id given to a target's headings, such as `user-content-`. @defaultValue '' */
  idPrefix?: string;
  /** panel: always open. collapsible: `open` shows and hides the list; a jump closes it. @defaultValue 'panel' */
  layout?: OutlineLayout;
  /** Whether a collapsible outline shows its list, controlled. Pair with `onOpenChange`. */
  open?: boolean;
  /** Whether a collapsible outline starts open when `open` isn't controlled. @defaultValue false */
  defaultOpen?: boolean;
  /** Called when `toggle()` or a jump opens or closes a collapsible outline; setting `open` doesn't call it. */
  onOpenChange?: (open: boolean) => void;
}

/** What `useOutline` returns. */
export interface UseOutlineResult {
  /** The entries, nested by level. */
  tree: OutlineNode[];
  /** The id of the section being read. */
  current: string | null;
  /** The layout, normalized. */
  layout: OutlineLayout;
  /** Whether the list shows: always for a panel. */
  open: boolean;
  /** Shows or hides a collapsible outline's list. */
  toggle(): void;
  /** Whether `id` is the section being read. */
  isCurrent(id: string): boolean;
  /** Jumps to a section; false when there's no such heading. A collapsible outline closes. */
  jump(id: string): boolean;
  /** A link's click handler: a plain click jumps, modified clicks keep the browser's meaning. */
  click(event: MouseEvent<Element>, id: string): void;
}

function resolve(target: OutlineTarget | undefined): Element | null {
  if (!target) return null;
  if (typeof target === 'string') {
    try {
      return document.querySelector(target);
    } catch {
      return null;
    }
  }
  return 'current' in target ? target.current : target;
}

/** The tree, the current section and jumps for an Outline. The spy stops on unmount. */
export function useOutline(options: UseOutlineOptions = {}): UseOutlineResult {
  const [min, max] = outlineLevels(options);
  const { items, target, offset, idPrefix } = options;
  const passed = useMemo(
    () => (items === undefined ? null : outlineItems(items, { minLevel: min, maxLevel: max })),
    [items, min, max],
  );
  const [found, setFound] = useState<OutlineItem[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [container, setContainer] = useState<Element | null>(null);
  const spy = useRef<OutlineSpy | null>(null);
  const offsetRef = useRef(offset);
  const layout = outlineLayout(options.layout);
  const [ownOpen, setOwnOpen] = useState(options.defaultOpen ?? false);
  const open = layout === 'panel' || (options.open ?? ownOpen);
  const latest = useRef({ layout, open, options });
  latest.current = { layout, open, options };
  const setOpen = useCallback((next: boolean) => {
    const { layout: now, open: was, options: current } = latest.current;
    if (now !== 'collapsible' || next === was) return;
    if (current.open === undefined) {
      setOwnOpen(next);
      latest.current = { ...latest.current, open: next };
    }
    current.onOpenChange?.(next);
  }, []);

  // A ref keeps its identity when React swaps the element it points at, so
  // the element is read again after every commit.
  const usesTarget = passed === null;
  useEffect(() => {
    const next = usesTarget ? resolve(target) : null;
    setContainer((previous) => (previous === next ? previous : next));
  });

  // From the target's headings, after mount and whenever its content changes.
  useEffect(() => {
    if (!container) {
      setFound((previous) => (previous.length === 0 ? previous : []));
      return undefined;
    }
    const collect = () => {
      const next = outlineFromHeadings(container, { minLevel: min, maxLevel: max, idPrefix });
      setFound((previous) => (outlineSame(previous, next) ? previous : next));
      // The same ids can be new elements (a re-render, a new target): measure those.
      spy.current?.refresh();
    };
    collect();
    return watchOutlineTarget(container, { onChange: collect });
  }, [container, min, max, idPrefix]);

  const tree = useMemo(() => outlineTree(passed ?? found), [passed, found]);
  const ids = useMemo(() => outlineIds(tree), [tree]);
  const idsKey = ids.join('\n');
  const idsRef = useRef(ids);

  useEffect(() => {
    if (spy.current) return undefined;
    spy.current = createOutlineSpy({
      ids: () => idsRef.current,
      get offset() {
        return offsetRef.current;
      },
      onChange: setCurrent,
    });
    return () => {
      spy.current?.destroy();
      spy.current = null;
    };
  }, []);

  // The spy and jumps read these refs, so they change only once a render commits.
  useEffect(() => {
    offsetRef.current = offset;
    idsRef.current = ids;
    spy.current?.refresh();
    // ids follows idsKey: a new array with the same ids needs no refresh.
  }, [idsKey, offset]);

  const jump = useCallback(
    (id: string) => {
      if (!outlineJump(id, { offset: offsetRef.current })) return false;
      spy.current?.hold(id);
      setOpen(false);
      return true;
    },
    [setOpen],
  );

  const click = useCallback(
    (event: MouseEvent<Element>, id: string) => {
      if (outlineHandlesClick(event.nativeEvent) && jump(id)) event.preventDefault();
    },
    [jump],
  );

  return {
    tree,
    current,
    layout,
    open,
    toggle: () => setOpen(!latest.current.open),
    isCurrent: (id: string) => current === id,
    jump,
    click,
  };
}
