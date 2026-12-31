/**
 * `useSaveStatus` for the Vue adapter (#156), on the same text, icons and
 * announcer as the Alpine component, so SaveStatus reads and announces the
 * same in every stack. Options are an object, a ref or a getter, so they can
 * follow props.
 *
 *   const save = useSaveStatus(() => ({ status: props.status, savedAt: props.savedAt }));
 *   <span class="apui-save-status" :data-state="save.status.value">
 *     <span data-scope="save-status" data-part="label">{{ save.label.value }}</span>
 *     <span class="apui-sr-only" data-scope="save-status" data-part="announcer" role="status">{{ save.announcement.value }}</span>
 *   </span>
 *
 * Announcements go to the page's Announcer (D-073); `announcement` is the
 * fallback live region's text, filled only when no Announcer heard one.
 * The state the component mounts with isn't announced: it's already on the page.
 * The relative time shows after mount, so a server render (in its own locale
 * and clock) hydrates without a mismatch.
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

import {
  createSaveStatusAnnouncer,
  SAVE_STATUS_ICONS,
  SAVE_STATUS_REFRESH,
  saveStatusLabel,
  saveStatusMessage,
  saveStatusState,
  saveStatusTicks,
  saveStatusTimestamp,
  type SaveStatusStrings,
  type SaveStatusState,
  type SaveStatusTime,
} from '../widgets/save-status';

/** Options for `useSaveStatus`: the component's props. */
export interface UseSaveStatusOptions {
  /** The save's state. @defaultValue 'idle' */
  status?: SaveStatusState;
  /** When the last save finished, for `saved`. */
  savedAt?: SaveStatusTime;
  /** How many changes are waiting, for `offline`. */
  queued?: number;
  /** Replaces the state's text, such as the reason a save failed. */
  message?: string | null;
  /** BCP 47 locale for the relative time. */
  locale?: string;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string;
  /** Replacement strings. */
  strings?: SaveStatusStrings;
  /** The minimum time between two announcements, in ms. @defaultValue 2000 */
  throttle?: number;
}

/** What `useSaveStatus` returns. */
export interface UseSaveStatusResult {
  /** The state, `idle` for an unknown one. */
  status: ComputedRef<SaveStatusState>;
  /** The visible text. */
  label: ComputedRef<string>;
  /** The state's icon name. */
  icon: ComputedRef<string>;
  /** The fallback live region's text: empty while the page's Announcer speaks. */
  announcement: Ref<string>;
}

/** The text, icon and announcement for a SaveStatus. Timers stop on unmount. */
export function useSaveStatus(
  options: MaybeRefOrGetter<UseSaveStatusOptions> = {},
): UseSaveStatusResult {
  // No clock until mount, so the server's render and the first client
  // render agree: "Saved" without the time, which appears after mount.
  const now = ref<number | null>(null);
  const announcement = ref('');
  const announcer = createSaveStatusAnnouncer({
    get throttle() {
      return toValue(options).throttle;
    },
    // The page's Announcer (D-073) listens on window; the own region is the fallback.
    announceFrom: () => (typeof window === 'undefined' ? null : window),
    onMessage: (text) => {
      announcement.value = text;
    },
  });

  const status = computed(() => saveStatusState(toValue(options).status));
  const text = computed(() => {
    const { savedAt, queued, message, locale, pluralLocale, strings } = toValue(options);
    return { savedAt, queued, message, locale, pluralLocale, strings };
  });
  const message = computed(() => saveStatusMessage(status.value, text.value));
  const ticks = computed(() => saveStatusTicks(status.value, text.value));
  const savedAt = computed(() => saveStatusTimestamp(text.value.savedAt));

  announcer.assume(status.value, message.value);
  watch([status, message], ([next, said]) => announcer.update(next, said));

  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
  };
  const start = () => {
    stop();
    now.value = Date.now();
    if (ticks.value) timer = setInterval(() => (now.value = Date.now()), SAVE_STATUS_REFRESH);
  };
  // Timers only run in the browser: start on mount, and again when a save (or state) lands.
  onMounted(() => {
    start();
    watch([ticks, status, savedAt], start);
  });
  onBeforeUnmount(() => {
    stop();
    announcer.destroy();
  });

  return {
    status,
    label: computed(() =>
      saveStatusLabel(
        status.value,
        now.value === null
          ? { ...text.value, savedAt: undefined }
          : { ...text.value, now: now.value },
      ),
    ),
    icon: computed(() => SAVE_STATUS_ICONS[status.value]),
    announcement,
  };
}
