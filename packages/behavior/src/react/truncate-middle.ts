/**
 * `useTruncateMiddle` for the React adapter (#182, D-083): attaches
 * TruncateMiddle's controller (`widgets/truncate-middle`) to the root once it
 * mounts and returns whether the value is cut.
 *
 *   const root = useRef<HTMLSpanElement>(null);
 *   const { start, end } = truncateMiddleParts(value, { kind });
 *   const truncated = useTruncateMiddle(root, { placement });
 *   <span ref={root} className="apui-truncate-middle" data-scope="truncate-middle" data-part="root" dir="ltr">
 *     <span data-scope="truncate-middle" data-part="start">{start}</span>
 *     <span data-scope="truncate-middle" data-part="end">{end}</span>
 *     <span className="apui-tooltip" data-scope="truncate-middle" data-part="tooltip" aria-hidden hidden />
 *   </span>
 *
 * Changed options apply without attaching again.
 */
import { type RefObject, useEffect, useRef, useState } from 'react';

import {
  attachTruncateMiddle,
  type TruncateMiddleController,
  type TruncateMiddleControllerOptions,
} from '../widgets/truncate-middle';
import { useRootEffect } from './root-effect';

/** Options for `useTruncateMiddle`: the controller's. */
export type UseTruncateMiddleOptions = Omit<
  TruncateMiddleControllerOptions,
  'onTruncatedChange'
> & {
  onTruncatedChange?: (truncated: boolean) => void;
};

/** Whether the value in `root` is cut; the tooltip and tab stop follow it. */
export function useTruncateMiddle(
  root: RefObject<HTMLElement | null>,
  options: UseTruncateMiddleOptions = {},
): boolean {
  const [truncated, setTruncated] = useState(false);
  const controller = useRef<TruncateMiddleController | null>(null);
  const latest = useRef(options);
  latest.current = options;

  useRootEffect(root, (element) => {
    const attached = attachTruncateMiddle(element, {
      ...latest.current,
      onTruncatedChange: (next) => {
        setTruncated(next);
        latest.current.onTruncatedChange?.(next);
      },
    });
    controller.current = attached;
    setTruncated(attached.truncated);
    return () => {
      attached.destroy();
      if (controller.current === attached) controller.current = null;
    };
  });

  const { delay, closeDelay, placement, disabled } = options;
  useEffect(() => {
    controller.current?.setOptions({ delay, closeDelay, placement, disabled });
  }, [delay, closeDelay, placement, disabled]);

  return truncated;
}
