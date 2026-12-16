<script setup lang="ts">
import { ref } from 'vue';
import { DatePicker, type DatePickerValue } from '@artisanpack-ui/vue';

const range = ref<DatePickerValue>(['2026-11-17', '2026-12-14']);
const comparison = ref<string[]>(['2026-10-20', '2026-11-16']);
</script>

<template>
  <DatePicker
    v-model="range"
    v-model:comparison="comparison"
    mode="range"
    label="Date range"
    hint="Pick the first day of the comparison. It is as long as the date range."
    selecting="comparison"
    match-length
  />
</template>
