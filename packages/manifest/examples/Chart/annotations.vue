<script setup lang="ts">
import { ref } from 'vue';
import { Button, Chart } from '@artisanpack-ui/vue';

const days = ['1 Dec', '2 Dec', '3 Dec', '4 Dec', '5 Dec', '6 Dec', '7 Dec', '8 Dec'];
const open = ref<string[]>([]);
const day = ref<number | null>(null);
const annotations = [
  { id: 'deploy-24', at: '1 Dec', title: 'Deploy 2.4', kind: 'deploy' },
  {
    id: 'newsletter',
    at: '2 Dec',
    end: '7 Dec',
    title: 'Newsletter: December launch',
    kind: 'campaign',
  },
];
</script>

<template>
  <Chart
    type="area"
    title="Visitors per day"
    description="1–8 Dec 2026 · 2 annotations"
    :labels="days"
    :series="[{ name: 'Visitors', data: [904, 1412, 1118, null, null, 940, 980, 610] }]"
    :annotations="annotations"
    :gaps="[{ start: '4 Dec', end: '5 Dec' }]"
    processing="8 Dec"
    :anomalies="[{ id: 'spike', at: '2 Dec' }]"
    :expected="{ low: Array(8).fill(780), high: Array(8).fill(960) }"
    @annotation-select="open = $event.ids"
    @anomaly-select="day = $event.index"
  >
    <template #actions>
      <Button size="xs" variant="outline" color="neutral">Add annotation</Button>
    </template>
  </Chart>
  <!-- The app's panels: the chosen annotations' details, and why the day was unusual. -->
  <p v-if="open.length > 0">Showing annotations {{ open.join(', ') }}</p>
  <p v-if="day !== null">Explaining {{ days[day] }}</p>
</template>
