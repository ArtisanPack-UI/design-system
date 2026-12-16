<script setup lang="ts">
import { ref } from 'vue';
import { Navbar, SegmentedControl } from '@artisanpack-ui/vue';

defineProps<{ photo: string }>();

const range = ref('28d');
const ranges = [
  { value: '7d', label: '7 days' },
  { value: '28d', label: '28 days' },
  { value: '90d', label: '90 days' },
];
</script>

<template>
  <div :style="{ position: 'relative', backgroundImage: `url(${photo})`, backgroundSize: 'cover' }">
    <div style="position: absolute; inset: 0; background: var(--apui-backdrop-scrim)" />
    <Navbar surface="glass-subtle" style="position: relative" brand="Reports">
      <template #actions>
        <SegmentedControl v-model="range" hide-label label="Range" :options="ranges" />
      </template>
    </Navbar>
  </div>
</template>
