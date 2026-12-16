/**
 * The `apuiGlobalBar` Alpine component (#176, D-074): attaches GlobalBar's
 * controller (`widgets/global-bar`) to the server-rendered bar, for Livewire.
 *
 *   <div class="apui-global-bar" data-scope="global-bar" data-part="root"
 *        x-data="apuiGlobalBar({ strings: { copied: @js(__( 'Copied' )) } })"
 *        x-on:announce.window="…">
 *     …
 *   </div>
 *
 * Render the link panel, the more chip and every overflow item with
 * `hidden`: the controller toggles it (and on folded row chips), so the
 * markup carries the state in headless mode too (D-012).
 *
 * The controller folds the chips into "+N more" again after each morph,
 * copies the link, and moves focus after a chip is removed. `markAdded(key)`
 * rings and focuses a chip the user just added; `announce(message)`
 * dispatches the bubbling `announce` event for the page's Announcer.
 */
import {
  attachGlobalBar,
  type GlobalBarController,
  type GlobalBarOptions,
  type GlobalBarPoliteness,
} from '../widgets/global-bar';

/** Options for `apuiGlobalBar`: the controller's. */
export type GlobalBarAlpineOptions = GlobalBarOptions;

/** The Alpine data for GlobalBar's root. */
export function globalBarComponent(options: GlobalBarAlpineOptions = {}) {
  let controller: GlobalBarController | null = null;
  return {
    init(this: { $el: HTMLElement }) {
      controller = attachGlobalBar(this.$el, options);
    },
    destroy() {
      controller?.destroy();
      controller = null;
    },
    /** Folds the chips again. */
    update() {
      controller?.update();
    },
    /** Copies the report's URL. */
    copyLink() {
      return controller?.copyLink() ?? Promise.resolve(false);
    },
    /** Rings and focuses the chip with this key. */
    markAdded(key: string, focus = true) {
      controller?.markAdded(key, { focus });
    },
    /** Announces a change through the page's announcer. */
    announce(message: string, politeness: GlobalBarPoliteness = 'polite') {
      controller?.announce(message, politeness);
    },
  };
}
