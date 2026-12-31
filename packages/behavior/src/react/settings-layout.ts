/**
 * `useSettingsLayout` for the React adapter (#184, D-085): guards a
 * settings page while its save bar shows unsaved changes, and drives the
 * leave confirmation. Render the bar's `data-state`, `data-changes` and
 * `data-errors` from your state; the controller reads them after each
 * render.
 *
 *   const ref = useRef<HTMLDivElement>(null);
 *   const layout = useSettingsLayout(ref, { onSave: save });
 *   <div ref={ref} className="apui-settings-layout" data-scope="settings-layout" data-part="root">
 *     …
 *     <Dialog open={layout.leaving} onOpenChange={(open) => !open && layout.stay()}>
 *       … <Button onClick={layout.saveAndLeave}>Save and leave</Button>
 *     </Dialog>
 *   </div>
 *
 * `onSave` resolves when the save is done (resolving `false` stays); the
 * hook waits for the next render before reading the bar. Without `navigate`, leaving uses `location.assign`: pass
 * your router's navigate for client-side routes.
 */
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import {
  attachSettingsLayout,
  type SettingsLayoutController,
  type SettingsLayoutOptions,
} from '../widgets/settings-layout';
import { useRootEffect } from './root-effect';

/** Options for `useSettingsLayout`. */
export type UseSettingsLayoutOptions = Omit<SettingsLayoutOptions, 'onLeaveRequest'>;

/** What `useSettingsLayout` returns. */
export interface UseSettingsLayoutResult {
  /** A navigation is held: show the confirmation. */
  leaving: boolean;
  /** Where the held navigation was going. */
  leaveHref: string | null;
  /** Closes the confirmation and stays. */
  stay: () => void;
  /** Leaves without saving. */
  discardAndLeave: () => void;
  /** Saves, then leaves if nothing is left to fix. Resolves whether it left. */
  saveAndLeave: () => Promise<boolean>;
}

/** Guards the page while mounted. Options may change between renders. */
export function useSettingsLayout(
  ref: RefObject<HTMLElement | null>,
  options: UseSettingsLayoutOptions = {},
): UseSettingsLayoutResult {
  // Options reach the listeners only once their render commits: a render that
  // suspends or is thrown away can't turn the guard off under the page on screen.
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  const controller = useRef<SettingsLayoutController | null>(null);
  const [leaveHref, setLeaveHref] = useState<string | null>(null);
  // Resolved after each commit, so a save's state is on screen before the bar is read.
  const committed = useRef<Array<() => void>>([]);
  const [, rerender] = useState(0);
  const nextCommit = useCallback(
    () =>
      new Promise<void>((resolve) => {
        committed.current.push(resolve);
        rerender((n) => n + 1);
      }),
    [],
  );

  useRootEffect(ref, (root) => {
    let active = true;
    // Getters, so a re-render's options apply without reattaching.
    const live = (controller.current = attachSettingsLayout(root, {
      get guard() {
        return latest.current.guard;
      },
      get announce() {
        return latest.current.announce;
      },
      get strings() {
        return latest.current.strings;
      },
      get locale() {
        return latest.current.locale;
      },
      get pluralLocale() {
        return latest.current.pluralLocale;
      },
      onLeaveRequest: (href) => setLeaveHref(href),
      onSave: async () => {
        const result = await latest.current.onSave?.();
        // Unmounted meanwhile, nothing will commit: don't wait for it.
        if (active) await nextCommit();
        return result;
      },
      navigate: (href) =>
        latest.current.navigate ? latest.current.navigate(href) : window.location.assign(href),
    }));
    return () => {
      active = false;
      live.destroy();
      if (controller.current === live) controller.current = null;
      // Nothing renders after unmount: let a save in flight settle.
      for (const resolve of committed.current.splice(0)) resolve();
    };
  });

  // The bar's attributes come from this render: read them after it commits.
  useEffect(() => {
    controller.current?.update();
    const waiting = committed.current.splice(0);
    for (const resolve of waiting) resolve();
  });

  const stay = useCallback(() => {
    setLeaveHref(null);
    controller.current?.stay();
  }, []);
  const discardAndLeave = useCallback(() => {
    setLeaveHref(null);
    controller.current?.discardAndLeave();
  }, []);
  const saveAndLeave = useCallback(async () => {
    setLeaveHref(null);
    return (await controller.current?.saveAndLeave()) ?? false;
  }, []);

  return { leaving: leaveHref !== null, leaveHref, stay, discardAndLeave, saveAndLeave };
}
