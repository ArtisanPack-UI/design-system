<script setup lang="ts">
import { computed, ref } from 'vue';
import { Navbar, SegmentedControl } from '@artisanpack-ui/vue';

const props = defineProps<{ photo: string }>();

// photo is an app-controlled URL; JSON.stringify quotes and escapes it as one CSS string.
const backgroundImage = computed(() => `url(${JSON.stringify(props.photo)})`);

const range = ref('28d');
const ranges = [
  { value: '7d', label: '7 days' },
  { value: '28d', label: '28 days' },
  { value: '90d', label: '90 days' },
];
</script>

<template>
  <div :style="{ position: 'relative', backgroundImage, backgroundSize: 'cover' }">
    <div style="position: absolute; inset: 0; background: var(--apui-backdrop-scrim)" />
    <Navbar surface="glass-subtle" style="position: relative" brand="Reports">
      <template #actions>
        <SegmentedControl v-model="range" hide-label label="Range" :options="ranges" />
      </template>
    </Navbar>
  </div>
</template>
