<script setup lang="ts">
import { ref } from 'vue';

import { Chart } from '@artisanpack-ui/vue';

// Each slice filters the page: the app keeps the filter and passes it back as selected.
// The value comes from the page's data: check it against the allowed options before filtering.
const device = ref<string[]>([]);
const toggle = (value: string) => {
  device.value = device.value.includes(value) ? [] : [value];
};
</script>

<template>
  <Chart
    type="donut"
    title="Devices"
    :labels="['Desktop', 'Mobile', 'Tablet']"
    :series="[13257, 10006, 1352]"
    dimension="Device"
    :selected="device"
    patterns
    @mark-select="toggle($event.value)"
  />
</template>
