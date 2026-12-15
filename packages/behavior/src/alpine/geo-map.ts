/**
 * The `apuiGeoMap` Alpine component (#171): attaches the GeoMap controller
 * to the map's root, for Livewire's server-rendered tiles.
 *
 *   <div class="apui-card apui-geo-map" x-data="apuiGeoMap">…</div>
 *
 * The controller listens on the root only, so Livewire's morph redrawing the
 * tiles (`wire:poll`, new data) keeps it working.
 */
import { attachGeoMap } from '../data/geo-map';

/** The Alpine data for a map's root. */
export function geoMapComponent() {
  let detach: (() => void) | null = null;
  return {
    init(this: { $el: HTMLElement }) {
      detach = attachGeoMap(this.$el);
    },
    destroy() {
      detach?.();
      detach = null;
    },
  };
}
