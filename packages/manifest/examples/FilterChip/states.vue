<script setup lang="ts">
import { FilterChip } from '@artisanpack-ui/vue';
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 8px">
    <FilterChip label="Assignee" />
    <FilterChip label="Status" :value="['Open']" />
    <FilterChip label="Label" :value="['Bug', 'Docs', 'Feature', 'Chore']" />
    <FilterChip label="Sort" :value="['Newest']" :clearable="false" />
    <FilterChip label="Author" disabled />
    <FilterChip label="Type" :value="['Issue']" size="sm" />
  </div>
</template>
