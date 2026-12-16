/**
 * `useGlobalBar` for the Vue adapter (#176, D-074): attaches GlobalBar's
 * controller (`widgets/global-bar`) to the bar's root once it mounts.
 *
 *   const root = ref<HTMLElement | null>(null);
 *   const bar = useGlobalBar(root, () => ({ strings }));
 *   <div ref="root" class="apui-global-bar" data-scope="global-bar" data-part="root">…</div>
 *
 *   // after Add filter commits:
 *   bar.value?.markAdded('country:is');
 *
 * Render the link panel, the more chip and every overflow item with
 * `hidden`: the controller toggles it (and on folded row chips), so the
 * markup carries the state in headless mode too (D-012).
 *
 * The controller folds the chips again after every patch (it observes the
 * root). Options are an object, a ref or a getter; `strings` and the URL are
 * read each time they're used, and changed strings fold the chips again.
 */
import { type MaybeRefOrGetter, type Ref, shallowRef, type ShallowRef, toValue, watch } from 'vue';

import {
  attachGlobalBar,
  type GlobalBarController,
  type GlobalBarOptions,
} from '../widgets/global-bar';
import { watchRoot } from './root-effect';

/** Options for `useGlobalBar`: the controller's. */
export type UseGlobalBarOptions = GlobalBarOptions;

/** Attaches the controller to `root` and returns it, null until mounted. */
export function useGlobalBar(
  root: Ref<HTMLElement | null>,
  options: MaybeRefOrGetter<UseGlobalBarOptions> = {},
): ShallowRef<GlobalBarController | null> {
  const controller = shallowRef<GlobalBarController | null>(null);

  watchRoot(root, (element) => {
    const attached = attachGlobalBar(element, {
      ...toValue(options),
      strings: () => {
        const strings = toValue(options).strings;
        return typeof strings === 'function' ? strings() : strings;
      },
      url: () => toValue(options).url?.() ?? window.location.href,
    });
    controller.value = attached;
    return () => {
      attached.destroy();
      if (controller.value === attached) controller.value = null;
    };
  });

  watch(
    () => {
      const strings = toValue(options).strings;
      return typeof strings === 'function' ? strings() : strings;
    },
    () => controller.value?.update(),
    { deep: true },
  );

  return controller;
}
