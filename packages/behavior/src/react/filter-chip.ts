/**
 * `useFilterChip` for the React adapter (#154, D-061): a Popover whose
 * trigger is the chip's, with the value summary and the clear button.
 *
 *   const chip = useFilterChip({ label: 'Label', value: labels, onClear: () => setLabels([]) });
 *   <div className="apui-filter-chip" {...chip.getRootProps()}>
 *     <button {...chip.getTriggerProps()}>
 *       <span {...chip.getLabelProps()}>Label</span> …
 *     </button>
 *     {chip.showClear && <button {...chip.getClearProps()}>…</button>}
 *   </div>
 *   <div {...chip.getPositionerProps()}><div className="apui-popover" {...chip.getContentProps()}>…</div></div>
 */
import { useId } from 'react';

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
export function useFilterChip(options: UseFilterChipOptions): FilterChipApi {
  const labelId = `${useId()}-label`;
  const api = usePopover(options);
  return { ...api, ...filterChipParts(api, labelId, options) } as FilterChipApi;
}
