<script setup lang="ts">
import { ref } from 'vue';
import { SegmentedControl } from '@artisanpack-ui/vue';

const visibility = ref('daily');
const options = [
  { value: 'pinned', label: 'Pinned' },
  { value: 'daily', label: 'Daily' },
  { value: 'none', label: 'None' },
];
</script>

<template>
  <SegmentedControl
    v-model="visibility"
    name="visibility"
    label="Show on dashboard"
    hint="Pinned widgets stay at the top."
    :options="options"
  />
</template>
