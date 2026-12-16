/**
 * `useRootEffect` for the React hooks: attaches a controller to the element
 * a ref holds, checked after every commit, so a root that renders later
 * (behind a condition) gets one then, and a replaced root (a `key` change)
 * gets a new one while the old one is torn down.
 */
import { type RefObject, useEffect, useRef } from 'react';

/** Runs `attach` on `root.current` whenever it changes; the cleanup it returns runs before the next attach and on unmount. */
export function useRootEffect<T extends HTMLElement>(
  root: RefObject<T | null>,
  attach: (element: T) => () => void,
): void {
  const attachedTo = useRef<T | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const latest = useRef(attach);
  latest.current = attach;

  // No deps: the ref object never changes, so compare its element after each commit.
  useEffect(() => {
    const element = root.current;
    if (element === attachedTo.current) return;
    cleanup.current?.();
    cleanup.current = null;
    attachedTo.current = element;
    if (element) cleanup.current = latest.current(element);
  });

  useEffect(
    () => () => {
      cleanup.current?.();
      cleanup.current = null;
      attachedTo.current = null;
    },
    [],
  );
}
