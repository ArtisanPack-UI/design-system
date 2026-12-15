/**
 * The `apuiStat` Alpine component (#173, D-068): attaches the live-value
 * controller to a Stat's or KpiCard's root, for Livewire's server-rendered
 * values. Livewire renders it only when `live` is set.
 *
 *   <div class="apui-stat" x-data="apuiStat">
 *     …<span data-scope="stat" data-part="value" data-live>37</span>…
 *   </div>
 *
 * The controller observes the root, so Livewire's morph changing the value
 * (`wire:poll`, a broadcast) crossfades it without moving the row.
 */
import { attachStatLive } from '../data/stat-live';

/** The Alpine data for a Stat's or KpiCard's root. */
export function statComponent() {
  let detach: (() => void) | null = null;
  return {
    init(this: { $el: HTMLElement }) {
      detach = attachStatLive(this.$el);
    },
    destroy() {
      detach?.();
      detach = null;
    },
  };
}
