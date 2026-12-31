/**
 * SettingsLayout (#184, G60, D-085): the settings page's save bar and its
 * leave-page confirmation. Not a Zag machine: the stacks render the bar and
 * the confirmation (a Dialog); this controller watches the bar and guards
 * navigation while anything is unsaved.
 *
 * The bar says what's unsaved in its attributes, which every stack renders
 * from its own state (Livewire from the component, after each morph):
 *
 *   <div class="apui-settings-layout" data-scope="settings-layout" data-part="root">
 *     …
 *     <div data-scope="settings-layout" data-part="save-bar" role="region"
 *       aria-label="Unsaved changes" data-state="invalid" data-changes="2" data-errors="2">
 *       …
 *     </div>
 *   </div>
 *
 * A clean bar is rendered with `hidden` (`data-state="clean" hidden`), so
 * the markup carries the state in headless mode too (D-012); the controller
 * keeps `hidden` in step with `data-state`.
 *
 * What it does:
 * - Mirrors the bar on the root: `data-dirty` while anything is unsaved,
 *   and sets the bar's `hidden` while it's clean.
 * - While the bar shows and sticks, reserves its height at the bottom of the
 *   page's scroll container (`scroll-padding-block-end` on the scrolling
 *   element), so a field that gets focus is scrolled clear of the bar
 *   rather than under it (WCAG 2.4.11). The CSS reserves an estimate
 *   without JavaScript; this is exact, and follows the bar as it wraps.
 * - The first time the bar appears (clean to anything else, never on load),
 *   asks the page's Announcer (D-073) to read "2 unsaved changes. Save or
 *   discard them with the bar at the bottom of the page." Later counts
 *   aren't read: the bar shows them, and the error summary is an alert.
 * - While dirty, a click on a link that leaves the page (same tab, no
 *   modifier keys, not a download, not a jump within the page) and
 *   Livewire's `livewire:navigate` are held: `leave-request` is dispatched
 *   on the root (`detail: { href }`) and `onLeaveRequest` is called, so the
 *   stack opens its confirmation. A tab close or reload gets the browser's
 *   own prompt (`beforeunload`). Links inside the root's save bar, and any
 *   link with `data-settings-guard="off"`, are never held, nor is the
 *   `livewire:navigate` their click starts.
 * - The confirmation's buttons call `stay()` (focus goes back to the link),
 *   `discardAndLeave()` (dispatches a cancelable `leave` with
 *   `{ href, action: 'discard' }`, then goes) or `saveAndLeave()` (runs
 *   `onSave`, then goes only if the bar is clean afterwards; errors keep
 *   the page so they can be fixed).
 *
 * The guard is a courtesy, not a lock: nothing here stops a request, and
 * the server saves only what it's sent.
 *
 * The Alpine component is `apuiSettingsLayout`; React and Vue have
 * `useSettingsLayout`.
 */
import {
  settingsAnnouncement,
  settingsCount,
  type SettingsLayoutStrings,
  type SettingsSaveBarState,
} from '../data/settings-layout';
import { announceFrom } from './announcer';

/** The `data-scope` SettingsLayout's parts carry. */
export const SETTINGS_LAYOUT_SCOPE = 'settings-layout';

/** Dispatched on the root when a navigation is held: `detail: { href }`. */
export const SETTINGS_LEAVE_REQUEST_EVENT = 'leave-request';

/** Dispatched on the root, cancelable, before leaving: `detail: { href, action }`. */
export const SETTINGS_LEAVE_EVENT = 'leave';

/** How a held navigation ends. */
export type SettingsLeaveAction = 'discard' | 'save';

/** What `leave` carries. */
export interface SettingsLeaveDetail {
  /** Where the page was going. */
  href: string;
  /** How it's leaving. */
  action: SettingsLeaveAction;
}

/** What the controller reads from the save bar. */
export interface SettingsLayoutSnapshot {
  state: SettingsSaveBarState;
  changes: number;
  errors: number;
}

