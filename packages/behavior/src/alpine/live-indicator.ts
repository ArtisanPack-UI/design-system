/**
 * The `apuiLiveIndicator` Alpine component (#179, D-078).
 *
 * The server renders LiveIndicator's state as attributes on the root and its
 * text in the label part; the component keeps the time current, sees a
 * Livewire morph change `data-state`, `data-updated-at` or `data-retry-in`,
 * and announces each pause, failure and resume once through the page's
 * Announcer (the bubbling `announce` event). It never owns a live region.
 *
 *   <span class="apui-live-indicator" data-scope="live-indicator" data-part="root"
 *     data-state="live" data-updated-at="2026-12-15T13:46:05Z"
 *     x-data="apuiLiveIndicator({ locale: 'en' })">
 *     <span data-scope="live-indicator" data-part="dot" aria-hidden="true"></span>
 *     <span data-scope="live-indicator" data-part="label">Live · updated 3s ago</span>
 *   </span>
 *
 * Script on the page can call `set()`, which writes the same attributes.
 */
import {
  attachLiveIndicator,
  type LiveIndicatorController,
  type LiveIndicatorOptions,
  type LiveIndicatorState,
  type LiveIndicatorTime,
} from '../widgets/live-indicator';

/** Options for `apuiLiveIndicator`. */
export type LiveIndicatorAlpineOptions = LiveIndicatorOptions;

/** What `set()` takes besides the state. */
export interface LiveIndicatorDetails {
  /** When the data on screen was last updated. */
  updatedAt?: LiveIndicatorTime;
  /** Seconds until the next try, for `error`. */
  retryIn?: number | null;
}

/** The `apuiLiveIndicator` component. */
export function liveIndicatorComponent(options: LiveIndicatorAlpineOptions = {}) {
  let controller: LiveIndicatorController | undefined;
  return {
    init(this: { $el: HTMLElement }) {
      controller = attachLiveIndicator(this.$el, options);
    },
    destroy() {
      controller?.destroy();
      controller = undefined;
    },
    /** Shows a new state from script, as a server render would. */
    set(state: LiveIndicatorState, details: LiveIndicatorDetails = {}) {
      controller?.update({ state, ...details });
    },
  };
}
