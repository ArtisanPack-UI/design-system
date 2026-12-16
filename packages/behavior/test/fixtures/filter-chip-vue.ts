/**
 * FilterChip through the Vue adapter (#154), with render functions:
 * `window.filterChipFixture.mount({ values })`.
 */
import { type App, createApp, defineComponent, h, ref } from 'vue';

import { useFilterChip } from '../../src/vue';
import {
  FILTER_CHIP_IDS,
  type FilterChipMountOptions,
  installFilterChip,
} from './filter-chip-shared';

const fixture = installFilterChip({ mount });
let app: App | undefined;

function mount(options: FilterChipMountOptions) {
  app?.unmount();
  fixture.events.length = 0;
  const Chip = defineComponent(() => {
    const values = ref(options.values);
    const chip = useFilterChip(() => ({
      ids: FILTER_CHIP_IDS,
      label: 'Label',
      value: values.value,
      disabled: options.disabled,
      size: options.size,
      active: options.active,
      onClear: () => {
        fixture.events.push(['clear', null]);
        values.value = [];
      },
    }));
    return () =>
      h('div', { style: { padding: '160px' } }, [
        h('div', { id: 'chip', class: 'apui-filter-chip', ...chip.value.getRootProps() }, [
          h('button', { type: 'button', ...chip.value.getTriggerProps() }, [
            h('span', chip.value.getLabelProps(), 'Label'),
            chip.value.summary.active ? h('span', chip.value.getSeparatorProps(), ':') : null,
            chip.value.summary.active ? h('span', { id: 'value' }, chip.value.summary.text) : null,
            chip.value.summary.moreText
              ? h('span', { id: 'more' }, chip.value.summary.moreText)
              : null,
          ]),
          chip.value.showClear ? h('button', { id: 'clear', ...chip.value.getClearProps() }) : null,
        ]),
        h('div', chip.value.getPositionerProps(), [
          h('div', { class: 'apui-popover', ...chip.value.getContentProps() }, [
            h('label', [h('input', { id: 'bug', type: 'checkbox' }), ' Bug']),
          ]),
        ]),
      ]);
  });
  app = createApp(Chip);
  app.mount('#root');
}
