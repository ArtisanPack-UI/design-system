<script setup lang="ts">
import { computed } from 'vue';
import { Chart } from '@artisanpack-ui/vue';

const props = defineProps<{ visits: number[][] }>();
const hours = Array.from({ length: 24 }, (_, hour) => String(hour));
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const series = computed(() =>
  weekdays.map((name, day) => ({ name, data: props.visits[day] ?? [] })),
);
</script>

<template>
  <Chart
    type="heatmap"
    title="When visitors arrive"
    description="Visitors per hour, site time"
    :labels="hours"
    :series="series"
    tabular
  />
</template>
