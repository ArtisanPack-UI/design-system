<script setup lang="ts">
import { FunnelChart } from '@artisanpack-ui/vue';

const emit = defineEmits<{ filter: [device: string] }>();
// Filter by a stable key, never the translated label: group-select's name is the display text.
const devices = ['desktop', 'mobile', 'tablet'];
const steps = [
  { label: 'Viewed pricing', value: 4820 },
  { label: 'Started signup', value: 1930 },
  { label: 'Verified email', value: 1210 },
  { label: 'Signup', value: 604 },
];
const groups = [
  { name: 'Desktop', values: [2650, 1190, 790, 430] },
  { name: 'Mobile', values: [1960, 660, 370, 150] },
  { name: 'Tablet', values: [210, 80, 50, 24] },
];
</script>

<template>
  <FunnelChart
    title="Funnel by device"
    :steps="steps"
    :groups="groups"
    @group-select="emit('filter', devices[$event.index])"
  />
</template>
