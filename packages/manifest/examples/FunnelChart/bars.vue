<script setup lang="ts">
import { FunnelChart } from '@artisanpack-ui/vue';

const steps = [
  { label: 'Viewed pricing', value: 4820 },
  { label: 'Started signup', value: 1930 },
  { label: 'Verified email', value: 1210 },
  { label: 'First report', value: 604 },
];
</script>

<template>
  <FunnelChart layout="bars" title="Signup funnel" :steps="steps" tabular />
</template>
