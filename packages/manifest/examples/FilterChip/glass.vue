<script setup lang="ts">
import { ref } from 'vue';
import { Card, CheckboxGroup, FilterChip } from '@artisanpack-ui/vue';

const labelOptions = [
  { value: 'Bug', label: 'Bug' },
  { value: 'Docs', label: 'Docs' },
];

const labels = ref<string[]>(['Bug']);
</script>

<template>
  <div data-density="comfortable">
    <Card surface="glass">
      <div style="display: flex; flex-wrap: wrap; gap: 8px">
        <FilterChip label="Label" :value="labels" @clear="labels = []">
          <CheckboxGroup v-model="labels" label="Label" :options="labelOptions" />
        </FilterChip>
        <FilterChip label="Milestone" />
      </div>
    </Card>
  </div>
</template>