/** Options for `attachSettingsLayout`. */
export interface SettingsLayoutOptions {
  /** Hold navigation while dirty. @defaultValue true */
  guard?: boolean;
  /** Ask the page's Announcer to read the bar when it appears. @defaultValue true */
  announce?: boolean;
  /** Overrides for the announcement's text. */
  strings?: SettingsLayoutStrings;
  /** BCP 47 locale for the announcement's count. */
  locale?: string;
  /** Catalogue language for plural forms. Defaults to `locale`. */
  pluralLocale?: string;
  /** Called when a navigation is held, to open the confirmation. */
  onLeaveRequest?: (href: string) => void;
  /**
   * Saves, for `saveAndLeave()`. Resolve once the bar shows the result (a
   * Livewire `$wire.save()` resolves after its morph); resolving `false`
   * stays.
   */
  onSave?: () => unknown;
  /**
   * Goes to `href`. The default uses `Livewire.navigate` for a held
   * `wire:navigate` link or `livewire:navigate`, else `location.assign`.
   */
  navigate?: (href: string) => void;
}

/** The controller `attachSettingsLayout` returns. */
export interface SettingsLayoutController {
  /** What the save bar says now. */
  snapshot(): SettingsLayoutSnapshot;
  /** Whether anything is unsaved. */
  isDirty(): boolean;
  /** The navigation being held, or `null`. */
  pending(): string | null;
  /** Re-reads the bar; the controller also watches it. */
  update(): void;
  /** Holds a navigation to `href` as a link click would, when dirty. Returns whether it was held. */
  requestLeave(href: string): boolean;
  /** Drops the held navigation and puts focus back on the link that asked for it. */
  stay(): void;
  /** Leaves without saving, unless a `leave` listener cancels it. */
  discardAndLeave(): void;
  /** Saves with `onSave`, then leaves if the bar is clean. Resolves whether it left. */
  saveAndLeave(): Promise<boolean>;
  /** Stops watching and guarding. */
  destroy(): void;
}

const STATES: readonly SettingsSaveBarState[] = ['clean', 'dirty', 'invalid', 'saving'];

/** The part selector within the layout's scope. */
const part = (name: string) => `[data-scope="${SETTINGS_LAYOUT_SCOPE}"][data-part="${name}"]`;

/**
 * A link click that would load another page in this tab, or `null`. `exempt`
 * marks a link with `data-settings-guard="off"`, which is never held.
 */
function leavingHref(
  event: MouseEvent,
  win: Window,
): { href: string; link: HTMLAnchorElement; exempt: boolean } | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const target = event.target as Element | null;
  const link = target?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!link || link.hasAttribute('download')) return null;
  const frame = link.getAttribute('target');
  if (frame && frame !== '_self') return null;
  let url: URL;
  try {
    url = new URL(link.href, win.location.href);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  const here = new URL(win.location.href);
  // A jump within this page doesn't leave it.
  if (
    url.hash &&
    url.origin === here.origin &&
    url.pathname === here.pathname &&
    url.search === here.search
  ) {
    return null;
  }
  return { href: url.href, link, exempt: link.getAttribute('data-settings-guard') === 'off' };
}

/**
 * Watches a SettingsLayout's save bar and guards navigation while it shows
 * unsaved changes. Returns the controller.
 */
