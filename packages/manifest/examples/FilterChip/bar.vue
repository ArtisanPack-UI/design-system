<script setup lang="ts">
import { ref } from 'vue';
import { CheckboxGroup, FilterChip, RadioGroup } from '@artisanpack-ui/vue';

const labelOptions = [
  { value: 'Bug', label: 'Bug' },
  { value: 'Docs', label: 'Docs' },
  { value: 'Feature', label: 'Feature' },
];

const milestoneOptions = [
  { value: 'v1.1', label: 'v1.1' },
  { value: 'v2.0', label: 'v2.0' },
];

const labels = ref<string[]>(['Bug', 'Docs']);
const milestone = ref<string | null>(null);
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 8px">
    <FilterChip label="Label" icon="tag" :value="labels" @clear="labels = []">
      <CheckboxGroup v-model="labels" label="Label" :options="labelOptions" />
    </FilterChip>

    <FilterChip
      label="Milestone"
      icon="milestone"
      :value="milestone ? [milestone] : []"
      @clear="milestone = null"
    >
      <RadioGroup v-model="milestone" label="Milestone" :options="milestoneOptions" />
    </FilterChip>
  </div>
</template>
