<script setup lang="ts">
import { Chart } from '@artisanpack-ui/vue';

// Largest first: past the limit, the rest are summed into a grey Other row.
const sources = [
  'google.com',
  'Direct',
  'newsletter',
  'linkedin.com',
  'github.com',
  'bing.com',
  'duckduckgo.com',
];
const series = [
  { name: 'This period', data: [6912, 4105, 2388, 1640, 1204, 1100, 891] },
  { name: 'Previous', data: [5840, 3950, 0, 1745, 1180, 990, 880], comparison: true },
];
</script>

<template>
  <Chart
    type="bar"
    orientation="horizontal"
    title="Top sources"
    :labels="sources"
    :series="series"
    :limit="5"
    :strings="{ other: 'Other ({count} sources)' }"
  />
</template>
