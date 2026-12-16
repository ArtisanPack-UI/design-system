/**
 * `useTruncateMiddle` for the Vue adapter (#182, D-083): attaches
 * TruncateMiddle's controller (`widgets/truncate-middle`) to the root once it
 * mounts and returns whether the value is cut.
 *
 *   const root = ref<HTMLElement | null>(null);
 *   const truncated = useTruncateMiddle(root, () => ({ placement: props.placement }));
 *
 * Options are an object, a ref or a getter; changed options apply without
 * attaching again.
 */
import { type MaybeRefOrGetter, type Ref, ref, toValue, watch } from 'vue';

import {
  attachTruncateMiddle,
  type TruncateMiddleController,
  type TruncateMiddleControllerOptions,
} from '../widgets/truncate-middle';
import { watchRoot } from './root-effect';

/** Options for `useTruncateMiddle`: the controller's. */
export type UseTruncateMiddleOptions = TruncateMiddleControllerOptions;

/** Whether the value in `root` is cut; the tooltip and tab stop follow it. */
export function useTruncateMiddle(
  root: Ref<HTMLElement | null>,
  options: MaybeRefOrGetter<UseTruncateMiddleOptions> = {},
): Ref<boolean> {
  const truncated = ref(false);
  let controller: TruncateMiddleController | null = null;

  watchRoot(root, (element) => {
    const attached = attachTruncateMiddle(element, {
      ...toValue(options),
      onTruncatedChange: (next) => {
        truncated.value = next;
        toValue(options).onTruncatedChange?.(next);
      },
    });
    controller = attached;
    truncated.value = attached.truncated;
    return () => {
      attached.destroy();
      if (controller === attached) controller = null;
    };
  });

  watch(
    () => {
      const { delay, closeDelay, placement, disabled } = toValue(options);
      return { delay, closeDelay, placement, disabled };
    },
    (next) => controller?.setOptions(next),
    { deep: true },
  );

  return truncated;
}
