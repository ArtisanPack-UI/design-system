<script setup lang="ts">
import { ref } from 'vue';
import { GeoMap } from '@artisanpack-ui/vue';

const region = ref<string | null>(null);

const states = [
  { code: 'US-CA', value: 2140 },
  { code: 'US-TX', value: 1320 },
  { code: 'US-NY', value: 1190 },
  { code: 'US-IL', value: 610 },
  { code: 'US-WA', value: 540 },
];
const german = [
  { code: 'DE-BE', value: 812, label: 'Berlin' },
  { code: 'DE-BY', value: 640, label: 'Bayern' },
  { code: 'DE-HH', value: 310, label: 'Hamburg' },
];
</script>

<template>
  <GeoMap
    title="Visitors by state"
    :data="states"
    dimension="Region"
    :selected="region ? [region] : []"
    @tile-select="region = $event.code === region ? null : $event.code"
  />
  <GeoMap title="Visitors by German state" layout="rank" :data="german" />
</template>
