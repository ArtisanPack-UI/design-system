<script setup lang="ts">
import { ref } from 'vue';
import { FunnelChart } from '@artisanpack-ui/vue';

const dropOff = ref<number | null>(null);
const steps = [
  { label: 'Viewed pricing', value: 4820, description: 'Page view', time: '4 min' },
  {
    label: 'Started signup',
    value: 1930,
    description: 'Event',
    time: '18 min',
    coverage: '62%',
    coverageLabel:
      'Steps on different days count only for full-consent visitors (62% of traffic). Show details',
  },
  { label: 'Verified email', value: 1210, description: 'Event', time: '1 d 2 h' },
  { label: 'Signup', value: 604, description: 'Event' },
];
</script>

<template>
  <FunnelChart
    title="Steps and drop-off"
    description="Visitors who reached each step within 7 days of step 1"
    :steps="steps"
    :strings="{ value: 'Visitors' }"
    @drop-off-select="dropOff = $event.index"
  />
</template>
