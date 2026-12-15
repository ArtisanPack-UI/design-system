/**
 * `useEventLog` for the Vue adapter (#180, D-079): attaches EventLog's
 * controller to a rendered shell on mount and keeps it in step with the
 * options. Render the list empty; the controller owns its rows, never the
 * template.
 *
 *   const root = ref<HTMLElement | null>(null);
 *   const log = useEventLog(root, () => ({ entries: props.entries, paused: paused.value }));
 *
 * `entries` can be the whole latest list each time: ids already taken in
 * are skipped. Options are an object, a ref or a getter. Listen for
 * `paused-change` on the root (or use `onPausedChange`) to bind the pause.
 */
import {
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  type Ref,
  shallowRef,
  type ShallowRef,
  toValue,
  watch,
} from 'vue';

import {
  attachEventLog,
  type EventLogController,
  type EventLogControllerOptions,
} from '../widgets/event-log';

/** `useEventLog`'s options: the controller's, plus the pause callback. */
export interface UseEventLogOptions extends EventLogControllerOptions {
  /** Called when the Pause button or Show changes the user's pause. */
  onPausedChange?: (paused: boolean) => void;
}

/** Attaches the controller while mounted. */
export function useEventLog(
  root: Ref<HTMLElement | null | undefined>,
  options: MaybeRefOrGetter<UseEventLogOptions> = {},
): ShallowRef<EventLogController | null> {
  const controller = shallowRef<EventLogController | null>(null);
  let element: HTMLElement | null = null;
  const onPaused = (event: Event) =>
    toValue(options).onPausedChange?.(Boolean((event as CustomEvent).detail));

  onMounted(() => {
    element = root.value ?? null;
    if (!element) return;
    const { onPausedChange: _ignored, ...rest } = toValue(options);
    controller.value = attachEventLog(element, rest);
    element.addEventListener('paused-change', onPaused);
  });

  watch(
    () => toValue(options).entries,
    (entries) => {
      if (entries?.length) controller.value?.push(entries);
    },
    { deep: true },
  );

  watch(
    () => toValue(options).paused,
    (paused) => {
      if (paused !== undefined) controller.value?.setPaused(paused);
    },
  );

  watch(
    () => {
      const { strings, locale, timeZone, cap, interval, groupAbove, groupWindow, highlight } =
        toValue(options);
      return { strings, locale, timeZone, cap, interval, groupAbove, groupWindow, highlight };
    },
    (next) => controller.value?.setOptions(next),
    { deep: true },
  );

  onBeforeUnmount(() => {
    element?.removeEventListener('paused-change', onPaused);
    controller.value?.destroy();
    controller.value = null;
    element = null;
  });

  return controller;
}
