<script setup lang="ts">
import { ref } from 'vue';
import { SegmentedControl } from '@artisanpack-ui/vue';

const density = ref('default');
const densities = [
  { value: 'compact', label: 'Compact', icon: 'list' },
  { value: 'default', label: 'Default', icon: 'layout-grid' },
  { value: 'comfortable', label: 'Comfortable', icon: 'square' },
];
</script>

<template>
  <div style="display: grid; gap: 16px">
    <SegmentedControl v-model="density" size="sm" label="Density" :options="densities" />
    <SegmentedControl v-model="density" label="Density" :options="densities" />
    <SegmentedControl v-model="density" size="lg" label="Density" :options="densities" />
    <SegmentedControl v-model="density" full-width label="Density" :options="densities" />
  </div>
</template>
