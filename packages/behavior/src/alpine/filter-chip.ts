/**
 * The `apuiFilterChip` Alpine component (#154, D-061): a Popover whose
 * trigger is the chip's. The root is the chip (`.apui-filter-chip`,
 * `x-data`); the trigger, positioner, content and arrow are Popover's parts
 * through `x-apui:*`, and `x-apui:clear` is the chip's clear button.
 *
 *   <div id="labels" class="apui-filter-chip" data-scope="filter-chip" data-part="root"
 *        x-data="apuiFilterChip({ placement: 'bottom' })">
 *     <button id="labels-trigger" type="button" x-apui:trigger>
 *       <span id="labels-label" data-scope="filter-chip" data-part="label">Label</span> …
 *     </button>
 *     <button id="labels-clear" type="button" aria-label="Clear Label filter" x-apui:clear>…</button>
 *     <template x-teleport="body">
 *       <div id="labels-positioner" x-apui:positioner>
 *         <div id="labels-content" class="apui-popover" x-apui:content>…</div>
 *       </div>
 *     </template>
 *   </div>
 *
 * The trigger keeps the chip's scope (`filter-chip`), not Popover's, and the
 * panel is named by the chip's label unless it has a title of its own. The
 * clear button dispatches a bubbling `clear` event (detail: the chip's label,
 * so a listener on the filter bar can tell chips apart) and moves focus to the
 * trigger, since the button goes once the filter is empty.
 */
import type { Attrs } from '../core/props';
import { FILTER_CHIP_SCOPE, filterChipRestoreFocus } from '../widgets/filter-chip';
import { type PopoverAlpineOptions, popoverComponent } from './overlays';

type PartArgs = Record<string, unknown> | undefined;

interface Magics {
  $el: HTMLElement;
  $id(name: string): string;
  $watch(property: string, callback: (value: unknown) => void): void;
}

/** Options for `apuiFilterChip`: Popover's. */
export type FilterChipAlpineOptions = PopoverAlpineOptions;

/** The chip's own scope on the trigger, and the panel named by the chip's label. */
function decorate(part: string, attrs: Attrs, root: HTMLElement): Attrs {
  if (part === 'trigger') return { ...attrs, 'data-scope': FILTER_CHIP_SCOPE };
  if (part === 'content' && !attrs['aria-labelledby']) {
    const label = root.querySelector(`[data-scope="${FILTER_CHIP_SCOPE}"][data-part="label"]`);
    if (label?.id) return { ...attrs, 'aria-labelledby': label.id };
  }
  return attrs;
}

/** The `apuiFilterChip` Alpine component. `open` is plain state, so it can be entangled with Livewire. */
export function filterChipComponent(options: FilterChipAlpineOptions = {}) {
  const base = popoverComponent(options, decorate);
  let root: HTMLElement | undefined;

  return {
    ...base,

    init(this: Magics & { open: boolean }) {
      root = this.$el;
      base.init.call(this);
    },

    /** Tells the page to clear the filter, then moves focus to the trigger. */
    clear(this: { $nextTick?: (callback: () => void) => void }) {
      if (!root) return;
      const label = root.querySelector(`[data-scope="${FILTER_CHIP_SCOPE}"][data-part="label"]`);
      root.dispatchEvent(
        new CustomEvent('clear', {
          bubbles: true,
          detail: { label: label?.textContent?.trim() ?? '' },
        }),
      );
      filterChipRestoreFocus(root);
      // A re-render (Livewire's morph) can replace the focused node; focus the trigger again after it.
      this.$nextTick?.(() => filterChipRestoreFocus(root));
    },

    apuiPart(this: { clear(): void }, part: string, el: Element, args: () => PartArgs): () => void {
      if (part !== 'clear') return base.apuiPart(part, el, args);
      el.setAttribute('data-scope', FILTER_CHIP_SCOPE);
      el.setAttribute('data-part', 'clear');
      const onClick = (event: Event) => {
        event.preventDefault();
        this.clear();
      };
      el.addEventListener('click', onClick);
      return () => el.removeEventListener('click', onClick);
    },
  };
}
