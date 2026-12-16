/**
 * The `apuiTruncateMiddle` Alpine component (#182, D-083): attaches
 * TruncateMiddle's controller (`widgets/truncate-middle`) to the
 * server-rendered root, for Livewire.
 *
 *   <span class="apui-truncate-middle" data-scope="truncate-middle" data-part="root"
 *         data-kind="path" dir="ltr" x-data="apuiTruncateMiddle()">
 *     <span class="apui-sr-only" data-scope="truncate-middle" data-part="label">{{ $value }}</span><span
 *           data-scope="truncate-middle" data-part="start" aria-hidden="true">{{ $start }}</span><span
 *           data-scope="truncate-middle" data-part="end" aria-hidden="true">{{ $end }}</span>
 *     <span class="apui-tooltip" data-scope="truncate-middle" data-part="tooltip" aria-hidden="true" hidden></span>
 *   </span>
 *
 * `truncated` follows the value being cut, and a morph that changes the
 * value measures again.
 */
import {
  attachTruncateMiddle,
  type TruncateMiddleController,
  type TruncateMiddleControllerOptions,
} from '../widgets/truncate-middle';

/** Options for `apuiTruncateMiddle`: the controller's. */
export type TruncateMiddleAlpineOptions = Omit<
  TruncateMiddleControllerOptions,
  'onTruncatedChange'
>;

/** The Alpine data for TruncateMiddle's root. */
export function truncateMiddleComponent(options: TruncateMiddleAlpineOptions = {}) {
  let controller: TruncateMiddleController | null = null;
  return {
    truncated: false,
    init(this: { $el: HTMLElement; truncated: boolean }) {
      controller = attachTruncateMiddle(this.$el, {
        ...options,
        onTruncatedChange: (truncated) => {
          this.truncated = truncated;
        },
      });
      this.truncated = controller.truncated;
    },
    destroy() {
      controller?.destroy();
      controller = null;
    },
    /** Measures again. */
    update() {
      controller?.update();
    },
    /** Changes the options (delay, placement, disabled). */
    setOptions(next: TruncateMiddleAlpineOptions) {
      controller?.setOptions(next);
    },
  };
}
