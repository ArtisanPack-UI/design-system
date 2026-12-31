/**
 * The `apuiSaveStatus` Alpine component (#156).
 *
 * The server renders SaveStatus's state as attributes on the root, and the
 * text and icon for it; the component reads them back, keeps "Saved 2
 * minutes ago" current, and announces by the announcer's rules (see
 * `widgets/save-status`): through the page's Announcer (D-073), or the
 * component's own live region when no Announcer heard it. When Livewire re-renders the root with a new
 * `data-state`, `data-saved-at`, `data-queued` or `data-message`, the
 * component sees the change and announces it. Script on the page can call
 * `set()` instead, which writes the same attributes.
 *
 *   <span class="apui-save-status" data-scope="save-status" data-part="root"
 *     data-state="saved" data-saved-at="2026-12-14T10:02:00Z" data-size="md"
 *     x-data="apuiSaveStatus({ locale: 'en', throttle: 2000 })">
 *     <span data-scope="save-status" data-part="icon" x-html="icon">…</span>
 *     <span data-scope="save-status" data-part="label" x-text="label">Saved just now</span>
 *     <span class="apui-sr-only" data-scope="save-status" data-part="announcer"
 *       role="status" x-text="announcement"></span>
 *   </span>
 *
 * The state the page loads with isn't announced: it's already on the page.
 */
import { iconSvg } from '../icons';
import {
  createSaveStatusAnnouncer,
  SAVE_STATUS_ICONS,
  SAVE_STATUS_REFRESH,
  saveStatusLabel,
  saveStatusMessage,
  saveStatusQueued,
  saveStatusState,
  saveStatusTicks,
  saveStatusTimestamp,
  type SaveStatusAnnouncer,
  type SaveStatusStrings,
  type SaveStatusState,
  type SaveStatusTime,
} from '../widgets/save-status';

/** Options for `apuiSaveStatus`. */
export interface SaveStatusAlpineOptions {
  /** BCP 47 locale for the relative time. */
  locale?: string;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string;
  /** Replacement strings. */
  strings?: SaveStatusStrings;
  /** The minimum time between two announcements, in ms. @defaultValue 2000 */
  throttle?: number;
}

/** What `set()` takes besides the state. */
export interface SaveStatusDetails {
  /** When the save finished, for `saved`. */
  savedAt?: SaveStatusTime;
  /** How many changes are waiting, for `offline`. */
  queued?: number;
  /** Replaces the state's text. */
  message?: string | null;
}

interface AlpineMagics {
  $root: HTMLElement;
}

/** The attributes the state lives in. */
const ATTRIBUTES = ['data-state', 'data-saved-at', 'data-queued', 'data-message'];

interface SaveStatusData {
  status: SaveStatusState;
  savedAt: string | null;
  queued: number;
  message: string | null;
  announcement: string;
  now: number;
}

/** The `apuiSaveStatus` component: label, icon and announcement for the view to bind. */
export function saveStatusComponent(options: SaveStatusAlpineOptions = {}) {
  let announcer: SaveStatusAnnouncer | undefined;
  let observer: MutationObserver | undefined;
  let ticker: ReturnType<typeof setInterval> | undefined;

  const stopTicking = () => {
    if (ticker !== undefined) clearInterval(ticker);
    ticker = undefined;
  };

  /** Copies the root's attributes into the data. */
  const read = (data: SaveStatusData, root: HTMLElement) => {
    data.status = saveStatusState(root.getAttribute('data-state'));
    data.savedAt = root.getAttribute('data-saved-at');
    data.queued = saveStatusQueued(root.getAttribute('data-queued'));
    data.message = root.getAttribute('data-message');
    data.now = Date.now();
  };

  const textOptions = (data: SaveStatusData) => ({
    savedAt: data.savedAt,
    queued: data.queued,
    message: data.message,
    locale: options.locale,
    pluralLocale: options.pluralLocale,
    strings: options.strings,
    now: data.now,
  });

  /** Refreshes the time while the text depends on it. */
  const tick = (data: SaveStatusData) => {
    stopTicking();
    if (!saveStatusTicks(data.status, textOptions(data))) return;
    ticker = setInterval(() => {
      data.now = Date.now();
    }, SAVE_STATUS_REFRESH);
  };

  return {
    status: 'idle' as SaveStatusState,
    savedAt: null as string | null,
    queued: 0,
    message: null as string | null,
    /** The fallback live region's text: empty while the page's Announcer speaks. */
    announcement: '',
    /** The clock the relative time reads; refreshed while it's shown. */
    now: Date.now(),

    init(this: SaveStatusData & Partial<AlpineMagics>) {
      const root = this.$root;
      announcer = createSaveStatusAnnouncer({
        throttle: options.throttle,
        // The page's Announcer (D-073) first; the own region is the fallback.
        announceFrom: root ?? null,
        onMessage: (text) => {
          this.announcement = text;
        },
      });
      if (!root) return;
      read(this, root);
      announcer.assume(this.status, saveStatusMessage(this.status, textOptions(this)));
      tick(this);
      if (typeof MutationObserver === 'undefined') return;
      observer = new MutationObserver(() => {
        read(this, root);
        announcer?.update(this.status, saveStatusMessage(this.status, textOptions(this)));
        tick(this);
      });
      observer.observe(root, { attributes: true, attributeFilter: ATTRIBUTES });
    },

    destroy() {
      observer?.disconnect();
      observer = undefined;
      stopTicking();
      announcer?.destroy();
      announcer = undefined;
    },

    /** The visible text: "Saving…", "Saved 2 minutes ago", "Offline · 3 changes waiting"… */
    get label(): string {
      return saveStatusLabel(this.status, textOptions(this as SaveStatusData));
    },

    /** The state's icon, as an `<svg>`. */
    get icon(): string {
      return iconSvg(SAVE_STATUS_ICONS[this.status]);
    },

    /**
     * Shows a new state from script: writes it to the root's attributes, as
     * a server render would, so it's announced the same way.
     */
    set(this: Partial<AlpineMagics>, state: SaveStatusState, details: SaveStatusDetails = {}) {
      const root = this.$root;
      if (!root) return;
      const write = (name: string, value: string | null) => {
        if (value === null) root.removeAttribute(name);
        else root.setAttribute(name, value);
      };
      const savedAt = saveStatusTimestamp(details.savedAt);
      write('data-state', saveStatusState(state));
      write('data-saved-at', savedAt === null ? null : new Date(savedAt).toISOString());
      const queued = saveStatusQueued(details.queued);
      write('data-queued', queued > 0 ? String(queued) : null);
      write('data-message', details.message ? details.message : null);
    },
  };
}
