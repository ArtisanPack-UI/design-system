/**
 * `useSettingsLayout` for the Vue adapter (#184, D-085): guards a settings
 * page while its save bar shows unsaved changes, and drives the leave
 * confirmation. Render the bar's `data-state`, `data-changes` and
 * `data-errors` from your state; the controller reads them after each
 * update.
 *
 *   const root = ref<HTMLElement | null>(null);
 *   const layout = useSettingsLayout(root, { onSave: save });
 *   <div ref="root" class="apui-settings-layout" data-scope="settings-layout" data-part="root">
 *     …
 *     <Dialog :open="layout.leaving.value" @open-change="(open) => !open && layout.stay()">
 *       … <Button @click="layout.saveAndLeave">Save and leave</Button>
 *     </Dialog>
 *   </div>
 *
 * `onSave` resolves when the save is done (resolving `false` stays); the
 * hook waits for `nextTick()` before reading the bar. Without `navigate`, leaving uses
 * `location.assign`: pass `router.push` for client-side routes.
 */
import {
  computed,
  nextTick,
  type ComputedRef,
  type MaybeRefOrGetter,
  onUpdated,
  type Ref,
  ref,
  toValue,
} from 'vue';

import {
  attachSettingsLayout,
  type SettingsLayoutController,
  type SettingsLayoutOptions,
} from '../widgets/settings-layout';
import { watchRoot } from './root-effect';

/** Options for `useSettingsLayout`. */
export type UseSettingsLayoutOptions = Omit<SettingsLayoutOptions, 'onLeaveRequest'>;

/** What `useSettingsLayout` returns. */
export interface UseSettingsLayoutResult {
  /** A navigation is held: show the confirmation. */
  leaving: ComputedRef<boolean>;
  /** Where the held navigation was going. */
  leaveHref: Ref<string | null>;
  /** Closes the confirmation and stays. */
  stay: () => void;
  /** Leaves without saving. */
  discardAndLeave: () => void;
  /** Saves, then leaves if nothing is left to fix. Resolves whether it left. */
  saveAndLeave: () => Promise<boolean>;
}

/** Guards the page while mounted. Options are an object, a ref or a getter. */
export function useSettingsLayout(
  root: Ref<HTMLElement | null | undefined>,
  options: MaybeRefOrGetter<UseSettingsLayoutOptions> = {},
): UseSettingsLayoutResult {
  let controller: SettingsLayoutController | null = null;
  const leaveHref = ref<string | null>(null);

  watchRoot(root, (el) => {
    const live = attachSettingsLayout(el, {
      get guard() {
        return toValue(options).guard;
      },
      get announce() {
        return toValue(options).announce;
      },
      get strings() {
        return toValue(options).strings;
      },
      get locale() {
        return toValue(options).locale;
      },
      get pluralLocale() {
        return toValue(options).pluralLocale;
      },
      onLeaveRequest: (href) => {
        leaveHref.value = href;
      },
      onSave: async () => {
        const result = await toValue(options).onSave?.();
        // A save's state is on screen before the bar is read.
        await nextTick();
        controller?.update();
        return result;
      },
      navigate: (href) => {
        const navigate = toValue(options).navigate;
        if (navigate) navigate(href);
        else window.location.assign(href);
      },
    });
    controller = live;
    return () => {
      live.destroy();
      if (controller === live) controller = null;
    };
  });
  // The bar's attributes come from the template: read them after each update.
  onUpdated(() => controller?.update());

  return {
    leaving: computed(() => leaveHref.value !== null),
    leaveHref,
    stay() {
      leaveHref.value = null;
      controller?.stay();
    },
    discardAndLeave() {
      leaveHref.value = null;
      controller?.discardAndLeave();
    },
    async saveAndLeave() {
      leaveHref.value = null;
      return (await controller?.saveAndLeave()) ?? false;
    },
  };
}
