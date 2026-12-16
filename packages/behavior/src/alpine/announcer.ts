/**
 * The `apuiAnnouncer` Alpine component (#175, D-073): attaches the page's
 * announcer to its server-rendered root. Livewire UI Components renders it
 * inside ReportShell, or on its own once per page.
 *
 *   <div class="apui-announcer" data-scope="announcer" data-part="root"
 *     x-data="apuiAnnouncer({ delay: 150 })" wire:ignore>
 *     <div data-scope="announcer" data-part="polite" role="status" aria-live="polite" aria-atomic="true"></div>
 *     <div data-scope="announcer" data-part="assertive" aria-live="assertive" aria-atomic="true"></div>
 *   </div>
 *
 * Anything on the page asks it to speak with a bubbling `announce` event:
 * `$dispatch('announce', { message: '…' })` in Alpine, or
 * `$this->dispatch('announce', message: '…')` from a Livewire component.
 * `announce()` on the component's data does the same from script. The root
 * is `wire:ignore`, so a morph never empties a region mid-sentence.
 */
import {
  attachAnnouncer,
  type Announcer,
  type AnnouncerOptions,
  type AnnouncerPoliteness,
} from '../widgets/announcer';

/** Options for `apuiAnnouncer`: `attachAnnouncer`'s, without a custom target. */
export type AnnouncerAlpineOptions = Omit<AnnouncerOptions, 'listen'> & {
  /** `none` speaks only through `announce()`. @defaultValue 'window' */
  listen?: 'window' | 'none';
};

/** The Alpine data for an Announcer's root. */
export function announcerComponent(options: AnnouncerAlpineOptions = {}) {
  let announcer: Announcer | null = null;
  return {
    init(this: { $el: HTMLElement }) {
      announcer = attachAnnouncer(this.$el, options);
    },
    destroy() {
      announcer?.destroy();
      announcer = null;
    },
    /** Reads `message` through the page's announcer. */
    announce(message: string, politeness: AnnouncerPoliteness = 'polite') {
      announcer?.announce(message, { politeness });
    },
  };
}
