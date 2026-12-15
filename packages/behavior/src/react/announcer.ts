/**
 * `useAnnouncer` for the React adapter (#175, D-073): attaches the page's
 * announcer to a rendered root and returns `announce`. Render the regions
 * empty; the controller writes into them, never React.
 *
 *   const ref = useRef<HTMLDivElement>(null);
 *   const announce = useAnnouncer(ref);
 *   <div ref={ref} className="apui-announcer" data-scope="announcer" data-part="root">
 *     <div data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true" />
 *     <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true" />
 *   </div>
 *
 * Anything else on the page asks it to speak with `announceFrom(element, message)`,
 * which dispatches the bubbling `announce` event.
 */
import { type RefObject, useCallback, useEffect, useRef } from 'react';

import {
  attachAnnouncer,
  type Announcer,
  type AnnouncerOptions,
  type AnnouncerPoliteness,
} from '../widgets/announcer';

/** Reads a message through the announcer. */
export type AnnounceFunction = (message: string, politeness?: AnnouncerPoliteness) => void;

/** Attaches the announcer while mounted; `announce` stays the same function. */
export function useAnnouncer(
  ref: RefObject<HTMLElement | null>,
  options: AnnouncerOptions = {},
): AnnounceFunction {
  const latest = useRef(options);
  latest.current = options;
  const announcer = useRef<Announcer | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    // Getters, so a re-render's options apply without reattaching.
    const live = (announcer.current = attachAnnouncer(root, {
      get delay() {
        return latest.current.delay;
      },
      get throttle() {
        return latest.current.throttle;
      },
      get clearAfter() {
        return latest.current.clearAfter;
      },
      listen: latest.current.listen,
    }));
    return () => {
      live.destroy();
      if (announcer.current === live) announcer.current = null;
    };
  }, [ref]);

  return useCallback<AnnounceFunction>((message, politeness = 'polite') => {
    announcer.current?.announce(message, { politeness });
  }, []);
}
