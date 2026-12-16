<script setup lang="ts">
import { computed, ref } from 'vue';

import { Chart } from '@artisanpack-ui/vue';

const devices = [
  { key: 'desktop', label: 'Desktop' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'tablet', label: 'Tablet' },
];

// Each slice filters the page: the app keeps the filter and passes it back as selected.
// Filter by a stable key, never the translated label: mark-select's value is the display text.
// The key comes from the browser: check it against the allowed options before filtering.
const device = ref<string[]>([]);
const selected = computed(() =>
  devices.flatMap((option, index) => (device.value.includes(option.key) ? [index] : [])),
);
const toggle = (index: number) => {
  const key = devices[index].key;
  device.value = device.value.includes(key) ? [] : [key];
};
</script>

<template>
  <Chart
    type="donut"
    title="Devices"
    :labels="devices.map((option) => option.label)"
    :series="[13257, 10006, 1352]"
    dimension="Device"
    :selected="selected"
    patterns
    @mark-select="toggle($event.index)"
  />
</template>
