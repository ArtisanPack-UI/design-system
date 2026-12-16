/**
 * The `apuiSettingsLayout` Alpine component (#184, D-085): guards a settings
 * page while its save bar shows unsaved changes, and drives the leave
 * confirmation. Livewire UI Components renders it on SettingsLayout's root.
 *
 *   <div class="apui-settings-layout" data-scope="settings-layout" data-part="root"
 *     x-data="apuiSettingsLayout({ save: 'save' })">
 *     …
 *     <div data-scope="settings-layout" data-part="save-bar" role="region" aria-label="Unsaved changes"
 *       data-state="dirty" data-changes="2" data-errors="0">…</div>
 *     <!-- the leave Dialog, open while `leaving` is true -->
 *   </div>
 *
 * The server renders the bar's `data-state`, `data-changes` and
 * `data-errors` from the component's state; the controller sees each morph.
 * While a navigation is held, `leaving` is true and `leaveHref` holds where
 * it was going: bind the Dialog's open state to it and its buttons to
 * `stay()`, `discardAndLeave()` and `saveAndLeave()`. `saveAndLeave()` calls
 * the Livewire method named by `save` (default `save`) through `$wire`,
 * then leaves only if the bar is clean after the morph.
 */
import {
  attachSettingsLayout,
  type SettingsLayoutController,
  type SettingsLayoutOptions,
} from '../widgets/settings-layout';

/** Options for `apuiSettingsLayout`. */
export type SettingsLayoutAlpineOptions = Omit<
  SettingsLayoutOptions,
  'onLeaveRequest' | 'onSave'
> & {
  /** The Livewire method `saveAndLeave()` calls; `false` for none. @defaultValue 'save' */
  save?: string | false;
};

interface AlpineContext {
  $el: HTMLElement;
  $wire?: { call?: (method: string) => unknown };
  leaving: boolean;
  leaveHref: string | null;
}

/** The Alpine data for SettingsLayout's root. */
export function settingsLayoutComponent(options: SettingsLayoutAlpineOptions = {}) {
  let controller: SettingsLayoutController | undefined;
  return {
    /** A navigation is held and the confirmation is open. */
    leaving: false,
    /** Where the held navigation was going. */
    leaveHref: null as string | null,
    init(this: AlpineContext) {
      const { save = 'save', ...rest } = options;
      controller = attachSettingsLayout(this.$el, {
        ...rest,
        onLeaveRequest: (href) => {
          this.leaving = true;
          this.leaveHref = href;
        },
        onSave: () => (save && this.$wire?.call ? this.$wire.call(save) : false),
      });
    },
    destroy() {
      controller?.destroy();
      controller = undefined;
    },
    /** Closes the confirmation and stays. */
    stay(this: AlpineContext) {
      this.leaving = false;
      this.leaveHref = null;
      controller?.stay();
    },
    /** Leaves without saving. */
    discardAndLeave(this: AlpineContext) {
      this.leaving = false;
      this.leaveHref = null;
      controller?.discardAndLeave();
    },
    /** Saves, then leaves if nothing is left to fix. */
    async saveAndLeave(this: AlpineContext) {
      this.leaving = false;
      const left = (await controller?.saveAndLeave()) ?? false;
      if (!left) this.leaveHref = null;
      return left;
    },
  };
}
