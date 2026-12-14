/**
 * FilterChip through the React adapter (#154): `window.filterChipFixture.mount({ values })`.
 */
import { useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { useFilterChip } from '../../src/react';
import {
  FILTER_CHIP_IDS,
  type FilterChipMountOptions,
  installFilterChip,
} from './filter-chip-shared';

const fixture = installFilterChip({ mount });
let root: Root | undefined;

function Chip({ options }: { options: FilterChipMountOptions }) {
  const [values, setValues] = useState(options.values);
  const chip = useFilterChip({
    ids: FILTER_CHIP_IDS,
    label: 'Label',
    value: values,
    disabled: options.disabled,
    size: options.size,
    active: options.active,
    onClear: () => {
      fixture.events.push(['clear', null]);
      setValues([]);
    },
  });
  return (
    <div style={{ padding: 160 }}>
      <div id="chip" className="apui-filter-chip" {...chip.getRootProps()}>
        <button type="button" {...chip.getTriggerProps()}>
          <span {...chip.getLabelProps()}>Label</span>
          {chip.summary.active && <span {...chip.getSeparatorProps()}>:</span>}
          {chip.summary.active && <span id="value">{chip.summary.text}</span>}
          {chip.summary.moreText && <span id="more">{chip.summary.moreText}</span>}
        </button>
        {chip.showClear && <button id="clear" {...chip.getClearProps()} />}
      </div>
      <div {...chip.getPositionerProps()}>
        <div className="apui-popover" {...chip.getContentProps()}>
          <label>
            <input id="bug" type="checkbox" /> Bug
          </label>
        </div>
      </div>
    </div>
  );
}

function mount(options: FilterChipMountOptions) {
  root?.unmount();
  fixture.events.length = 0;
  root = createRoot(document.getElementById('root')!);
  root.render(<Chip options={options} />);
}
