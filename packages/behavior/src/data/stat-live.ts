/**
 * Stat's live value (#173, D-068, G25): a value that changes in place, such
 * as "visitors right now". One small DOM controller every stack attaches to
 * the Stat's or KpiCard's root (Alpine's `apuiStat`, a React effect, a Vue
 * mount hook).
 *
 * Each value part marked `data-live` keeps the width of the widest value it
 * has shown (`min-inline-size`), so a narrower number never pulls the row in.
 * When its text changes, the old value fades out over the new one in 150 ms
 * (`--apui-motion-duration-fast`): the old text is copied into a
 * `valueGhost` part, hidden from assistive technology, and the value is
 * marked `data-changing` while it fades in. Under `prefers-reduced-motion`
 * the swap is instant.
 *
 * There is no live region: the page announces meaningful changes once (G15),
 * so a ticking number never chatters. The controller observes the root, not
 * the value, and finds the values again on every change, so Livewire's morph
 * replacing a value node, or the whole subtree, keeps it working.
 */

const VALUE = '[data-part="value"][data-live]';
/**
 * What a change looks like: text, nodes, and the value's inline style, which
 * a morph to the server's markup strips (and with it the width lock).
 */
const OBSERVE: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['style'],
};
const GHOST = '[data-part="valueGhost"]';

/** How long the crossfade runs, in ms, when the token can't be read. */
export const STAT_LIVE_DURATION = 150;

const UNIT = '[data-part="unit"]';

/** A live value's text, without the ghost of the value before it, and its unit's apart. */
interface ValueText {
  /** Everything, to tell a change. */
  text: string;
  /** The number, without the unit. */
  number: string;
  /** The unit part's text, or empty. */
  unit: string;
}

function ownText(value: Element): ValueText {
  let number = '';
  let unit = '';
  for (const node of Array.from(value.childNodes)) {
    if (node instanceof Element && node.matches(GHOST)) continue;
    if (node instanceof Element && node.matches(UNIT)) unit += node.textContent ?? '';
    else number += node.textContent ?? '';
  }
  return { text: number + unit, number, unit };
}

/** The crossfade's length: the motion token, or 150 ms. */
function durationOf(element: Element): number {
  const raw = getComputedStyle(element).getPropertyValue('--apui-motion-duration-fast').trim();
  const match = /^([\d.]+)(ms|s)$/.exec(raw);
  if (!match) return STAT_LIVE_DURATION;
  return Number(match[1]) * (match[2] === 's' ? 1000 : 1);
}

const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

interface LiveState extends ValueText {
  /** The widest the value has been, in px. */
  width: number;
}

/** Attaches the live-value controller to a Stat's or KpiCard's root. Returns the cleanup. */
export function attachStatLive(root: HTMLElement): () => void {
  // By position, so a morph that replaces a value node keeps its state.
  const states: LiveState[] = [];
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let observer: MutationObserver | null = null;

  const values = (): HTMLElement[] => {
    const found = Array.from(root.querySelectorAll<HTMLElement>(VALUE));
    if (root.matches(VALUE)) found.unshift(root);
    return found;
  };

  /** Keeps the box at its widest: measured without the lock, then locked. */
  const lock = (value: HTMLElement, state: LiveState) => {
    value.style.minInlineSize = '';
    const width = value.getBoundingClientRect().width;
    state.width = Math.max(state.width, width);
    if (state.width > 0) value.style.minInlineSize = `${state.width}px`;
  };

  const crossfade = (value: HTMLElement, old: ValueText) => {
    for (const ghost of Array.from(value.querySelectorAll(GHOST))) ghost.remove();
    if (reducedMotion() || old.text === '') {
      value.removeAttribute('data-changing');
      return;
    }
    const ghost = document.createElement('span');
    ghost.setAttribute('data-scope', value.getAttribute('data-scope') ?? 'stat');
    ghost.setAttribute('data-part', 'valueGhost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.color = getComputedStyle(value).color;
    // The old value as text only: markup is never copied, so nothing in it
    // runs twice. Its unit is rebuilt as a unit part, so it keeps its style.
    const scope = ghost.getAttribute('data-scope')!;
    ghost.textContent = old.number;
    if (old.unit !== '') {
      const unit = document.createElement('span');
      unit.setAttribute('data-scope', scope);
      unit.setAttribute('data-part', 'unit');
      unit.textContent = old.unit;
      ghost.append(unit);
    }
    value.append(ghost);
    // Restarted, so a second change inside the fade fades in too.
    value.removeAttribute('data-changing');
    void value.offsetWidth;
    value.setAttribute('data-changing', '');
    const timer = setTimeout(() => {
      timers.delete(timer);
      ghost.remove();
      if (!value.querySelector(GHOST)) value.removeAttribute('data-changing');
    }, durationOf(value));
    timers.add(timer);
  };

  const update = () => {
    observer?.disconnect();
    values().forEach((value, index) => {
      const now = ownText(value);
      const state = states[index];
      if (!state) {
        states[index] = { ...now, width: 0 };
        lock(value, states[index]!);
        return;
      }
      // A morph that replaced the node drops the inline lock: put it back.
      if (state.width > 0 && !value.style.minInlineSize) {
        value.style.minInlineSize = `${state.width}px`;
      }
      if (now.text === state.text) {
        // Same text, maybe split differently ("41" + unit "%" to "41%"): keep
        // the split current for the next ghost, without a crossfade.
        Object.assign(state, now);
        return;
      }
      const old: ValueText = { text: state.text, number: state.number, unit: state.unit };
      Object.assign(state, now);
      lock(value, state);
      crossfade(value, old);
    });
    states.length = Math.min(states.length, values().length);
    observer?.observe(root, OBSERVE);
  };

  update();
  if (typeof MutationObserver === 'function') {
    observer = new MutationObserver(update);
    observer.observe(root, OBSERVE);
  }

  return () => {
    observer?.disconnect();
    observer = null;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    for (const value of values()) {
      for (const ghost of Array.from(value.querySelectorAll(GHOST))) ghost.remove();
      value.removeAttribute('data-changing');
      value.style.minInlineSize = '';
    }
  };
}
