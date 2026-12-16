/**
 * `watchRoot` for the Vue composables: attaches a controller to the element
 * a template ref holds, on mount and whenever the ref changes, so a root that
 * renders later (behind a `v-if`) gets one then, and a replaced root gets a
 * new one while the old one is torn down.
 */
import { onBeforeUnmount, onMounted, type Ref, watch } from 'vue';

/** Runs `attach` on `root.value` whenever it changes; the cleanup it returns runs before the next attach and on unmount. */
export function watchRoot<T extends HTMLElement>(
  root: Ref<T | null | undefined>,
  attach: (element: T) => () => void,
): void {
  let attachedTo: T | null = null;
  let cleanup: (() => void) | null = null;
  const teardown = () => {
    cleanup?.();
    cleanup = null;
    attachedTo = null;
  };
  const sync = () => {
    const element = root.value ?? null;
    if (element === attachedTo) return;
    teardown();
    attachedTo = element;
    if (element) cleanup = attach(element);
  };
  // On mount, synchronously, so the controller is there when `onMounted` code runs.
  onMounted(sync);
  const stop = watch(root, sync, { flush: 'post' });
  onBeforeUnmount(() => {
    stop();
    teardown();
  });
}
