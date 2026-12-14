/**
 * `useFilterChip` for the Vue adapter (#154, D-061): a Popover whose trigger
 * is the chip's, with the value summary and the clear button. Options are an
 * object, a ref or a getter, so they can follow props.
 *
 *   const chip = useFilterChip(() => ({ label: 'Label', value: labels.value, onClear }));
 *   <div class="apui-filter-chip" v-bind="chip.getRootProps()">
 *     <button v-bind="chip.getTriggerProps()">…</button>
 *     <button v-if="chip.showClear" v-bind="chip.getClearProps()">…</button>
 *   </div>
 */
import { computed, type ComputedRef, type MaybeRefOrGetter, toValue, useId } from 'vue';

import {
  type FilterChipOptions,
  type FilterChipParts,
  filterChipParts,
} from '../widgets/filter-chip';
import type { PopoverOptions } from '../widgets/popover';
import { type PopoverApi, usePopover } from './overlays';

/** Options for `useFilterChip`: Popover's and the filter's. */
export type UseFilterChipOptions = PopoverOptions & FilterChipOptions;

/** The popover's API with the chip's parts over it. */
export type FilterChipApi = Omit<PopoverApi, 'getTriggerProps' | 'getContentProps'> &
  FilterChipParts;

/** FilterChip: a pill trigger for a filter, opening a Popover panel. */
export function useFilterChip(
  options: MaybeRefOrGetter<UseFilterChipOptions>,
): ComputedRef<FilterChipApi> {
  const labelId = `${useId()}-label`;
  const popover = usePopover(() => toValue(options));
  return computed(
    () =>
      ({
        ...popover.value,
        ...filterChipParts(popover.value, labelId, toValue(options)),
      }) as FilterChipApi,
  );
}
