/**
 * `useGlobalBar` for the React adapter (#176, D-074): attaches GlobalBar's
 * controller (`widgets/global-bar`) to the bar's root once it mounts.
 *
 *   const root = useRef<HTMLDivElement>(null);
 *   const bar = useGlobalBar(root, { strings });
 *   <div ref={root} className="apui-global-bar" data-scope="global-bar" data-part="root">…</div>
 *
 *   // after Add filter commits:
 *   bar.current?.markAdded('country:is');
 *
 * Render the link panel, the more chip and every overflow item with
 * `hidden`: the controller toggles it (and on folded row chips), so the
 * markup carries the state in headless mode too (D-012).
 *
 * The controller folds the chips again after every render (it observes the
 * root). It reads the latest `strings` and `url` each time it uses them, and
 * folds again when `strings` change, so the "+N more" text follows them.
 */
import { type RefObject, useEffect, useRef } from 'react';

import {
  attachGlobalBar,
  type GlobalBarController,
  type GlobalBarOptions,
} from '../widgets/global-bar';
import { useRootEffect } from './root-effect';

/** Options for `useGlobalBar`: the controller's. */
export type UseGlobalBarOptions = GlobalBarOptions;

/** Attaches the controller to `root` and returns a ref to it, null until mounted. */
export function useGlobalBar(
  root: RefObject<HTMLElement | null>,
  options: UseGlobalBarOptions = {},
): RefObject<GlobalBarController | null> {
  const controller = useRef<GlobalBarController | null>(null);
  const latest = useRef(options);
  latest.current = options;

  useRootEffect(root, (element) => {
    const attached = attachGlobalBar(element, {
      ...latest.current,
      strings: () => {
        const strings = latest.current.strings;
        return typeof strings === 'function' ? strings() : strings;
      },
      url: () => latest.current.url?.() ?? window.location.href,
    });
    controller.current = attached;
    return () => {
      attached.destroy();
      if (controller.current === attached) controller.current = null;
    };
  });

  // Depend on the strings' content, not their identity: inline objects are new every render.
  const { strings } = options;
  const stringsKey = JSON.stringify((typeof strings === 'function' ? strings() : strings) ?? null);
  useEffect(() => controller.current?.update(), [stringsKey]);

  return controller;
}
