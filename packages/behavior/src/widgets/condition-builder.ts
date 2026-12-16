/**
 * ConditionBuilder's controller (#183, G50, D-084): focus and announcements
 * as rows come and go. The stacks own the rows (they render
 * `[data-part="row"][data-id]` from the value, with `data-conditions` helpers
 * from `data/conditions`); this follows the DOM, so it works the same after a
 * Livewire morph, a React render or a Vue patch.
 *
 * - After Add, focus moves to the new row's first control, and the page's
 *   Announcer hears "Condition added." (a bubbling `announce` event).
 * - After a row's remove button, focus moves to the next row's first
 *   control, else to Add, or the previous row's while Add is hidden or
 *   disabled, and
 *   "Condition removed." is announced. Focus never drops to the page.
 *
 * Nothing is announced or focused on load, or for rows the app adds itself.
 */
import { CONDITION_STRINGS } from '../data/conditions';
import { announceFrom } from './announcer';

/** The `data-scope` ConditionBuilder's parts carry. */
export const CONDITION_BUILDER_SCOPE = 'condition-builder';

export interface ConditionBuilderControllerOptions {
  /** Announces adds and removals through the page's Announcer. @defaultValue true */
  announce?: boolean;
  /** The text announced. */
  strings?: { added?: string; removed?: string };
}

export interface ConditionBuilderController {
  /** Settles a pending add or remove now (after a render the observer may not have seen yet). */
  update(): void;
  setOptions(options: ConditionBuilderControllerOptions): void;
  /** Focuses a row's first control by its id. */
  focusRow(id: string): void;
  destroy(): void;
}

type Pending = { kind: 'add'; before: Set<string> } | { kind: 'remove'; id: string; index: number };

const CONTROL =
  'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [role="combobox"]:not([aria-disabled="true"]), button:not([disabled])';

const sel = (name: string) => `[data-scope="${CONDITION_BUILDER_SCOPE}"][data-part="${name}"]`;

/** Attaches the controller to a ConditionBuilder root. */
export function attachConditionBuilder(
  root: HTMLElement,
  initial: ConditionBuilderControllerOptions = {},
): ConditionBuilderController {
  let options = { ...initial };
  const view = root.ownerDocument.defaultView;
  let pending: Pending | null = null;
  let pendingTimer: ReturnType<typeof setTimeout> | undefined;

  /** Whether `el` is this builder's own part, not a nested builder's. */
  const owns = (el: Element) => {
    const owner = el.parentElement?.closest(sel('root'));
    return !owner || owner === root || !root.contains(owner);
  };
  // Its own rows only, not a nested builder's.
  const rows = () => Array.from(root.querySelectorAll<HTMLElement>(sel('row'))).filter(owns);
  const idOf = (row: HTMLElement) => row.dataset.id ?? '';
  /** The row's first control (its property), or its remove button when it has nothing else. */
  const firstControl = (row: HTMLElement) => {
    const controls = Array.from(row.querySelectorAll<HTMLElement>(CONTROL));
    return controls.find((el) => !el.closest(sel('remove'))) ?? controls[0] ?? null;
  };
  /** Add, when it can take focus: not hidden (as at max), not disabled, not out of the layout. */
  const add = () => {
    const button = Array.from(root.querySelectorAll<HTMLElement>(sel('add'))).find(owns);
    if (!button || button.hidden || button.closest('[hidden]')) return null;
    if (button.matches(':disabled, [aria-disabled="true"], [inert] *')) return null;
    if (view?.getComputedStyle && view.getComputedStyle(button).display === 'none') return null;
    return button;
  };

  const say = (message: string | undefined) => {
    if (options.announce === false || !message) return;
    announceFrom(root, message);
  };

  function expect(next: Pending): void {
    pending = next;
    clearTimeout(pendingTimer);
    // An add or remove the app refused leaves the rows as they were; stop waiting.
    pendingTimer = setTimeout(() => (pending = null), 3000);
  }

  function settle(): void {
    if (!pending) return;
    const list = rows();
    if (pending.kind === 'add') {
      const { before } = pending;
      const added = list.find((row) => !before.has(idOf(row)));
      if (!added) return;
      pending = null;
      clearTimeout(pendingTimer);
      firstControl(added)?.focus();
      say(options.strings?.added ?? CONDITION_STRINGS.added);
      return;
    }
    const { id, index } = pending;
    if (list.some((row) => idOf(row) === id)) return;
    pending = null;
    clearTimeout(pendingTimer);
    const next = list[index];
    const target =
      (next && firstControl(next)) ?? add() ?? (list[index - 1] && firstControl(list[index - 1]!));
    target?.focus();
    say(options.strings?.removed ?? CONDITION_STRINGS.removed);
  }

  function onClick(event: Event): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const addButton = target.closest<HTMLElement>(sel('add'));
    if (addButton && root.contains(addButton) && owns(addButton)) {
      if (addButton.matches(':disabled, [aria-disabled="true"]')) return;
      expect({ kind: 'add', before: new Set(rows().map(idOf)) });
      return;
    }
    const remove = target.closest<HTMLElement>(sel('remove'));
    if (!remove || !root.contains(remove) || !owns(remove)) return;
    const row = remove.closest<HTMLElement>(sel('row'));
    if (!row) return;
    expect({ kind: 'remove', id: idOf(row), index: rows().indexOf(row) });
  }

  // Registered first, so it runs before a framework handler at this root or above.
  root.addEventListener('click', onClick, true);
  const mutations = view?.MutationObserver ? new view.MutationObserver(() => settle()) : null;
  mutations?.observe(root, { childList: true, subtree: true });

  return {
    update: () => settle(),
    setOptions(next) {
      options = { ...options, ...next, strings: { ...options.strings, ...next.strings } };
    },
    focusRow(id) {
      const row = rows().find((el) => idOf(el) === id);
      if (row) firstControl(row)?.focus();
    },
    destroy() {
      root.removeEventListener('click', onClick, true);
      mutations?.disconnect();
      clearTimeout(pendingTimer);
      pending = null;
    },
  };
}
