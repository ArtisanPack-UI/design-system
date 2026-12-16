/**
 * `useAnnouncer` for the Vue adapter (#175, D-073): attaches the page's
 * announcer to a rendered root on mount and returns `announce`. Render the
 * regions empty; the controller writes into them, never the template.
 *
 *   const root = ref<HTMLElement | null>(null);
 *   const announce = useAnnouncer(root);
 *   <div ref="root" class="apui-announcer" data-scope="announcer" data-part="root">
 *     <div data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true" />
 *     <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true" />
 *   </div>
 *
 * Anything else on the page asks it to speak with `announceFrom(element, message)`,
 * which dispatches the bubbling `announce` event.
 */
import { type MaybeRefOrGetter, type Ref, toValue } from 'vue';

import {
  attachAnnouncer,
  type Announcer,
  type AnnouncerOptions,
  type AnnouncerPoliteness,
} from '../widgets/announcer';
import { watchRoot } from './root-effect';

/** Reads a message through the announcer. */
export type AnnounceFunction = (message: string, politeness?: AnnouncerPoliteness) => void;

/** Attaches the announcer while mounted. Options are an object, a ref or a getter. */
export function useAnnouncer(
  root: Ref<HTMLElement | null | undefined>,
  options: MaybeRefOrGetter<AnnouncerOptions> = {},
): AnnounceFunction {
  let announcer: Announcer | null = null;
  watchRoot(root, (el) => {
    const live = attachAnnouncer(el, {
      get delay() {
        return toValue(options).delay;
      },
      get throttle() {
        return toValue(options).throttle;
      },
      get clearAfter() {
        return toValue(options).clearAfter;
      },
      listen: toValue(options).listen,
    });
    announcer = live;
    return () => {
      live.destroy();
      if (announcer === live) announcer = null;
    };
  });
  return (message, politeness = 'polite') => {
    announcer?.announce(message, { politeness });
  };
}
