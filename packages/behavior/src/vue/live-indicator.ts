/**
 * `useLiveIndicator` for the Vue adapter (#179, D-078), on the same text and
 * announcement rules as the Alpine component. Options are an object, a ref or
 * a getter, so they follow props. It returns the state and the visible text,
 * keeps the time current while it shows, and sends each pause, failure and
 * resume once to the page's Announcer from `root` (the bubbling `announce`
 * event). It never owns a live region.
 *
 *   const root = ref<HTMLElement | null>(null);
 *   const live = useLiveIndicator(root, () => ({ state: props.state, updatedAt: props.updatedAt }));
 *   <span ref="root" class="apui-live-indicator" data-scope="live-indicator" data-part="root" :data-state="live.state.value">
 *     <span data-scope="live-indicator" data-part="dot" aria-hidden="true"></span>
 *     <span data-scope="live-indicator" data-part="label">{{ live.label.value }}</span>
 *   </span>
 *
 * The state it mounts with isn't announced: it's already on the page. The
 * time shows after mount, so a server render hydrates without a mismatch.
 */
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  ref,
  type Ref,
  toValue,
  watch,
} from 'vue';

import { announceFrom } from '../widgets/announcer';
import {
  createLiveIndicatorAnnouncer,
  liveIndicatorLabel,
  liveIndicatorRefresh,
  liveIndicatorState,
  liveIndicatorTicks,
  liveIndicatorTimestamp,
  type LiveIndicatorStrings,
  type LiveIndicatorState,
  type LiveIndicatorTime,
} from '../widgets/live-indicator';

/** Options for `useLiveIndicator`: the component's props. */
export interface UseLiveIndicatorOptions {
  /** The state. @defaultValue 'live' */
  state?: LiveIndicatorState;
  /** When the data on screen was last updated. */
  updatedAt?: LiveIndicatorTime;
  /** Seconds until the next try, for `error`. */
  retryIn?: number | null;
  /** BCP 47 locale for the relative time. */
  locale?: string;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string;
  /** Replacement strings. */
  strings?: LiveIndicatorStrings;
  /** Sends state changes to the page's Announcer. @defaultValue true */
  announce?: boolean;
}

/** What `useLiveIndicator` returns. */
export interface UseLiveIndicatorResult {
  /** The state, `live` for an unknown one. */
  state: ComputedRef<LiveIndicatorState>;
  /** The visible text. */
  label: ComputedRef<string>;
}

/** The text for a LiveIndicator, and its announcements. Timers stop on unmount. */
export function useLiveIndicator(
  root: Ref<HTMLElement | null>,
  options: MaybeRefOrGetter<UseLiveIndicatorOptions> = {},
): UseLiveIndicatorResult {
  const now = ref<number | null>(null);
  const announcer = createLiveIndicatorAnnouncer();
  const state = computed(() => liveIndicatorState(toValue(options).state));
  const time = computed(() => liveIndicatorTimestamp(toValue(options).updatedAt));

  announcer.assume(state.value);
  watch(state, (next) => {
    const { retryIn, strings, locale, pluralLocale, announce } = toValue(options);
    const message = announcer.update(next, { retryIn, strings, locale, pluralLocale });
    if (message && announce !== false && root.value) announceFrom(root.value, message);
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const start = () => {
    stop();
    now.value = Date.now();
    if (!liveIndicatorTicks(state.value, { updatedAt: time.value })) return;
    const tick = () => {
      timer = setTimeout(() => {
        now.value = Date.now();
        tick();
      }, liveIndicatorRefresh(time.value));
    };
    tick();
  };
  // Timers only run in the browser: start on mount, and again when the state or time changes.
  onMounted(() => {
    start();
    watch([state, time], start);
  });
  onBeforeUnmount(stop);

  return {
    state,
    label: computed(() => {
      const { locale, strings } = toValue(options);
      return liveIndicatorLabel(state.value, {
        updatedAt: now.value === null ? undefined : time.value,
        locale,
        strings,
        now: now.value ?? undefined,
      });
    }),
  };
}