export function attachSettingsLayout(
  root: HTMLElement,
  options: SettingsLayoutOptions = {},
): SettingsLayoutController {
  const doc = root.ownerDocument;
  const win = doc.defaultView as
    (Window & { Livewire?: { navigate?: (href: string) => void } }) | null;

  let last: SettingsLayoutSnapshot = { state: 'clean', changes: 0, errors: 0 };
  let held: { href: string; link: HTMLElement | null; livewire: boolean } | null = null;
  let leaving = false;
  /** The bar as it was when leaving; a different one means the page stayed. */
  let leftWith: SettingsLayoutSnapshot | null = null;
  let destroyed = false;
  /** Bumped by each hold, Stay and destroy, so a save only finishes the request it was made for. */
  let departure = 0;
  /** A click on a link that's never held, so the `livewire:navigate` it starts isn't held either. */
  let passing: string | null = null;
  let passingTimer: ReturnType<typeof setTimeout> | undefined;

  const pass = (href: string) => {
    passing = href;
    clearTimeout(passingTimer);
    // Livewire dispatches livewire:navigate straight from the click; don't let the pass linger.
    passingTimer = setTimeout(() => {
      passing = null;
    }, 1000);
  };

  const bar = () => root.querySelector<HTMLElement>(part('save-bar'));

  const read = (): SettingsLayoutSnapshot => {
    const el = bar();
    if (!el) return { state: 'clean', changes: 0, errors: 0 };
    const changes = settingsCount(el.getAttribute('data-changes'));
    const errors = settingsCount(el.getAttribute('data-errors'));
    const raw = el.getAttribute('data-state') as SettingsSaveBarState | null;
    const state: SettingsSaveBarState =
      raw && STATES.includes(raw)
        ? raw
        : changes > 0
          ? errors > 0
            ? 'invalid'
            : 'dirty'
          : 'clean';
    return { state, changes, errors };
  };

  const dirty = (snap = last) => snap.state !== 'clean';
  const guarding = () => options.guard !== false && !leaving && !destroyed && dirty();

  const update = (initial = false) => {
    const next = read();
    const was = last;
    last = next;
    if (
      leftWith &&
      (next.state !== leftWith.state ||
        next.changes !== leftWith.changes ||
        next.errors !== leftWith.errors)
    ) {
      leaving = false;
      leftWith = null;
    }
    root.toggleAttribute('data-dirty', dirty(next));
    const el = bar();
    if (el && el.hidden !== !dirty(next)) el.hidden = !dirty(next);
    reserve();
    if (!initial && !dirty(was) && dirty(next) && options.announce !== false) {
      const message = settingsAnnouncement({
        changes: next.changes || 1,
        strings: options.strings,
        locale: options.locale,
        pluralLocale: options.pluralLocale,
      });
      if (message) announceFrom(root, message);
    }
    if (!dirty(next)) held = null;
  };

  const hold = (href: string, link: HTMLElement | null, livewire: boolean) => {
    departure += 1;
    held = { href, link, livewire };
    root.dispatchEvent(
      new CustomEvent(SETTINGS_LEAVE_REQUEST_EVENT, { bubbles: true, detail: { href } }),
    );
    options.onLeaveRequest?.(href);
  };

  const go = (href: string, livewire: boolean) => {
    // The guard stays off until the page goes, so unload doesn't ask again.
    // If this page stays (a client-side route that keeps the layout), the
    // next change to the bar turns it back on.
    leaving = true;
    leftWith = { ...last };
    held = null;
    try {
      if (options.navigate) {
        options.navigate(href);
      } else if (livewire && typeof win?.Livewire?.navigate === 'function') {
        win.Livewire.navigate(href);
      } else {
        win?.location.assign(href);
      }
    } catch (error) {
      // The page didn't go: guard it again.
      leaving = false;
      leftWith = null;
      throw error;
    }
  };

  const onClick = (event: MouseEvent) => {
    if (!guarding() || !win) return;
    const found = leavingHref(event, win);
    if (!found) return;
    if (found.exempt || bar()?.contains(found.link)) {
      pass(found.href);
      return;
    }
    event.preventDefault();
    // Stop wire:navigate and router links from acting on the click too.
    event.stopImmediatePropagation();
    hold(found.href, found.link, found.link.hasAttribute('wire:navigate'));
  };

  const onLivewireNavigate = (event: Event) => {
    if (!guarding()) return;
    const detail = (event as CustomEvent<{ url?: URL | string }>).detail;
    const href = detail?.url ? String(detail.url) : '';
    if (!href || !event.cancelable) return;
    if (passing !== null && passing === href) {
      passing = null;
      return;
    }
    event.preventDefault();
    hold(href, null, true);
  };

  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (!guarding()) return;
    event.preventDefault();
    // Older browsers show the prompt only when returnValue is set.
    event.returnValue = '';
  };

  /* The stuck bar's room at the bottom of the scroll container (WCAG 2.4.11) */

  const scroller = (doc.scrollingElement ?? doc.documentElement) as HTMLElement | null;
  let padded = false;
  let watched: HTMLElement | null = null;
  const ResizeObserverCtor = doc.defaultView?.ResizeObserver;
  const resizes = ResizeObserverCtor ? new ResizeObserverCtor(() => reserve()) : null;

  function unreserve(): void {
    if (!padded) return;
    scroller?.style.removeProperty('scroll-padding-block-end');
    padded = false;
  }

  function reserve(): void {
    const el = destroyed ? null : bar();
    if (el !== watched) {
      if (watched) resizes?.unobserve(watched);
      watched = el;
      if (el) resizes?.observe(el);
    }
    if (!el || !win || !scroller || !dirty()) return unreserve();
    const style = win.getComputedStyle(el);
    if (style.position !== 'sticky' && style.position !== 'fixed') return unreserve();
    const height = el.getBoundingClientRect().height;
    if (!height) return unreserve();
    const offset = parseFloat(style.getPropertyValue('inset-block-end')) || 0;
    scroller.style.setProperty('scroll-padding-block-end', `${Math.ceil(height + offset)}px`);
    padded = true;
  }

  update(true);
  const observer = new MutationObserver(() => update());
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-state', 'data-changes', 'data-errors'],
  });
  doc.addEventListener('click', onClick, true);
  doc.addEventListener('livewire:navigate', onLivewireNavigate);
  win?.addEventListener('beforeunload', onBeforeUnload);

  const controller: SettingsLayoutController = {
    snapshot: () => ({ ...last }),
    isDirty: () => dirty(),
    pending: () => held?.href ?? null,
    update: () => update(),
    requestLeave(href) {
      if (!guarding()) return false;
      hold(href, null, false);
      return true;
    },
    stay() {
      const link = held?.link;
      departure += 1;
      held = null;
      if (link?.isConnected) link.focus();
    },
    discardAndLeave() {
      if (!held) return;
      const { href, livewire } = held;
      const event = new CustomEvent<SettingsLeaveDetail>(SETTINGS_LEAVE_EVENT, {
        bubbles: true,
        cancelable: true,
        detail: { href, action: 'discard' },
      });
      if (!root.dispatchEvent(event)) {
        held = null;
        return;
      }
      go(href, livewire);
    },
    async saveAndLeave() {
      if (!held) return false;
      const { href, livewire } = held;
      const mine = departure;
      const event = new CustomEvent<SettingsLeaveDetail>(SETTINGS_LEAVE_EVENT, {
        bubbles: true,
        cancelable: true,
        detail: { href, action: 'save' },
      });
      if (!root.dispatchEvent(event)) {
        held = null;
        return false;
      }
      let result: unknown;
      try {
        result = await options.onSave?.();
      } catch {
        result = false;
      }
      update();
      // Stay, another link or destroy since the save began: that request is no longer this save's.
      if (destroyed || departure !== mine) return false;
      if (result === false || dirty()) {
        held = null;
        return false;
      }
      go(href, livewire);
      return true;
    },
    destroy() {
      destroyed = true;
      departure += 1;
      held = null;
      clearTimeout(passingTimer);
      observer.disconnect();
      resizes?.disconnect();
      watched = null;
      unreserve();
      doc.removeEventListener('click', onClick, true);
      doc.removeEventListener('livewire:navigate', onLivewireNavigate);
      win?.removeEventListener('beforeunload', onBeforeUnload);
      root.removeAttribute('data-dirty');
    },
  };
  return controller;
}
