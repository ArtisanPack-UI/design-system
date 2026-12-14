/**
 * `useOutline` for the Vue adapter (#155), on the same rules as the Alpine
 * component: the tree from `items`, or from the headings of `target` after
 * mount (built again when its content changes); the section being read as
 * the reader scrolls; and jumps that respect reduced motion and move focus.
 * Options are an object, a ref or a getter, so they can follow props and
 * template refs.
 *
 *   const article = useTemplateRef<HTMLElement>('article');
 *   const outline = useOutline(() => ({ target: article.value }));
 *   <a data-scope="outline" data-part="link" :href="`#${node.id}`"
 *     :aria-current="outline.isCurrent(node.id) ? 'location' : undefined"
 *     @click="outline.click($event, node.id)">{{ node.label }}</a>
 *
 * With `items` the server renders the list; with `target` it renders after
 * mount, since the headings are only in the browser's DOM.
 */
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  ref,
  type Ref,
  shallowRef,
  toValue,
  watch,
} from 'vue';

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

/** Options for `useOutline`: the component's props. */
export interface UseOutlineOptions {
  /** The entries as data: `{ id, label, level }`. Wins over `target`. */
  items?: readonly { id: string; label: string; level?: number }[];
  /** The container whose headings to list: an element or a selector. */
  target?: Element | string | null;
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
  tree: ComputedRef<OutlineNode[]>;
  /** The id of the section being read. */
  current: Ref<string | null>;
  /** Whether `id` is the section being read. */
  isCurrent(id: string): boolean;
  /** Jumps to a section; false when there's no such heading. */
  jump(id: string): boolean;
  /** A link's click handler: a plain click jumps, modified clicks keep the browser's meaning. */
  click(event: MouseEvent, id: string): void;
}

function resolve(target: Element | string | null | undefined): Element | null {
  if (!target) return null;
  if (typeof target !== 'string') return target;
  try {
    return document.querySelector(target);
  } catch {
    return null;
  }
}

/** The tree, the current section and jumps for an Outline. The spy stops on unmount. */
export function useOutline(options: MaybeRefOrGetter<UseOutlineOptions> = {}): UseOutlineResult {
  const levels = computed(() => {
    const [minLevel, maxLevel] = outlineLevels(toValue(options));
    return { minLevel, maxLevel };
  });
  const passed = computed(() => {
    const { items } = toValue(options);
    return items === undefined ? null : outlineItems(items, levels.value);
  });
  const found = shallowRef<OutlineItem[]>([]);
  const current = ref<string | null>(null);
  const tree = computed(() => outlineTree(passed.value ?? found.value));
  const ids = computed(() => outlineIds(tree.value));
  const offset = () => toValue(options).offset;

  let spy: OutlineSpy | undefined;
  let observer: MutationObserver | undefined;
  let frame: number | undefined;

  const unobserve = () => {
    observer?.disconnect();
    observer = undefined;
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  };

  /** Lists the target's headings and watches its content; nothing while `items` are passed. */
  const observe = () => {
    unobserve();
    const container = passed.value === null ? resolve(toValue(options).target) : null;
    if (!container) {
      found.value = [];
      return;
    }
    const collect = () => {
      const next = outlineFromHeadings(container, {
        ...levels.value,
        idPrefix: toValue(options).idPrefix,
      });
      if (!outlineSame(found.value, next)) found.value = next;
    };
    collect();
    if (typeof MutationObserver === 'undefined') return;
    observer = new MutationObserver(() => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        collect();
        // The same ids can be new elements after a re-render: measure those.
        spy?.refresh();
      });
    });
    observer.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...OUTLINE_WATCHED_ATTRIBUTES],
    });
  };

  // The DOM, the scroll and the timers only exist in the browser: start on mount.
  onMounted(() => {
    observe();
    spy = createOutlineSpy({
      ids: () => ids.value,
      get offset() {
        return offset();
      },
      onChange: (id) => {
        current.value = id;
      },
    });
    watch(
      () =>
        [
          passed.value === null,
          toValue(options).target,
          levels.value.minLevel,
          levels.value.maxLevel,
          toValue(options).idPrefix,
        ] as const,
      observe,
    );
    watch([() => ids.value.join('\n'), offset], () => spy?.refresh(), { flush: 'post' });
  });

  onBeforeUnmount(() => {
    unobserve();
    spy?.destroy();
    spy = undefined;
  });

  const jump = (id: string): boolean => {
    if (!outlineJump(id, { offset: offset() })) return false;
    spy?.hold(id);
    return true;
  };

  return {
    tree,
    current,
    isCurrent: (id: string) => current.value === id,
    jump,
    click(event: MouseEvent, id: string) {
      if (outlineHandlesClick(event) && jump(id)) event.preventDefault();
    },
  };
}
