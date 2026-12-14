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
  OUTLINE_WATCHED_ATTRIBUTES,
  outlineFromHeadings,
  outlineHandlesClick,
  outlineIds,
  outlineItems,
  outlineJump,
  outlineLevels,
  outlineSame,
  outlineTree,
  type OutlineItem,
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
}

/** What `useOutline` returns. */
export interface UseOutlineResult {
  /** The entries, nested by level. */
  tree: OutlineNode[];
  /** The id of the section being read. */
  current: string | null;
  /** Whether `id` is the section being read. */
  isCurrent(id: string): boolean;
  /** Jumps to a section; false when there's no such heading. */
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
  const spy = useRef<OutlineSpy | null>(null);
  const offsetRef = useRef(offset);
  offsetRef.current = offset;

  // From the target's headings, after mount and whenever its content changes.
  const usesTarget = passed === null;
  useEffect(() => {
    if (!usesTarget) return undefined;
    const container = resolve(target);
    if (!container) {
      setFound([]);
      return undefined;
    }
    const collect = () => {
      const next = outlineFromHeadings(container, { minLevel: min, maxLevel: max, idPrefix });
      setFound((previous) => (outlineSame(previous, next) ? previous : next));
    };
    collect();
    if (typeof MutationObserver === 'undefined') return undefined;
    let frame: number | undefined;
    const observer = new MutationObserver(() => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        collect();
        // The same ids can be new elements after a re-render: measure those.
        spy.current?.refresh();
      });
    });
    observer.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...OUTLINE_WATCHED_ATTRIBUTES],
    });
    return () => {
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [usesTarget, target, min, max, idPrefix]);

  const tree = useMemo(() => outlineTree(passed ?? found), [passed, found]);
  const ids = useMemo(() => outlineIds(tree), [tree]);
  const idsKey = ids.join('\n');
  const idsRef = useRef(ids);
  idsRef.current = ids;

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

  useEffect(() => {
    spy.current?.refresh();
  }, [idsKey, offset]);

  const jump = useCallback((id: string) => {
    if (!outlineJump(id, { offset: offsetRef.current })) return false;
    spy.current?.hold(id);
    return true;
  }, []);

  const click = useCallback(
    (event: MouseEvent<Element>, id: string) => {
      if (outlineHandlesClick(event.nativeEvent) && jump(id)) event.preventDefault();
    },
    [jump],
  );

  return {
    tree,
    current,
    isCurrent: (id: string) => current === id,
    jump,
    click,
  };
}
